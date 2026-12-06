import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureAiSalesSeeded } from "@/lib/ai-sales/market-playbooks";
import { insertTrackedEmailClick } from "@/lib/email-tracking-db";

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

function parseSrcCampaignAndButton(srcTag: string, destUrl: string): {
    campaign: string;
    button: string;
    targetKey: string;
} {
    let campaign = srcTag;
    let button = "cta_main";
    if (srcTag.endsWith("_short")) {
        campaign = srcTag.replace(/_short$/, "");
        button = destUrl.includes("DIAG100") ? "cta_diag100_inscription" : "video_short_30s";
    } else if (srcTag.endsWith("_1min")) {
        campaign = srcTag.replace(/_1min$/, "");
        button = destUrl.includes("diagnostic-immobilier") ? "rubrique_diag_immo" : "video_pres_1min";
    }
    const targetKey = destUrl.includes("inscription")
        ? "inscription"
        : destUrl.includes("/demo")
          ? "demo"
          : destUrl.includes("diagnostic-immobilier")
            ? "diag_immo"
            : "pourquoi";

    return { campaign, button, targetKey };
}

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const prospectId = searchParams.get("p");
    const emailParam = (searchParams.get("email") || "").trim().toLowerCase();
    const safeDestination = sanitizeDestination(searchParams.get("dest"));
    const srcTag = searchParams.get("src") || "ai_sales_email";

    const ipRaw =
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        req.headers.get("x-real-ip") ||
        "unknown";
    const ua = req.headers.get("user-agent") || "unknown";

    try {
        const parsed = parseSrcCampaignAndButton(srcTag, safeDestination);
        let resolvedEmail: string | null =
            emailParam && emailParam.includes("@") && !emailParam.includes("{")
                ? emailParam
                : null;
        let labelForLog = resolvedEmail || srcTag;

        await ensureAiSalesSeeded();

        if (prospectId) {
            const prospect = await prisma.aiSalesProspect.findUnique({
                where: { id: prospectId },
                include: {
                    company: { select: { id: true, name: true, email: true, countryCode: true } },
                },
            });

            if (prospect) {
                resolvedEmail = prospect.company.email || resolvedEmail;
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

        // Insert into unified SQL click table (with anti-bot scanner detection)
        const { isBot } = await insertTrackedEmailClick({
            campaign: parsed.campaign,
            button: parsed.button,
            targetKey: parsed.targetKey,
            destinationUrl: safeDestination,
            recipientEmail: resolvedEmail,
            ipRaw,
            userAgent: ua,
        });

        // Increment company click counter when email is known and visitor is human
        if (resolvedEmail && !prospectId && !isBot) {
            const matchedComp = await prisma.aiSalesCompany.findFirst({
                where: { email: { equals: resolvedEmail, mode: "insensitive" } },
                select: { id: true, name: true, city: true, countryCode: true },
            });
            if (matchedComp) {
                labelForLog = `${matchedComp.name} (${matchedComp.city || matchedComp.countryCode})`;
                await prisma.aiSalesCompany.update({
                    where: { id: matchedComp.id },
                    data: {
                        videoClickedAt: new Date(),
                        videoClickCount: { increment: 1 },
                    },
                });
            }
        }

        if (!isBot) {
            const reportingAgent = await prisma.aiSalesAgentConfig.findFirst({
                where: { code: "ag_19_reporting" },
                select: { id: true },
            });
            const fallbackAgent =
                reportingAgent ||
                (await prisma.aiSalesAgentConfig.findFirst({ select: { id: true } }));

            if (fallbackAgent) {
                await prisma.aiSalesAgentRun.create({
                    data: {
                        agentId: fallbackAgent.id,
                        brandSlug: srcTag.slice(0, 60),
                        companyName: labelForLog.slice(0, 120),
                        missionSummary: `Clic Email -> ${safeDestination}`,
                        status: "SUCCEEDED",
                        toolsUsed: ["video_click_tracker"],
                        sourcesConsulted: [safeDestination, srcTag, resolvedEmail || "anonyme"],
                        costEur: 0,
                        durationMs: 1,
                        executedOn: "CLOUD",
                    },
                });
            }
        }
    } catch (e) {
        console.error("[AI Sales Video Click Tracking]", e);
    }

    return NextResponse.redirect(safeDestination, { status: 302 });
}
