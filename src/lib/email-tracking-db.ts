import { prisma } from "@/lib/prisma";

let tablesInitialized = false;

export async function ensureEmailTrackingTables(): Promise<void> {
    if (tablesInitialized) return;
    try {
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
        await prisma.$executeRawUnsafe(`
            CREATE TABLE IF NOT EXISTS "EmailDeliveryEvent" (
                "id" TEXT PRIMARY KEY,
                "eventType" TEXT NOT NULL,
                "recipientEmail" TEXT NOT NULL,
                "senderDomain" TEXT,
                "subject" TEXT,
                "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);
        await prisma.$executeRawUnsafe(`
            CREATE INDEX IF NOT EXISTS "EmailDeliveryEvent_type_createdAt_idx"
            ON "EmailDeliveryEvent" ("eventType", "createdAt" DESC);
        `);
        tablesInitialized = true;
    } catch (err) {
        console.warn("[EMAIL_TRACKING_TABLES_INIT]", err);
    }
}

export function hashVisitorIp(ipRaw: string): string {
    let h = 0;
    for (let i = 0; i < ipRaw.length; i++) {
        h = (Math.imul(31, h) + ipRaw.charCodeAt(i)) | 0;
    }
    return Math.abs(h).toString(36);
}

export function detectAutomatedScannerBot(ua: string, campaign?: string): boolean {
    if (
        /(barracuda|proofpoint|mimecast|safelinks|ATP|googleimageproxy|crawler|spider|headless|bot\/|antivirus|fortimail|hornetsecurity|go-http-client|python-requests|curl\/|wget\/|chrome\/74\.)/i.test(
            ua || ""
        )
    ) {
        return true;
    }
    if (campaign) {
        if (/^3D/i.test(campaign)) return true;
        if (!/^(cvc_|bet_|diag_|mc_|ai_sales|cloud_|prog_|email_)/i.test(campaign)) return true;
    }
    return false;
}

export function detectDeviceLabel(ua: string): "MOBILE" | "TABLET" | "DESKTOP" {
    const lower = (ua || "").toLowerCase();
    if (/ipad|tablet/.test(lower)) return "TABLET";
    if (/iphone|android|mobile/.test(lower)) return "MOBILE";
    return "DESKTOP";
}

export async function insertTrackedEmailClick(params: {
    campaign: string;
    button: string;
    targetKey: string;
    destinationUrl: string;
    recipientEmail?: string | null;
    ipRaw: string;
    userAgent: string;
}): Promise<{ isBot: boolean }> {
    let isBot = detectAutomatedScannerBot(params.userAgent, params.campaign);
    try {
        await ensureEmailTrackingTables();
        const id = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
        const ipHash = hashVisitorIp(params.ipRaw);
        const cleanEmail =
            params.recipientEmail &&
            params.recipientEmail.includes("@") &&
            !params.recipientEmail.includes("{") &&
            !params.recipientEmail.includes("[")
                ? params.recipientEmail.trim().toLowerCase()
                : null;

        await prisma.$executeRawUnsafe(
            `
            INSERT INTO "EmailCampaignClick"
                ("id", "campaign", "button", "targetKey", "destinationUrl", "recipientEmail", "ipHash", "userAgent", "isBot")
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            `,
            id,
            params.campaign.slice(0, 80),
            params.button.slice(0, 80),
            params.targetKey.slice(0, 60),
            params.destinationUrl.slice(0, 500),
            cleanEmail,
            ipHash,
            (params.userAgent || "unknown").slice(0, 240),
            isBot
        );

        // Détection automatique des rafales d'antivirus B2B (3+ boutons distincts cliqués en <= 5 secondes par la même IP)
        const burstUpdated = await prisma.$executeRawUnsafe(
            `
            UPDATE "EmailCampaignClick"
            SET "isBot" = TRUE
            WHERE "ipHash" = $1
              AND "createdAt" >= NOW() - INTERVAL '10 seconds'
              AND (
                SELECT COUNT(DISTINCT "button")
                FROM "EmailCampaignClick"
                WHERE "ipHash" = $1
                  AND "createdAt" >= NOW() - INTERVAL '5 seconds'
              ) >= 3
            `,
            ipHash
        );
        if (Number(burstUpdated) > 0) {
            isBot = true;
        }
    } catch (err) {
        console.warn("[INSERT_TRACKED_CLICK_ERR]", err);
    }
    return { isBot };
}

export async function insertDeliveryEvent(params: {
    eventType: string;
    recipientEmail: string;
    senderDomain?: string | null;
    subject?: string | null;
}): Promise<void> {
    try {
        await ensureEmailTrackingTables();
        const id = `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
        await prisma.$executeRawUnsafe(
            `
            INSERT INTO "EmailDeliveryEvent"
                ("id", "eventType", "recipientEmail", "senderDomain", "subject")
            VALUES ($1, $2, $3, $4, $5)
            `,
            id,
            params.eventType.slice(0, 40),
            params.recipientEmail.trim().toLowerCase().slice(0, 180),
            (params.senderDomain || "").slice(0, 80) || null,
            (params.subject || "").slice(0, 200) || null
        );
    } catch (err) {
        console.warn("[INSERT_DELIVERY_EVENT_ERR]", err);
    }
}
