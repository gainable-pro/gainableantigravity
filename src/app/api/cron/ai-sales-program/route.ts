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
import {
    DIAG100_CAMPAIGNS,
    buildDiag100EmailHtml,
    isBlockedLitigationEntity,
} from "@/lib/ai-sales/diag100-html-campaign";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DIAG_REGEX = /diagnost|dpe|amiante|inspection immobili|audit.{0,10}[eé]nerg|expertise immobili/i;

function getParisIsoDate(now = new Date()): string {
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
        const forceLimit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit") || "0"), 0), 350);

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
        let runBudget = Math.min(perRunSlotCap, remainingToday);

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

        // Load suppression list, already-registered Expert emails, and agent reference
        const [suppressedRows, existingUsers, senderAgent] = await Promise.all([
            prisma.aiSalesSuppressionEntry.findMany({
                select: { email: true, domain: true },
            }),
            prisma.user.findMany({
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

        const suppressedEmailSet = new Set(
            suppressedRows.map((s) => (s.email || "").trim().toLowerCase()).filter(Boolean)
        );
        const suppressedDomainSet = new Set(
            suppressedRows.map((s) => (s.domain || "").trim().toLowerCase()).filter(Boolean)
        );
        const registeredUserEmails = new Set(
            existingUsers.map((u) => (u.email || "").trim().toLowerCase()).filter(Boolean)
        );

        let totalDispatchedThisRun = 0;
        const perWaveReport: Array<{ templateId: string; country: string; sent: number }> = [];

        // =====================================================================
        // PART A: DIAGNOSTIQUEURS IMMOBILIERS CAMPAIGN (DIAG100 — Lun 07/12 & Ven 11/12)
        // =====================================================================
        const activeDiagWaves = forceTemplateId
            ? DIAG100_CAMPAIGNS.filter((d) => d.id === forceTemplateId)
            : DIAG100_CAMPAIGNS.filter((d) => {
                  const diff = daysBetweenIso(d.isoDate, todayParis);
                  return diff >= 0 && diff <= 1;
              });

        for (const diagWave of activeDiagWaves) {
            if (totalDispatchedThisRun >= runBudget) break;
            const waveAllowance = runBudget - totalDispatchedThisRun;

            // Check if all 100 DIAG100 spots have been redeemed before sending
            const diag100UsedCount = await prisma.subscription.count({
                where: { planId: "PROMO_DIAG100_PREMIUM" },
            });
            if (diag100UsedCount >= 100) {
                perWaveReport.push({ templateId: diagWave.id, country: "DIAG_FR_100_FULL", sent: 0 });
                continue;
            }

            const alreadySentRuns = await prisma.aiSalesAgentRun.findMany({
                where: { toolsUsed: { has: diagWave.id } },
                select: { companyName: true },
            });
            const alreadySentEmails = new Set(
                alreadySentRuns.map((r) => (r.companyName || "").trim().toLowerCase()).filter(Boolean)
            );

            const allFrRows = await prisma.aiSalesCompany.findMany({
                where: {
                    countryCode: "FR",
                    doNotContact: false,
                    email: { not: null },
                    emailVerified: true,
                },
                orderBy: [{ googleReviewsCount: "desc" }, { id: "asc" }],
                select: {
                    id: true,
                    name: true,
                    sector: true,
                    email: true,
                    city: true,
                    websiteUrl: true,
                    canonicalDomain: true,
                },
            });

            // Filter strictly Diagnostiqueurs + deduplicate unique emails + HARD BLOCK EKIHOM!
            const seenBatchEmails = new Set<string>();
            const eligibleDiag = [];

            for (const c of allFrRows) {
                if (eligibleDiag.length >= waveAllowance) break;
                const isDiag = DIAG_REGEX.test(c.sector || "") || DIAG_REGEX.test(c.name || "");
                if (!isDiag) continue;

                // STRICT LITIGATION SHIELD: NEVER CONTACT EKIHOM
                if (isBlockedLitigationEntity(c)) continue;

                const em = (c.email || "").trim().toLowerCase();
                if (!em || !em.includes("@")) continue;
                const emailDom = em.split("@")[1] || "";

                if (
                    suppressedEmailSet.has(em) ||
                    suppressedDomainSet.has(emailDom) ||
                    registeredUserEmails.has(em) ||
                    alreadySentEmails.has(em) ||
                    seenBatchEmails.has(em)
                ) {
                    continue;
                }

                seenBatchEmails.add(em);
                eligibleDiag.push(c);
            }

            let sentForDiag = 0;
            const CHUNK_SIZE = 50;
            const signupDest = "https://www.gainable.fr/inscription?type=diagnostiqueur&promo=DIAG100";
            const rubriqueDest = "https://www.gainable.fr/diagnostic-immobilier";

            for (let i = 0; i < eligibleDiag.length; i += CHUNK_SIZE) {
                const slice = eligibleDiag.slice(i, i + CHUNK_SIZE);
                const batchPayload = [];

                for (let j = 0; j < slice.length; j++) {
                    const comp = slice[j];
                    const cleanEmail = (comp.email || "").trim();
                    const realCompany = comp.name || "Votre Entreprise Diagnostic";
                    const realCity = comp.city || "votre secteur";

                    const personalizedSubject = diagWave.subject
                        .replace(/\{\{Nom_Societe\}\}/g, realCompany)
                        .replace(/\{\{Ville\}\}/g, realCity);

                    const trackedSignupUrl = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${diagWave.id}_short`)}&email=${encodeURIComponent(cleanEmail)}&dest=${encodeURIComponent(signupDest)}`;
                    const trackedRubriqueUrl = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${diagWave.id}_1min`)}&email=${encodeURIComponent(cleanEmail)}&dest=${encodeURIComponent(rubriqueDest)}`;
                    const unsubscribeUrl = `https://www.gainable.fr/api/desinscription?email=${encodeURIComponent(cleanEmail)}`;

                    const html = buildDiag100EmailHtml({
                        campaign: diagWave,
                        companyName: realCompany,
                        city: realCity,
                        trackedSignupUrl,
                        trackedRubriqueUrl,
                        unsubscribeUrl,
                    });

                    const plainText = `${diagWave.introParagraphs
                        .join("\n\n")
                        .replace(/\{\{Nom_Societe\}\}/g, realCompany)
                        .replace(/\{\{Ville\}\}/g, realCity)}\n\nCode promo (100 premiers, sans CB) : DIAG100\nActiver votre Abonnement Premium Offert : ${trackedSignupUrl}\n\nSe désinscrire en 1 clic : ${unsubscribeUrl}`;

                    const sender = await pickRotatingOutreachSender({
                        brandSlug: "gainable-fr",
                        brandFromName: "Gainable.fr — Pôle Diagnostic Immobilier",
                        fallbackFromEmail: `contact@${verifiedDomains[0]}`,
                        defaultReplyTo: "contact@gainable.fr",
                        countryCode: "FR",
                        rotationIndex: sentTodayCount + totalDispatchedThisRun + j,
                    });

                    batchPayload.push({
                        from: sender.fromHeader,
                        reply_to: sender.replyTo,
                        to: [cleanEmail],
                        subject: personalizedSubject,
                        html,
                        text: plainText,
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
                    await prisma.aiSalesAgentRun.createMany({
                        data: slice.map((comp) => ({
                            agentId: senderAgent.id,
                            companyName: (comp.email || "").trim().toLowerCase(),
                            brandSlug: diagWave.id,
                            missionSummary: `Envoi Cloud DIAG100 (${diagWave.id}) -> ${comp.name}`,
                            status: "SUCCEEDED",
                            toolsUsed: ["cloud_email_program", diagWave.id],
                            sourcesConsulted: [comp.name || "", comp.city || ""],
                            executedOn: "CLOUD",
                        })),
                    });

                    sentForDiag += slice.length;
                    totalDispatchedThisRun += slice.length;
                } else {
                    const errTxt = await batchRes.text().catch(() => "");
                    console.error(`[Cloud DIAG100] Resend batch error (${diagWave.id}):`, errTxt);
                    break;
                }
            }

            perWaveReport.push({
                templateId: diagWave.id,
                country: "DIAG_FR",
                sent: sentForDiag,
            });
        }

        // =====================================================================
        // PART B: 220-EMAIL HVAC INSTALLERS PROGRAM (10 COUNTRIES, STARTING DEC 15)
        // =====================================================================
        const all220 = buildAll220ProgramMetadata();
        const activeHvacWaves = forceTemplateId
            ? all220.filter((t) => t.id === forceTemplateId)
            : all220.filter((t) => {
                  const diff = daysBetweenIso(t.isoDate, todayParis);
                  return diff >= 0 && diff <= 1;
              });

        const remainingForHvac = Math.max(0, runBudget - totalDispatchedThisRun);
        if (activeHvacWaves.length > 0 && remainingForHvac > 0) {
            const perWaveQuota = Math.max(1, Math.ceil(remainingForHvac / activeHvacWaves.length));

            for (const tpl of activeHvacWaves) {
                if (totalDispatchedThisRun >= runBudget) break;
                const waveAllowance = Math.min(perWaveQuota, runBudget - totalDispatchedThisRun);

                const marketSpec = TEN_MARKETS.find((m) => m.countryCode === tpl.countryCode);
                const strictId = resolveStrictBrandIdentity(tpl.countryCode, tpl.lang);

                const alreadySentRuns = await prisma.aiSalesAgentRun.findMany({
                    where: { toolsUsed: { has: tpl.id } },
                    select: { companyName: true },
                });
                const alreadySentEmails = new Set(
                    alreadySentRuns.map((r) => (r.companyName || "").trim().toLowerCase()).filter(Boolean)
                );

                const countryWhere =
                    tpl.countryCode === "CA" ? { in: ["CA", "CA_QC"] } : tpl.countryCode;

                const candidates = await prisma.aiSalesCompany.findMany({
                    where: {
                        countryCode: countryWhere as any,
                        doNotContact: false,
                        email: { not: null },
                        emailVerified: true,
                        NOT: [
                            { sector: { contains: "bureau", mode: "insensitive" } },
                            { sector: { contains: "diagnost", mode: "insensitive" } },
                            { sector: { contains: "dpe", mode: "insensitive" } },
                            { sector: { contains: "immobili", mode: "insensitive" } },
                            { sector: { contains: "engineering", mode: "insensitive" } },
                        ],
                    },
                    orderBy: [{ googleReviewsCount: "desc" }, { id: "asc" }],
                    take: waveAllowance + alreadySentEmails.size + 60,
                    select: {
                        id: true,
                        name: true,
                        sector: true,
                        email: true,
                        city: true,
                        websiteUrl: true,
                        canonicalDomain: true,
                        countryCode: true,
                    },
                });

                const seenHvacBatch = new Set<string>();
                const eligible = [];
                for (const c of candidates) {
                    if (eligible.length >= waveAllowance) break;
                    if (DIAG_REGEX.test(c.name || "") || DIAG_REGEX.test(c.sector || "")) continue;
                    if (isBlockedLitigationEntity(c)) continue;

                    const em = (c.email || "").trim().toLowerCase();
                    if (!em || !em.includes("@")) continue;
                    const emailDom = em.split("@")[1] || "";

                    if (
                        suppressedEmailSet.has(em) ||
                        suppressedDomainSet.has(emailDom) ||
                        registeredUserEmails.has(em) ||
                        alreadySentEmails.has(em) ||
                        seenHvacBatch.has(em)
                    ) {
                        continue;
                    }
                    seenHvacBatch.add(em);
                    eligible.push(c);
                }

                if (eligible.length === 0) {
                    perWaveReport.push({ templateId: tpl.id, country: tpl.countryCode, sent: 0 });
                    continue;
                }

                const useShort30s = tpl.defaultVideo === "short";
                const landingUrl = useShort30s ? strictId.shortVideoSiteUrl : strictId.fullVideoSiteUrl;
                const videoCtaLabel = useShort30s ? strictId.shortCtaLabel : strictId.fullCtaLabel;
                const srcTag = `${tpl.id}_${useShort30s ? "short" : "1min"}`;
                const isFrancophoneBrand = ["FR", "CH", "BE"].includes(tpl.countryCode);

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
        }

        if (activeDiagWaves.length === 0 && activeHvacWaves.length === 0) {
            return NextResponse.json({
                ok: true,
                skipped: true,
                reason: "NO_WAVE_SCHEDULED_TODAY",
                todayParis,
                dailyTotalCap,
                verifiedDomains,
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
