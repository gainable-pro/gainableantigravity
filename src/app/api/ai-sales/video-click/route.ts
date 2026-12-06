import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureAiSalesSeeded } from "@/lib/ai-sales/market-playbooks";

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

    const srcTag = searchParams.get("src") || "ai_sales_email";

    try {
        await ensureAiSalesSeeded();
        let labelForLog = srcTag;

        if (prospectId) {
            const prospect = await prisma.aiSalesProspect.findUnique({
                where: { id: prospectId },
                include: { company: { select: { id: true, name: true, countryCode: true } } },
            });

            if (prospect) {
                labelForLog = `${prospect.company.name} (${prospect.company.countryCode})`;
                const now = new Date();
                await Promise.all([
                    prisma.aiSalesCompany.update({
                        where: { id: prospect.companyId },
                        data: {
                            videoClickedAt: now,
                            videoClickCount: { increment: 1 },
                        },
                    }),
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
        }

        await prisma.aiSalesAgentRun.create({
            data: {
                agentId: "ag_19_reporting",
                brandSlug: srcTag.slice(0, 60),
                companyName: labelForLog.slice(0, 120),
                missionSummary: `Clic Vidéo Acquisition -> ${safeDestination}`,
                status: "SUCCEEDED",
                toolsUsed: ["video_click_tracker"],
                sourcesConsulted: [safeDestination, srcTag, prospectId || "template_preview"],
                costEur: 0,
                durationMs: 1,
                executedOn: "CLOUD",
            },
        });
    } catch (e) {
        console.error("[AI Sales Video Click Tracking]", e);
    }

    return NextResponse.redirect(safeDestination, { status: 302 });
}
