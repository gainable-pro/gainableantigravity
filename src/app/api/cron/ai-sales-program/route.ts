import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCronOrAdmin } from "@/lib/cron-auth";
import { ensureAiSalesSeeded, resolveStrictBrandIdentity } from "@/lib/ai-sales/market-playbooks";
import {
    getVerifiedOutreachDomains,
    pickRotatingOutreachSender,
    computeWarmupPerDomainCap,
    isCloudAutopilotEnabled,
} from "@/lib/ai-sales/outreach-sender";
import { buildProMarketingEmailHtml } from "@/lib/ai-sales/pro-html-email-template";
import { buildAll220ProgramMetadata, TEN_MARKETS } from "@/lib/ai-sales/full-22-weeks-program";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function getParisIsoDate(now = new Date()): string {
    // Format YYYY-MM-DD in Europe/Paris timezone
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Paris",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(now);
    const y = parts.find((p) => p.type === "year")?.value || "2026";
    const m = parts.find((p) => p.type === "month")?.value || "12";
    const d = parts.find((p) => p.type === "day")?.value || "06";
    return `${y}-${m}-${d}`;
}

function daysBetweenIso(scheduledIso: string, currentIso: string): number {
    const a = new Date(`${scheduledIso}T00:00:00Z`).getTime();
    const b = new Date(`${currentIso}T00:00:00Z`).getTime();
    return Math.round((b - a) / 86_400_000);
}

