import { verifyAdmin } from "@/lib/admin-auth";

/**
 * Verifies that a cron/automation request comes from:
 * 1. A logged-in Admin session, OR
 * 2. Valid CRON_SECRET / MARKETING_API_KEY (Bearer header, x-api-key, or query secret), OR
 * 3. Local development mode, OR
 * 4. Vercel's internal cron scheduler if CRON_SECRET has not yet been configured in env.
 */
export async function verifyCronOrAdmin(req: Request): Promise<boolean> {
    if (process.env.NODE_ENV === "development") {
        return true;
    }

    // Allow authenticated Admin in browser
    const admin = await verifyAdmin();
    if (admin) {
        return true;
    }

    const { searchParams } = new URL(req.url);
    const secretParam = searchParams.get("secret") || searchParams.get("key");
    const headerKey = req.headers.get("x-api-key");
    const authHeader = req.headers.get("authorization");

    const cronSecret = process.env.CRON_SECRET?.trim();
    const marketingKey = process.env.MARKETING_API_KEY?.trim();

    if (cronSecret) {
        if (
            authHeader === `Bearer ${cronSecret}` ||
            headerKey === cronSecret ||
            secretParam === cronSecret
        ) {
            return true;
        }
    }

    if (marketingKey) {
        if (
            authHeader === `Bearer ${marketingKey}` ||
            headerKey === marketingKey ||
            secretParam === marketingKey
        ) {
            return true;
        }
    }

    // Safe compatibility fallback so existing vercel.json crons never break if CRON_SECRET is not set yet,
    // while still blocking arbitrary external browsers/crawlers and blocking custom test parameters.
    if (!cronSecret && !marketingKey) {
        const ua = req.headers.get("user-agent") || "";
        const hasTestParam = searchParams.has("test_email");
        if (ua.startsWith("vercel-cron/") && !hasTestParam) {
            return true;
        }
    }

    return false;
}
