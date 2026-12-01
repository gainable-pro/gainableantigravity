/**
 * Centralized JWT secret helper.
 * Never falls back to a public hardcoded secret in production.
 */
if (typeof window !== "undefined") {
    throw new Error("SECURITY: src/lib/jwt-secret.ts cannot be imported in client-side code.");
}

export function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (secret && secret.trim().length > 0) {
        return secret;
    }
    if (process.env.NODE_ENV !== "production") {
        return "default_super_secret_for_dev_only";
    }
    throw new Error("CRITICAL: JWT_SECRET environment variable is missing in production.");
}
