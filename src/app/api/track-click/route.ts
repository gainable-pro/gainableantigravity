import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ALLOWED_TARGETS: Record<string, string> = {
    inscription: "https://www.gainable.fr/inscription",
    demo: "https://www.gainable.fr/demo",
    pourquoi: "https://www.gainable.fr/pourquoi-gainable",
    labels: "https://www.gainable.fr/labels",
    accueil: "https://www.gainable.fr",
    bureau_etude: "https://www.gainable.fr/bureau-etude",
    contact: "https://www.gainable.fr/contact",
    ductedexpert: "https://www.ductedexpert.com",
};

let tableReady = false;

async function ensureClickTable() {
    if (tableReady) return;
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "EmailCampaignClick" (
            "id" TEXT PRIMARY KEY,
            "campaign" TEXT NOT NULL,
            "button" TEXT NOT NULL,
            "targetKey" TEXT NOT NULL,
            "destinationUrl" TEXT NOT NULL,
            "recipientEmail" TEXT,
            "ipHash" TEXT,
            "userAgent" TEXT,
            "isBot" BOOLEAN NOT NULL DEFAULT FALSE,
            "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    `);
    await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "EmailCampaignClick_campaign_createdAt_idx"
        ON "EmailCampaignClick" ("campaign", "createdAt" DESC);
    `);
    tableReady = true;
}

function simpleHash(input: string) {
    let h = 0;
    for (let i = 0; i < input.length; i++) {
        h = (Math.imul(31, h) + input.charCodeAt(i)) | 0;
    }
    return Math.abs(h).toString(36);
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);

    // Mode consultation des statistiques : GET /api/track-click?stats=1&c=bet_lancement_100
    if (searchParams.get("stats") === "1") {
        try {
            await ensureClickTable();
            const campaignFilter = searchParams.get("c") || "ALL_BET";
            let whereSql = `WHERE "campaign" = $1 AND "isBot" = FALSE`;
            let sqlArgs: any[] = [campaignFilter];
            if (campaignFilter === "ALL_BET") {
                whereSql = `WHERE "campaign" LIKE 'bet_%' AND "isBot" = FALSE`;
                sqlArgs = [];
            } else if (campaignFilter === "ALL_CVC") {
                whereSql = `WHERE "campaign" LIKE 'cvc_%' AND "isBot" = FALSE`;
                sqlArgs = [];
            } else if (campaignFilter === "ALL_GLOBAL") {
                whereSql = `WHERE "isBot" = FALSE`;
                sqlArgs = [];
            }

            const summaryRows = (await prisma.$queryRawUnsafe(
                `
                SELECT
                    "campaign",
                    "targetKey",
                    "button",
                    COUNT(*)::int AS "totalClicks",
                    COUNT(DISTINCT "ipHash")::int AS "uniqueVisitors"
                FROM "EmailCampaignClick"
                ${whereSql}
                GROUP BY "campaign", "targetKey", "button"
                ORDER BY "totalClicks" DESC
                `,
                ...sqlArgs
            )) as any[];

            const totalsRow = (await prisma.$queryRawUnsafe(
                `
                SELECT
                    COUNT(*)::int AS "allClicks",
                    COUNT(DISTINCT "ipHash")::int AS "allUnique",
                    COUNT(*) FILTER (WHERE "targetKey" = 'inscription')::int AS "inscriptionClicks",
                    COUNT(DISTINCT "ipHash") FILTER (WHERE "targetKey" = 'inscription')::int AS "inscriptionUnique",
                    COUNT(*) FILTER (WHERE "targetKey" = 'demo')::int AS "demoClicks",
                    COUNT(DISTINCT "ipHash") FILTER (WHERE "targetKey" = 'demo')::int AS "demoUnique",
                    COUNT(*) FILTER (WHERE "targetKey" = 'pourquoi')::int AS "videoClicks"
                FROM "EmailCampaignClick"
                ${whereSql}
                `,
                ...sqlArgs
            )) as any[];

            const recentClicks = (await prisma.$queryRawUnsafe(
                `
                SELECT "id", "campaign", "button", "targetKey", "recipientEmail", "ipHash", "userAgent", "createdAt"
                FROM "EmailCampaignClick"
                ${whereSql}
                ORDER BY "createdAt" DESC
                LIMIT 100
                `,
                ...sqlArgs
            )) as any[];

            const unsubCount = await prisma.aiSalesSuppressionEntry.count({
                where: { reason: { contains: campaignFilter } },
            });

            return NextResponse.json({
                campaign: campaignFilter,
                totals: totalsRow[0] || {
                    allClicks: 0,
                    allUnique: 0,
                    inscriptionClicks: 0,
                    inscriptionUnique: 0,
                },
                unsubscribes: unsubCount,
                byButton: summaryRows,
                recentClicks,
            });
        } catch (err: any) {
            return NextResponse.json({ error: err?.message || "Stats error" }, { status: 500 });
        }
    }

    // Mode redirection + enregistrement du clic
    const campaign = (searchParams.get("c") || "bet_lancement_100").slice(0, 80);
    const button = (searchParams.get("btn") || "cta_inscription").slice(0, 80);
    const targetKey = (searchParams.get("to") || "inscription").toLowerCase();
    const rawEmail = (searchParams.get("e") || "").trim();
    const recipientEmail = rawEmail && rawEmail.includes("@") && !rawEmail.includes("{") && !rawEmail.includes("[") ? rawEmail.toLowerCase() : null;

    const baseDest = ALLOWED_TARGETS[targetKey] || ALLOWED_TARGETS.inscription;
    const destUrl = new URL(baseDest);
    destUrl.searchParams.set("utm_source", "email_bet_cvc");
    destUrl.searchParams.set("utm_medium", "email_campaign_67k");
    destUrl.searchParams.set("utm_campaign", campaign);
    destUrl.searchParams.set("utm_content", button);

    const ipRaw = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
    const ua = request.headers.get("user-agent") || "unknown";
    const isBot = /(barracuda|proofpoint|mimecast|safelinks|googleimageproxy|crawler|spider|headless)/i.test(ua);

    try {
        await ensureClickTable();
        const id = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
        await prisma.$executeRawUnsafe(
            `
            INSERT INTO "EmailCampaignClick"
                ("id", "campaign", "button", "targetKey", "destinationUrl", "recipientEmail", "ipHash", "userAgent", "isBot")
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            `,
            id,
            campaign,
            button,
            targetKey,
            destUrl.toString(),
            recipientEmail,
            simpleHash(ipRaw),
            ua.slice(0, 240),
            isBot
        );

        if (recipientEmail && !isBot) {
            const matchedCompany = await prisma.aiSalesCompany.findFirst({
                where: { email: { equals: recipientEmail, mode: "insensitive" } },
                select: { id: true },
            });
            if (matchedCompany) {
                await prisma.aiSalesCompany.update({
                    where: { id: matchedCompany.id },
                    data: {
                        videoClickedAt: new Date(),
                        videoClickCount: { increment: 1 },
                    },
                });
            }
        }
    } catch (err) {
        console.warn("[TRACK_CLICK_ERR]", err);
    }

    return NextResponse.redirect(destUrl.toString(), 302);
}
