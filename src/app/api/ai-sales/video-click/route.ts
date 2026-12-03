import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ALLOWED_REDIRECT_HOSTS = new Set([
    "gainable.fr",
    "www.gainable.fr",
    "gainable.ma",
    "www.gainable.ma",
    "gainable.be",
    "www.gainable.be",
    "gainable.ch",
    "www.gainable.ch",
    "ductedexpert.com",
    "www.ductedexpert.com",
]);

const FALLBACK_VIDEO_URL = "https://www.gainable.fr/climatisation";

function sanitizeDestination(rawDest: string | null): string {
    if (!rawDest) return FALLBACK_VIDEO_URL;
    try {
        const parsed = new URL(rawDest);
        if (
            (parsed.protocol === "https:" || parsed.protocol === "http:") &&
            ALLOWED_REDIRECT_HOSTS.has(parsed.hostname.toLowerCase())
        ) {
            return parsed.toString();
        }
    } catch {
        // Ignore malformed URLs and use safe fallback
    }
    return FALLBACK_VIDEO_URL;
}

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const prospectId = searchParams.get("p");
    const safeDestination = sanitizeDestination(searchParams.get("dest"));

    if (prospectId) {
        try {
            const prospect = await prisma.aiSalesProspect.findUnique({
                where: { id: prospectId },
                select: { id: true, companyId: true, stage: true },
            });

            if (prospect) {
                const now = new Date();
                await Promise.all([
                    prisma.aiSalesCompany.update({
                        where: { id: prospect.companyId },
                        data: {
                            videoClickedAt: now,
                            videoClickCount: { increment: 1 },
                        },
                    }),
                    // Upgrade to VIDEO_WATCHED hot lead if not already in a further closing stage
                    ...(["SENT", "APPROVED", "QUALIFIED", "PENDING_HUMAN"].includes(prospect.stage)
                        ? [
                              prisma.aiSalesProspect.update({
                                  where: { id: prospect.id },
                                  data: { stage: "VIDEO_WATCHED" },
                              }),
                          ]
                        : []),
                ]);
            }
        } catch (e) {
            // Never block the prospect's redirect if DB tracking encounters an issue
            console.error("[AI Sales Video Click Tracking]", e);
        }
    }

    return NextResponse.redirect(safeDestination, { status: 302 });
}
