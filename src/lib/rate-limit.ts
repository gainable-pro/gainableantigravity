/**
 * Lightweight in-memory sliding-window rate limiter per IP + bucket key.
 * Protects login and password-reset endpoints from automated brute-force bursts
 * without requiring external Redis infrastructure.
 */
interface BucketEntry {
    count: number;
    resetAt: number;
}

const buckets = new Map<string, BucketEntry>();

export function checkRateLimit(
    req: Request,
    namespace: string,
    maxRequests: number,
    windowMs: number
): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();

    // Periodic cleanup to keep memory bounded
    if (buckets.size > 5000) {
        for (const [k, v] of buckets.entries()) {
            if (v.resetAt <= now) buckets.delete(k);
        }
    }

    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : (req.headers.get("x-real-ip") || "unknown");
    const key = `${namespace}:${ip}`;

    const entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, retryAfterSec: 0 };
    }

    if (entry.count >= maxRequests) {
        return {
            allowed: false,
            retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
        };
    }

    entry.count += 1;
    return { allowed: true, retryAfterSec: 0 };
}
