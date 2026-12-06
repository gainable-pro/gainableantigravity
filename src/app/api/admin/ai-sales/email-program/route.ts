import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { ensureAiSalesSeeded, resolveStrictBrandIdentity } from "@/lib/ai-sales/market-playbooks";
import {
    getVerifiedOutreachDomains,
    computeWarmupPerDomainCap,
    isCloudAutopilotEnabled,
} from "@/lib/ai-sales/outreach-sender";
import { buildProMarketingEmailHtml } from "@/lib/ai-sales/pro-html-email-template";
import { buildAll220ProgramMetadata, GeneratedProgramTemplateItem } from "@/lib/ai-sales/full-22-weeks-program";
import { DIAG100_CAMPAIGNS, buildDiag100EmailHtml } from "@/lib/ai-sales/diag100-html-campaign";

export const dynamic = "force-dynamic";

function renderBothHtmlVariants(tpl: GeneratedProgramTemplateItem) {
    const id = resolveStrictBrandIdentity(tpl.countryCode, tpl.lang);
    const shortLanding = id.shortVideoSiteUrl;
    const fullLanding = id.fullVideoSiteUrl;
    const trackedShort = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${tpl.id}_short`)}&dest=${encodeURIComponent(shortLanding)}`;
    const trackedFull = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${tpl.id}_1min`)}&dest=${encodeURIComponent(fullLanding)}`;
    const unsubscribeUrl = "https://www.gainable.fr/api/desinscription?email={EMAIL}";

    const shortHtml = buildProMarketingEmailHtml({
        countryCode: tpl.countryCode,
        lang: tpl.lang,
        bodyText: tpl.body,
        useShort30s: true,
        videoTrackingUrl: trackedShort,
        unsubscribeUrl,
        heroBadgeOverride: tpl.heroBadge,
        heroTitleLine1Override: tpl.heroLine1,
        heroTitleLine2Override: tpl.heroLine2,
    }).html;

    const fullHtml = buildProMarketingEmailHtml({
        countryCode: tpl.countryCode,
        lang: tpl.lang,
        bodyText: tpl.body,
        useShort30s: false,
        videoTrackingUrl: trackedFull,
        unsubscribeUrl,
        heroBadgeOverride: tpl.heroBadge,
        heroTitleLine1Override: tpl.heroLine1,
        heroTitleLine2Override: tpl.heroLine2,
    }).html;

    return {
        htmlShort30s: shortHtml,
        htmlFull1m: fullHtml,
        landingShortUrl: shortLanding,
        landingFullUrl: fullLanding,
        trackedShortUrl: trackedShort,
        trackedFullUrl: trackedFull,
    };
}

