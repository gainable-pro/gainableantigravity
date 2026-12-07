import { prisma } from "@/lib/prisma";

let columnReady = false;

export async function ensureCvcCampaignPermissionColumn(): Promise<void> {
    if (columnReady) return;
    try {
        await prisma.$executeRawUnsafe(`
            ALTER TABLE "CommercialProfile"
            ADD COLUMN IF NOT EXISTS "canViewCvcCampaigns" BOOLEAN NOT NULL DEFAULT FALSE;
        `);
        columnReady = true;
    } catch (err) {
        console.warn("[CVC_CAMPAIGN_PERMISSION_INIT]", err);
    }
}

export async function getCommercialCvcAccessMap(): Promise<Record<string, boolean>> {
    await ensureCvcCampaignPermissionColumn();
    const rows = (await prisma.$queryRawUnsafe(`
        SELECT "userId", COALESCE("canViewCvcCampaigns", FALSE) AS "allowed"
        FROM "CommercialProfile"
    `)) as Array<{ userId: string; allowed: boolean }>;

    const map: Record<string, boolean> = {};
    for (const r of rows) {
        map[r.userId] = Boolean(r.allowed);
    }
    return map;
}

export async function hasCommercialCvcCampaignAccess(userId: string, role?: string | null): Promise<boolean> {
    if (role === "admin") return true;
    await ensureCvcCampaignPermissionColumn();
    const rows = (await prisma.$queryRawUnsafe(
        `
        SELECT COALESCE("canViewCvcCampaigns", FALSE) AS "allowed"
        FROM "CommercialProfile"
        WHERE "userId" = $1
        LIMIT 1
        `,
        userId
    )) as Array<{ allowed: boolean }>;
    return Boolean(rows[0]?.allowed);
}

export async function setCommercialCvcCampaignAccess(
    targetUserIdOrAll: string,
    enabled: boolean
): Promise<void> {
    await ensureCvcCampaignPermissionColumn();

    if (targetUserIdOrAll === "ALL") {
        const commercials = await prisma.user.findMany({
            where: {
                OR: [{ role: "commercial" }, { commercialProfile: { isNot: null } }],
            },
            select: { id: true },
        });
        for (const c of commercials) {
            await prisma.commercialProfile.upsert({
                where: { userId: c.id },
                update: {},
                create: { userId: c.id },
            });
        }
        await prisma.$executeRawUnsafe(
            `UPDATE "CommercialProfile" SET "canViewCvcCampaigns" = $1`,
            Boolean(enabled)
        );
        return;
    }

    await prisma.commercialProfile.upsert({
        where: { userId: targetUserIdOrAll },
        update: {},
        create: { userId: targetUserIdOrAll },
    });
    await prisma.$executeRawUnsafe(
        `UPDATE "CommercialProfile" SET "canViewCvcCampaigns" = $1 WHERE "userId" = $2`,
        Boolean(enabled),
        targetUserIdOrAll
    );
}
