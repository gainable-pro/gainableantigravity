import { PrismaClient } from "@prisma/client";

if (typeof window !== "undefined") {
    throw new Error("SECURITY: src/lib/prisma.ts cannot be imported in client-side code.");
}

const prismaClientSingleton = () => {
    let url = process.env.DATABASE_URL;
    
    // Force connection limitation & generous pool timeout for Vercel Serverless & Build workflows
    if (url && !url.includes("connection_limit")) {
        url = url.includes("?") ? `${url}&connection_limit=5&pool_timeout=30` : `${url}?connection_limit=5&pool_timeout=30`;
    }

    return new PrismaClient(url ? { datasources: { db: { url } } } : undefined);
};

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>;

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClientSingleton | undefined;
};

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

globalForPrisma.prisma = prisma;

export async function withDbRetry<T>(fn: () => Promise<T>, retries = 2, delayMs = 350): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            return await fn();
        } catch (err) {
            lastError = err;
            if (attempt < retries) {
                await new Promise((res) => setTimeout(res, delayMs * (attempt + 1)));
            }
        }
    }
    throw lastError;
}