export async function GET(req: NextRequest) {
    if (!(await verifyCronOrAdmin(req))) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        await ensureAiSalesSeeded();

        const outreachApiKey = process.env.RESEND_OUTREACH_API_KEY;
        if (!outreachApiKey) {
            return NextResponse.json({
                ok: false,
                reason: "MISSING_RESEND_OUTREACH_API_KEY",
            });
        }

        const globalCtrl = await prisma.aiSalesGlobalControl.findUnique({ where: { id: "global" } });
        if (globalCtrl?.emergencyKillSwitch) {
            return NextResponse.json({
                ok: false,
                reason: "KILL_SWITCH_ACTIVE",
            });
        }

        const autopilotOn = await isCloudAutopilotEnabled();
        const forceTemplateId = req.nextUrl.searchParams.get("forceTemplateId");
        const forceLimit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit") || "0"), 0), 200);

        if (!autopilotOn && !forceTemplateId) {
            return NextResponse.json({
                ok: true,
                skipped: true,
                reason: "CLOUD_AUTOPILOT_PAUSED",
            });
        }

        const verifiedDomains = await getVerifiedOutreachDomains();
        if (verifiedDomains.length === 0) {
            return NextResponse.json({
                ok: false,
                reason: "NO_VERIFIED_OUTREACH_DOMAINS",
                message: "Aucun domaine secondaire vérifié trouvé sur le compte Resend Outreach.",
            });
        }

        const todayParis = getParisIsoDate();
        const warmup = computeWarmupPerDomainCap(todayParis);
        const dailyTotalCap = verifiedDomains.length * warmup.perDomainDaily;
        // 6 automatic cron runs per day (08h15, 10h15, 12h15, 14h15, 16h15, 18h15 Paris)
        const perRunSlotCap = forceLimit > 0 ? forceLimit : Math.ceil(dailyTotalCap / 6);

        const startOfToday = new Date();
        startOfToday.setUTCHours(0, 0, 0, 0);

        const sentTodayCount = await prisma.aiSalesAgentRun.count({
            where: {
                toolsUsed: { has: "cloud_email_program" },
                createdAt: { gte: startOfToday },
            },
        });

        const remainingToday = Math.max(0, dailyTotalCap - sentTodayCount);
        const runBudget = Math.min(perRunSlotCap, remainingToday);

        if (runBudget <= 0) {
            return NextResponse.json({
                ok: true,
                skipped: true,
                reason: "DAILY_WARMUP_QUOTA_REACHED",
                todayParis,
                sentTodayCount,
                dailyTotalCap,
                verifiedDomains,
            });
        }

        const all220 = buildAll220ProgramMetadata();
        // Active waves: either explicitly forced by admin OR scheduled for today / yesterday (2-day smooth delivery window)
        const activeWaves = forceTemplateId
            ? all220.filter((t) => t.id === forceTemplateId)
            : all220.filter((t) => {
                  const diff = daysBetweenIso(t.isoDate, todayParis);
                  return diff >= 0 && diff <= 1;
              });

        if (activeWaves.length === 0) {
            return NextResponse.json({
                ok: true,
                skipped: true,
                reason: "NO_WAVE_SCHEDULED_TODAY",
                todayParis,
                nextWaveDate: all220.find((t) => t.isoDate > todayParis)?.isoDate || null,
                dailyTotalCap,
                verifiedDomains,
            });
        }

        // Load suppression list & agent reference for logging
        const [suppressedRows, senderAgent] = await Promise.all([
            prisma.aiSalesSuppressionEntry.findMany({
                where: { email: { not: null } },
                select: { email: true },
            }),
            prisma.aiSalesAgentConfig.findFirst({
                orderBy: { code: "asc" },
                select: { id: true },
            }),
        ]);

        if (!senderAgent) {
            return NextResponse.json({ ok: false, reason: "NO_AGENT_CONFIG" });
        }

        const suppressedSet = new Set(
            suppressedRows.map((s) => (s.email || "").trim().toLowerCase()).filter(Boolean)
        );

        const perWaveQuota = Math.max(1, Math.ceil(runBudget / activeWaves.length));
        let totalDispatchedThisRun = 0;
        const perWaveReport: Array<{ templateId: string; country: string; sent: number }> = [];

        for (const tpl of activeWaves) {
            if (totalDispatchedThisRun >= runBudget) break;
            const waveAllowance = Math.min(perWaveQuota, runBudget - totalDispatchedThisRun);

            const marketSpec = TEN_MARKETS.find((m) => m.countryCode === tpl.countryCode);
            const strictId = resolveStrictBrandIdentity(tpl.countryCode, tpl.lang);

            // Exclude companies already sent THIS specific template step
            const alreadySentRuns = await prisma.aiSalesAgentRun.findMany({
                where: {
                    toolsUsed: { has: tpl.id },
                },
                select: { companyName: true },
            });
            const alreadySentEmails = new Set(
                alreadySentRuns.map((r) => (r.companyName || "").trim().toLowerCase()).filter(Boolean)
            );

            // Fetch pure HVAC installer candidates for this country (excluding Bureaux d'études & Diagnostiqueurs DPE)
            const countryWhere =
                tpl.countryCode === "CA"
                    ? { in: ["CA", "CA_QC"] }
                    : tpl.countryCode;

            const candidates = await prisma.aiSalesCompany.findMany({
                where: {
                    countryCode: countryWhere as any,
                    doNotContact: false,
                    email: { not: null },
                    emailVerified: true,
                    NOT: [
                        { sector: { contains: "bureau", mode: "insensitive" } },
                        { sector: { contains: "diagnostiqueur", mode: "insensitive" } },
                        { sector: { contains: "engineering", mode: "insensitive" } },
                    ],
                },
                orderBy: [{ googleReviewsCount: "desc" }, { id: "asc" }],
                take: waveAllowance + alreadySentEmails.size + 40,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    city: true,
                    countryCode: true,
                },
            });

            const eligible = candidates
                .filter((c) => {
                    const em = (c.email || "").trim().toLowerCase();
                    return (
                        em.includes("@") &&
                        !suppressedSet.has(em) &&
                        !alreadySentEmails.has(em)
                    );
                })
                .slice(0, waveAllowance);

            if (eligible.length === 0) {
                perWaveReport.push({ templateId: tpl.id, country: tpl.countryCode, sent: 0 });
                continue;
            }

            const useShort30s = tpl.defaultVideo === "short";
            const landingUrl = useShort30s ? strictId.shortVideoSiteUrl : strictId.fullVideoSiteUrl;
            const videoCtaLabel = useShort30s ? strictId.shortCtaLabel : strictId.fullCtaLabel;
            const srcTag = `${tpl.id}_${useShort30s ? "short" : "1min"}`;
            const isFrancophoneBrand = ["FR", "CH", "BE"].includes(tpl.countryCode);

            // Prepare personalized batch payloads (chunks of 50 for Resend /emails/batch)
            const CHUNK_SIZE = 50;
            let sentForWave = 0;

            for (let i = 0; i < eligible.length; i += CHUNK_SIZE) {
                const slice = eligible.slice(i, i + CHUNK_SIZE);
                const batchPayload = [];

                for (let j = 0; j < slice.length; j++) {
                    const comp = slice[j];
                    const cleanEmail = (comp.email || "").trim();
                    const realCompany = comp.name || marketSpec?.sampleCompany || "Pro HVAC";
                    const realCity = comp.city || marketSpec?.sampleCity || tpl.countryLabelFr;

                    // Replace sample company & sample city with the real prospect's company & city!
                    const personalizedSubject = marketSpec
                        ? tpl.subject
                              .split(marketSpec.sampleCompany)
                              .join(realCompany)
                              .split(marketSpec.sampleCity)
                              .join(realCity)
                        : tpl.subject;

                    const personalizedBody = marketSpec
                        ? tpl.body
                              .split(marketSpec.sampleCompany)
                              .join(realCompany)
                              .split(marketSpec.sampleCity)
                              .join(realCity)
                        : tpl.body;

                    const trackedUrl = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(srcTag)}&email=${encodeURIComponent(cleanEmail)}&dest=${encodeURIComponent(landingUrl)}`;
                    const unsubscribeUrl = `https://www.gainable.fr/api/desinscription?email=${encodeURIComponent(cleanEmail)}`;

                    const html = buildProMarketingEmailHtml({
                        countryCode: tpl.countryCode,
                        lang: tpl.lang,
                        bodyText: personalizedBody,
                        useShort30s,
                        videoTrackingUrl: trackedUrl,
                        unsubscribeUrl,
                        heroBadgeOverride: tpl.heroBadge,
                        heroTitleLine1Override: tpl.heroLine1,
                        heroTitleLine2Override: tpl.heroLine2,
                    }).html;

                    const sender = await pickRotatingOutreachSender({
                        brandSlug: isFrancophoneBrand ? `gainable-${tpl.countryCode.toLowerCase()}` : "ductedexpert",
                        brandFromName: strictId.fromName,
                        fallbackFromEmail: `contact@${verifiedDomains[0]}`,
                        defaultReplyTo: isFrancophoneBrand ? "contact@gainable.fr" : "contact@ductedexpert.com",
                        countryCode: tpl.countryCode,
                        rotationIndex: sentTodayCount + totalDispatchedThisRun + j,
                    });

                    batchPayload.push({
                        from: sender.fromHeader,
                        reply_to: sender.replyTo,
                        to: [cleanEmail],
                        subject: personalizedSubject,
                        html,
                        text: `${personalizedBody}\n\n${videoCtaLabel} : ${trackedUrl}\n\n${strictId.unsubscribeLabel} : ${unsubscribeUrl}`,
                        headers: {
                            "List-Unsubscribe": `<${unsubscribeUrl}>`,
                            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
                        },
                    });
                }

                const batchRes = await fetch("https://api.resend.com/emails/batch", {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${outreachApiKey}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(batchPayload),
                });

                if (batchRes.ok) {
                    // Record every dispatched recipient permanently in Supabase to guarantee zero duplicate sends
                    await prisma.aiSalesAgentRun.createMany({
                        data: slice.map((comp) => ({
                            agentId: senderAgent.id,
                            companyName: (comp.email || "").trim().toLowerCase(),
                            brandSlug: tpl.id,
                            missionSummary: `Envoi Cloud Programmé ${tpl.id} (${tpl.countryCode}) -> ${comp.name}`,
                            status: "SUCCEEDED",
                            toolsUsed: ["cloud_email_program", tpl.id],
                            sourcesConsulted: [comp.name || "", comp.city || ""],
                            executedOn: "CLOUD",
                        })),
                    });

                    sentForWave += slice.length;
                    totalDispatchedThisRun += slice.length;
                } else {
                    const errTxt = await batchRes.text().catch(() => "");
                    console.error(`[Cloud Email Program] Resend batch error (${tpl.id}):`, errTxt);
                    break;
                }
            }

            perWaveReport.push({
                templateId: tpl.id,
                country: tpl.countryCode,
                sent: sentForWave,
            });
        }

        return NextResponse.json({
            ok: true,
            todayParis,
            warmupPhase: warmup.phaseLabel,
            verifiedDomains,
            dailyTotalCap,
            sentBeforeRun: sentTodayCount,
            dispatchedThisRun: totalDispatchedThisRun,
            perWaveReport,
        });
    } catch (err: any) {
        console.error("[Cron AI Sales Program Error]", err);
        return NextResponse.json(
            { ok: false, message: err?.message || "Erreur Cron Cloud Email Program" },
            { status: 500 }
        );
    }
}
