import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCronOrAdmin } from "@/lib/cron-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PLATFORM_KEY = "LINKEDIN_PAGE_GAINABLE";
const DEFAULT_MAKE_WEBHOOK_URL = "https://hook.eu2.make.com/s7h6xliad2r56mhzim24yd7nqcl3fj1s";
const DEFAULT_MAKE_WEBHOOK_SECRET = "gainable_li_page_hook_2027_9f4b2c8e";

function extractCleanTitle(caption: string): string {
    const firstLine = (caption.split(/\r?\n/).find((l) => l.trim().length > 0) || "Gainable.fr - La plateforme des experts")
        .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "")
        .replace(/\s+/g, " ")
        .trim();
    if (!firstLine) return "Gainable.fr - La plateforme des experts";
    return firstLine.length > 110 ? `${firstLine.slice(0, 107).trim()}...` : firstLine;
}

export async function GET(req: Request) {
    if (!(await verifyCronOrAdmin(req))) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const dryRun = searchParams.get("dryRun") === "1" || searchParams.get("dryRun") === "true";

    try {
        const now = new Date();

        const [pendingCount, publishedCount, nextUpcoming] = await Promise.all([
            prisma.scheduledPost.count({
                where: { platform: PLATFORM_KEY, status: "PENDING" },
            }),
            prisma.scheduledPost.count({
                where: { platform: PLATFORM_KEY, status: "PUBLISHED" },
            }),
            prisma.scheduledPost.findFirst({
                where: { platform: PLATFORM_KEY, status: "PENDING" },
                orderBy: { scheduledAt: "asc" },
            }),
        ]);

        if (dryRun) {
            return NextResponse.json({
                success: true,
                dryRun: true,
                now: now.toISOString(),
                queue: {
                    pendingCount,
                    publishedCount,
                    nextScheduledAt: nextUpcoming?.scheduledAt ?? null,
                    nextId: nextUpcoming?.id ?? null,
                    nextTitle: nextUpcoming ? extractCleanTitle(nextUpcoming.content) : null,
                    nextImageUrl: nextUpcoming?.imageUrl ?? null,
                },
            });
        }

        // Recover any stuck PROCESSING lock older than 30 minutes
        const staleLockCutoff = new Date(now.getTime() - 30 * 60 * 1000);
        await prisma.scheduledPost.updateMany({
            where: {
                platform: PLATFORM_KEY,
                status: "PROCESSING",
                updatedAt: { lt: staleLockCutoff },
            },
            data: { status: "PENDING" },
        });

        // Take at most 1 due post per execution so LinkedIn never receives bursts
        const duePost = await prisma.scheduledPost.findFirst({
            where: {
                platform: PLATFORM_KEY,
                status: "PENDING",
                scheduledAt: { lte: now },
            },
            orderBy: { scheduledAt: "asc" },
        });

        if (!duePost) {
            return NextResponse.json({
                success: true,
                published: false,
                message: "No LinkedIn Page post due at this time.",
                queue: {
                    pendingCount,
                    publishedCount,
                    nextScheduledAt: nextUpcoming?.scheduledAt ?? null,
                },
            });
        }

        // Atomic claim to prevent duplicate concurrent dispatches
        const claim = await prisma.scheduledPost.updateMany({
            where: { id: duePost.id, status: "PENDING" },
            data: { status: "PROCESSING" },
        });

        if (claim.count === 0) {
            return NextResponse.json({
                success: true,
                published: false,
                message: "Post already claimed by another worker.",
            });
        }

        const webhookUrl = process.env.MAKE_LINKEDIN_PAGE_WEBHOOK_URL?.trim() || DEFAULT_MAKE_WEBHOOK_URL;
        const webhookSecret = process.env.MAKE_LINKEDIN_PAGE_WEBHOOK_SECRET?.trim() || DEFAULT_MAKE_WEBHOOK_SECRET;
        const title = extractCleanTitle(duePost.content);
        const mediaType = /\.mp4(\?|$)/i.test(duePost.imageUrl || "") ? "video" : "image";

        try {
            const resp = await fetch(webhookUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    secret: webhookSecret,
                    mediaType,
                    title,
                    altText: `${title} - Gainable.fr La plateforme des experts`,
                    caption: duePost.content,
                    imageUrl: duePost.imageUrl,
                    campaignName: "Calendrier Automatisé Page Gainable.fr 2027",
                    postId: duePost.id,
                }),
            });

            const bodyText = await resp.text();

            if (!resp.ok) {
                await prisma.scheduledPost.update({
                    where: { id: duePost.id },
                    data: { status: "PENDING" },
                });
                return NextResponse.json(
                    {
                        success: false,
                        error: `Make webhook HTTP ${resp.status}: ${bodyText.slice(0, 200)}`,
                        postId: duePost.id,
                    },
                    { status: 502 }
                );
            }

            await prisma.scheduledPost.update({
                where: { id: duePost.id },
                data: { status: "PUBLISHED" },
            });

            return NextResponse.json({
                success: true,
                published: true,
                postId: duePost.id,
                title,
                scheduledAt: duePost.scheduledAt,
                makeResponse: bodyText.slice(0, 120),
                remainingPending: Math.max(0, pendingCount - 1),
            });
        } catch (dispatchErr) {
            await prisma.scheduledPost.update({
                where: { id: duePost.id },
                data: { status: "PENDING" },
            });
            throw dispatchErr;
        }
    } catch (error) {
        console.error("[Cron publish-linkedin-page] Error:", error);
        return NextResponse.json({ error: "Server Error" }, { status: 500 });
    }
}