export async function GET(req: NextRequest) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const all220 = buildAll220ProgramMetadata();

        // Fast path: render 30s + 1min HTML on-demand for a single selected template (< 10ms)
        const onlyHtmlId = req.nextUrl.searchParams.get("onlyHtmlId");
        if (onlyHtmlId) {
            const diagTarget = DIAG100_CAMPAIGNS.find((d) => d.id === onlyHtmlId);
            if (diagTarget) {
                const signupDest = "https://www.gainable.fr/inscription?type=diagnostiqueur&promo=DIAG100";
                const rubriqueDest = "https://www.gainable.fr/diagnostic-immobilier";
                const trackedSignup = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${diagTarget.id}_short`)}&dest=${encodeURIComponent(signupDest)}`;
                const trackedRubrique = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${diagTarget.id}_1min`)}&dest=${encodeURIComponent(rubriqueDest)}`;
                const diagHtml = buildDiag100EmailHtml({
                    campaign: diagTarget,
                    companyName: "Cabinet Diagnostic & DPE Conseil",
                    city: "Lyon",
                    trackedSignupUrl: trackedSignup,
                    trackedRubriqueUrl: trackedRubrique,
                    unsubscribeUrl: "https://www.gainable.fr/api/desinscription?email={EMAIL}",
                });
                return NextResponse.json({
                    id: diagTarget.id,
                    htmlShort30s: diagHtml,
                    htmlFull1m: diagHtml,
                    landingShortUrl: signupDest,
                    landingFullUrl: rubriqueDest,
                });
            }

            const target = all220.find((t) => t.id === onlyHtmlId);
            if (!target) {
                return NextResponse.json({ message: "Modèle introuvable" }, { status: 404 });
            }
            return NextResponse.json({
                id: target.id,
                ...renderBothHtmlVariants(target),
            });
        }

        await ensureAiSalesSeeded();

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const [
            draftsList,
            clickLogRuns,
            clickRunsCountAll,
            clickRunsTodayCount,
            hotCompanies,
            companyClickSumAgg,
            programSentGroups,
            programSentToday,
            autopilotEnabled,
            verifiedDomains,
            diag100UsedCount,
        ] = await Promise.all([
            prisma.aiSalesOutreachDraft.findMany({
                where: { channel: "EMAIL" },
                orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }],
                take: 120,
                include: {
                    prospect: {
                        include: {
                            company: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true,
                                    city: true,
                                    countryCode: true,
                                    videoClickCount: true,
                                    videoClickedAt: true,
                                },
                            },
                            campaign: { select: { name: true } },
                        },
                    },
                },
            }),
            prisma.aiSalesAgentRun.findMany({
                where: { toolsUsed: { has: "video_click_tracker" } },
                orderBy: { createdAt: "desc" },
                take: 80,
            }),
            prisma.aiSalesAgentRun.count({
                where: { toolsUsed: { has: "video_click_tracker" } },
            }),
            prisma.aiSalesAgentRun.count({
                where: {
                    toolsUsed: { has: "video_click_tracker" },
                    createdAt: { gte: startOfToday },
                },
            }),
            prisma.aiSalesCompany.findMany({
                where: { videoClickCount: { gt: 0 } },
                orderBy: [{ videoClickedAt: "desc" }, { videoClickCount: "desc" }],
                take: 60,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    city: true,
                    countryCode: true,
                    videoClickCount: true,
                    videoClickedAt: true,
                },
            }),
            prisma.aiSalesCompany.aggregate({
                _sum: { videoClickCount: true },
            }),
            prisma.aiSalesAgentRun.groupBy({
                by: ["brandSlug"],
                where: { toolsUsed: { has: "cloud_email_program" } },
                _count: { _all: true },
            }),
            prisma.aiSalesAgentRun.count({
                where: {
                    toolsUsed: { has: "cloud_email_program" },
                    createdAt: { gte: startOfToday },
                },
            }),
            isCloudAutopilotEnabled(),
            getVerifiedOutreachDomains(),
            prisma.subscription.count({
                where: { planId: "PROMO_DIAG100_PREMIUM" },
            }),
        ]);

        const sentByTemplate: Record<string, number> = {};
        let totalProgramSent = 0;
        for (const g of programSentGroups) {
            if (g.brandSlug) {
                sentByTemplate[g.brandSlug] = g._count._all;
                totalProgramSent += g._count._all;
            }
        }

        const clicksBySrc: Record<string, number> = {};
        for (const r of clickLogRuns) {
            const k = r.brandSlug || "autre";
            clicksBySrc[k] = (clicksBySrc[k] || 0) + 1;
        }

        const initialActiveId = req.nextUrl.searchParams.get("activeId") || "diag_1_lundi";

        const diagTemplates = DIAG100_CAMPAIGNS.map((d) => {
            const signupDest = "https://www.gainable.fr/inscription?type=diagnostiqueur&promo=DIAG100";
            const rubriqueDest = "https://www.gainable.fr/diagnostic-immobilier";
            const trackedSignup = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${d.id}_short`)}&dest=${encodeURIComponent(signupDest)}`;
            const trackedRubrique = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${d.id}_1min`)}&dest=${encodeURIComponent(rubriqueDest)}`;
            const isPre = d.id === initialActiveId;
            const diagHtml = isPre
                ? buildDiag100EmailHtml({
                      campaign: d,
                      companyName: "Cabinet Diagnostic & DPE Conseil",
                      city: "Lyon",
                      trackedSignupUrl: trackedSignup,
                      trackedRubriqueUrl: trackedRubrique,
                      unsubscribeUrl: "https://www.gainable.fr/api/desinscription?email={EMAIL}",
                  })
                : null;
            const dClicks =
                (clicksBySrc[`${d.id}_short`] || 0) + (clicksBySrc[`${d.id}_1min`] || 0);

            return {
                id: d.id,
                stepNum: d.stepNum,
                countryCode: d.countryCode,
                countryLabelFr: d.countryLabelFr,
                flag: d.flag,
                lang: d.lang,
                languageLabel: d.languageLabel,
                brandName: d.brandName,
                waveKey: d.waveKey,
                isoDate: d.isoDate,
                scheduledDate: d.scheduledDate,
                phaseBadge: d.phaseBadge,
                recipientPoolCount: d.recipientPoolCount,
                defaultVideo: d.defaultVideo,
                subject: d.subject
                    .replace(/\{\{Nom_Societe\}\}/g, "Cabinet Diagnostic & DPE Conseil")
                    .replace(/\{\{Ville\}\}/g, "Lyon"),
                frenchMirror: null,
                landingShortUrl: signupDest,
                landingFullUrl: rubriqueDest,
                htmlShort30s: diagHtml,
                htmlFull1m: diagHtml,
                clicksCount: dClicks,
                sentCount: sentByTemplate[d.id] || 0,
            };
        });

        const hvacTemplates = all220.map((tpl) => {
            const strictId = resolveStrictBrandIdentity(tpl.countryCode, tpl.lang);
            const templateClicks =
                (clicksBySrc[`${tpl.id}_short`] || 0) + (clicksBySrc[`${tpl.id}_1min`] || 0);

            const preRendered = tpl.id === initialActiveId ? renderBothHtmlVariants(tpl) : null;

            return {
                id: tpl.id,
                stepNum: tpl.stepNum,
                countryCode: tpl.countryCode,
                countryLabelFr: tpl.countryLabelFr,
                flag: tpl.flag,
                lang: tpl.lang,
                languageLabel: tpl.languageLabel,
                brandName: tpl.brandName,
                waveKey: tpl.waveKey,
                isoDate: tpl.isoDate,
                scheduledDate: tpl.scheduledDate,
                phaseBadge: tpl.phaseBadge,
                recipientPoolCount: tpl.recipientPoolCount,
                defaultVideo: tpl.defaultVideo,
                subject: tpl.subject,
                frenchMirror: tpl.frenchMirror,
                landingShortUrl: strictId.shortVideoSiteUrl,
                landingFullUrl: strictId.fullVideoSiteUrl,
                htmlShort30s: preRendered?.htmlShort30s || null,
                htmlFull1m: preRendered?.htmlFull1m || null,
                clicksCount: templateClicks,
                sentCount: sentByTemplate[tpl.id] || 0,
            };
        });

        const templates = [...diagTemplates, ...hvacTemplates];

        const totalCompanyClicks = companyClickSumAgg._sum.videoClickCount || 0;
        const totalClicksCombined = Math.max(clickRunsCountAll, totalCompanyClicks);
        const sentOnly = draftsList.filter((d) => d.humanStatus === "SENT");
        const totalSentCombined = sentOnly.length + totalProgramSent;
        const todayIso = new Date().toISOString().slice(0, 10);
        const warmupInfo = computeWarmupPerDomainCap(todayIso);

        return NextResponse.json({
            diag100Promo: {
                code: "DIAG100",
                maxUses: 100,
                usedCount: diag100UsedCount,
                remaining: Math.max(0, 100 - diag100UsedCount),
                signupUrl: "https://www.gainable.fr/inscription?type=diagnostiqueur&promo=DIAG100",
            },
            cloudAutopilot: {
                enabled: autopilotEnabled,
                verifiedDomains,
                warmupPhase: warmupInfo.phaseLabel,
                perDomainDailyCap: warmupInfo.perDomainDaily,
                dailyTotalCap: verifiedDomains.length * warmupInfo.perDomainDaily,
                sentToday: programSentToday,
                totalSentByCloud: totalProgramSent,
            },
            templates,
            analytics: {
                totalClicks: totalClicksCombined,
                clicksToday: clickRunsTodayCount,
                hotCompaniesCount: hotCompanies.length,
                sentEmailsCount: totalSentCombined,
                draftsPreparedCount: draftsList.length,
                ctrPercent:
                    totalSentCombined > 0
                        ? Number(((hotCompanies.length / totalSentCombined) * 100).toFixed(1))
                        : 0,
            },
            hotCompanies,
            recentClicks: clickLogRuns.map((r) => ({
                id: r.id,
                createdAt: r.createdAt,
                source: r.brandSlug || "email",
                who: r.companyName || "Visiteur email",
                targetUrl: r.sourcesConsulted?.[0] || "",
            })),
            sentAndPreparedEmails: draftsList.map((d) => ({
                id: d.id,
                status: d.humanStatus,
                sentAt: d.sentAt,
                createdAt: d.createdAt,
                countryCode: d.countryCode,
                language: d.targetLanguage,
                subject: d.subjectOriginal,
                companyName: d.prospect?.company?.name || "Entreprise",
                email: d.prospect?.company?.email || "",
                city: d.prospect?.company?.city || "",
                campaignName: d.prospect?.campaign?.name || "",
                clicks: d.prospect?.company?.videoClickCount || 0,
                lastClickedAt: d.prospect?.company?.videoClickedAt || null,
                html: d.htmlOriginal,
            })),
        });
    } catch (e: any) {
        console.error("[AI Sales Email Program API]", e);
        return NextResponse.json(
            { message: e?.message || "Erreur chargement programme emails HTML" },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        await ensureAiSalesSeeded();
        const body = await req.json().catch(() => ({}));
        if (typeof body.enabled === "boolean") {
            const existing = await prisma.aiSalesBrand.findUnique({
                where: { slug: "gainable-fr" },
                select: { toneRules: true },
            });
            const prevRules = (existing?.toneRules as Record<string, any>) || {};
            await prisma.aiSalesBrand.update({
                where: { slug: "gainable-fr" },
                data: {
                    toneRules: {
                        ...prevRules,
                        cloudProgramAutopilot: body.enabled,
                    },
                },
            });
            return NextResponse.json({ ok: true, enabled: body.enabled });
        }
        return NextResponse.json({ message: "Paramètre enabled manquant" }, { status: 400 });
    } catch (e: any) {
        return NextResponse.json(
            { message: e?.message || "Erreur mise à jour Pilote Cloud" },
            { status: 500 }
        );
    }
}
