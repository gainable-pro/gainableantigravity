import fs from "fs";
import path from "path";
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
import { ensureEmailTrackingTables, detectDeviceLabel } from "@/lib/email-tracking-db";

export const dynamic = "force-dynamic";

interface MCampaignSpec {
    id: string;
    fileRelPath: string;
    flag: string;
    countryCode: "MCAMPAIGN_FR";
    countryLabelFr: string;
    scheduledDate: string;
    phaseBadge: string;
    recipientPoolCount: number;
    subject: string;
}

const MCAMPAIGN_10_SENDS: MCampaignSpec[] = [
    {
        id: "bet_1_lundi_09h",
        fileRelPath: "emails_marketing/campagne_bet_5_envois/01_lundi_09h_ouverture_officielle.html",
        flag: "📐",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign BET",
        scheduledDate: "Lundi 07 Décembre 2026 • 09h00",
        phaseBadge: "mCampaign BET #1/5 • Ouverture 100 Premiers Bureaux d'Études",
        recipientPoolCount: 224,
        subject: "Gainable BET 1 — Ouverture officielle : adhésion offerte aux 100 premiers Bureaux d'Études CVC",
    },
    {
        id: "cvc_1_video_pourquoi",
        fileRelPath: "emails_marketing/campagne_cvc_fr_ch_be_5_envois/01_cvc_video_pourquoi_gainable.html",
        flag: "📨",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign CVC",
        scheduledDate: "Lundi 07 Décembre 2026 • 09h30",
        phaseBadge: "mCampaign CVC #1/5 • Vidéo Pourquoi Gainable.fr (FR/CH/BE)",
        recipientPoolCount: 7139,
        subject: "Gainable CVC 1 — [Vidéo 1 min] Pourquoi Gainable.fr change les règles pour les pros CVC",
    },
    {
        id: "bet_2_lundi_17h",
        fileRelPath: "emails_marketing/campagne_bet_5_envois/02_lundi_17h_puissance_120_articles_seo.html",
        flag: "📐",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign BET",
        scheduledDate: "Lundi 07 Décembre 2026 • 17h00",
        phaseBadge: "mCampaign BET #2/5 • Puissance 120 Articles SEO Ingénierie CVC",
        recipientPoolCount: 224,
        subject: "Gainable BET 2 — Jusqu'à 120 articles SEO Ingénierie CVC rattachés à votre bureau d'études",
    },
    {
        id: "cvc_2_devis_gainable_vrv",
        fileRelPath: "emails_marketing/campagne_cvc_fr_ch_be_5_envois/02_cvc_devis_gainable_vrv_monosplit.html",
        flag: "📨",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign CVC",
        scheduledDate: "Lundi 07 Décembre 2026 • 17h30",
        phaseBadge: "mCampaign CVC #2/5 • Devis Gainable, VRV & Monosplit en direct",
        recipientPoolCount: 7139,
        subject: "Gainable CVC 2 — Devis Gainable, VRV & Monosplit en exclusivité directe (0 % commission)",
    },
    {
        id: "bet_3_mardi_10h",
        fileRelPath: "emails_marketing/campagne_bet_5_envois/03_mardi_10h_partenariat_notoriete_nationale.html",
        flag: "📐",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign BET",
        scheduledDate: "Mardi 08 Décembre 2026 • 10h00",
        phaseBadge: "mCampaign BET #3/5 • Partenariat & Notoriété Nationale B2B",
        recipientPoolCount: 224,
        subject: "Gainable BET 3 — Nouez des partenariats B2B directs avec architectes & installateurs CVC",
    },
    {
        id: "cvc_3_expert_verifie",
        fileRelPath: "emails_marketing/campagne_cvc_fr_ch_be_5_envois/03_cvc_label_expert_verifie.html",
        flag: "📨",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign CVC",
        scheduledDate: "Mardi 08 Décembre 2026 • 10h30",
        phaseBadge: "mCampaign CVC #3/5 • Label Expert Vérifié & Protection des marges",
        recipientPoolCount: 7139,
        subject: "Gainable CVC 3 — Label Expert Vérifié : valorisez votre savoir-faire CVC face au low-cost",
    },
    {
        id: "bet_4_jeudi_10h",
        fileRelPath: "emails_marketing/campagne_bet_5_envois/04_jeudi_10h_rayonnement_national_international.html",
        flag: "📐",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign BET",
        scheduledDate: "Jeudi 10 Décembre 2026 • 10h00",
        phaseBadge: "mCampaign BET #4/5 • Visibilité Nationale & Internationale",
        recipientPoolCount: 224,
        subject: "Gainable BET 4 — Rayonnement national (FR/CH/BE) & international sur DuctedExpert.com",
    },
    {
        id: "cvc_4_seo_120_articles",
        fileRelPath: "emails_marketing/campagne_cvc_fr_ch_be_5_envois/04_cvc_visibilite_seo_120_articles_fr_ch_be.html",
        flag: "📨",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign CVC",
        scheduledDate: "Jeudi 10 Décembre 2026 • 10h30",
        phaseBadge: "mCampaign CVC #4/5 • 120 Articles SEO locaux & Visibilité IA",
        recipientPoolCount: 7139,
        subject: "Gainable CVC 4 — Jusqu'à 120 articles SEO locaux pour dominer Google & les IA sur votre ville",
    },
    {
        id: "bet_5_vendredi_08h",
        fileRelPath: "emails_marketing/campagne_bet_5_envois/05_vendredi_08h_dernieres_places_100_premiers.html",
        flag: "📐",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign BET",
        scheduledDate: "Vendredi 11 Décembre 2026 • 08h00",
        phaseBadge: "mCampaign BET #5/5 • Dernières Places Offre 100 Premiers BET",
        recipientPoolCount: 224,
        subject: "Gainable BET 5 — Dernières places : votre adhésion Bureau d'Études 100 % offerte (Sans CB)",
    },
    {
        id: "cvc_5_cloture_demo",
        fileRelPath: "emails_marketing/campagne_cvc_fr_ch_be_5_envois/05_cvc_transformation_prise_rdv_demo.html",
        flag: "📨",
        countryCode: "MCAMPAIGN_FR",
        countryLabelFr: "mCampaign CVC",
        scheduledDate: "Vendredi 11 Décembre 2026 • 08h30",
        phaseBadge: "mCampaign CVC #5/5 • RDV Démo 15 min & Disponibilité Secteur",
        recipientPoolCount: 7139,
        subject: "Gainable CVC 5 — Réservez votre créneau démo de 15 min pour vérifier votre secteur",
    },
];

function readMCampaignHtmlSafe(relPath: string): string {
    try {
        const abs = path.join(process.cwd(), relPath);
        if (fs.existsSync(abs)) {
            return fs.readFileSync(abs, "utf8");
        }
    } catch {}
    return "<div style='padding:30px;font-family:sans-serif;'>Aperçu HTML mCampaign indisponible.</div>";
}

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

        // Fast path: render HTML on-demand for any single template (< 10ms)
        const onlyHtmlId = req.nextUrl.searchParams.get("onlyHtmlId");
        if (onlyHtmlId) {
            const mcTarget = MCAMPAIGN_10_SENDS.find((m) => m.id === onlyHtmlId);
            if (mcTarget) {
                const rawHtml = readMCampaignHtmlSafe(mcTarget.fileRelPath);
                return NextResponse.json({
                    id: mcTarget.id,
                    htmlShort30s: rawHtml,
                    htmlFull1m: rawHtml,
                    landingShortUrl: "https://www.gainable.fr/pourquoi-gainable",
                    landingFullUrl: "https://www.gainable.fr/inscription",
                });
            }

            const diagTarget = DIAG100_CAMPAIGNS.find((d) => d.id === onlyHtmlId);
            if (diagTarget) {
                const signupDest = "https://www.gainable.fr/inscription?type=diagnostiqueur&promo=DIAG100";
                const rubriqueDest = "https://www.gainable.fr/diagnostic-immobilier";
                const trackedSignup = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${diagTarget.id}_short`)}&dest=${encodeURIComponent(signupDest)}`;
                const trackedRubrique = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${diagTarget.id}_1min`)}&dest=${encodeURIComponent(rubriqueDest)}`;
                const diagHtml = buildDiag100EmailHtml({
                    campaign: diagTarget,
                    companyName: "Diagnostic Immo & DPE Pro",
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

        await Promise.all([ensureAiSalesSeeded(), ensureEmailTrackingTables()]);

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const [
            draftsList,
            clickLogRuns,
            hotCompanies,
            companyClickSumAgg,
            programSentGroups,
            programSentToday,
            autopilotEnabled,
            verifiedDomains,
            diag100Subs,
            recentExpertsSignups,
            suppressionCounts,
            sqlCampaignStats,
            sqlButtonStats,
            sqlRecentClicks,
            sqlDeliveryStats,
            sqlDomainStats,
        ] = await Promise.all([
            prisma.aiSalesOutreachDraft.findMany({
                where: { channel: "EMAIL" },
                orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }],
                take: 100,
                include: {
                    prospect: {
                        include: {
                            company: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true,
                                    phone: true,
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
            prisma.aiSalesCompany.findMany({
                where: { videoClickCount: { gt: 0 } },
                orderBy: [{ videoClickedAt: "desc" }, { videoClickCount: "desc" }],
                take: 150,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    city: true,
                    countryCode: true,
                    sector: true,
                    websiteUrl: true,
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
            prisma.subscription.findMany({
                where: { planId: "PROMO_DIAG100_PREMIUM" },
                orderBy: { createdAt: "desc" },
                include: {
                    expert: {
                        select: {
                            nom_entreprise: true,
                            ville: true,
                            code_postal: true,
                            telephone: true,
                            user: { select: { email: true } },
                        },
                    },
                },
            }),
            prisma.expert.findMany({
                orderBy: { created_at: "desc" },
                take: 25,
                select: {
                    id: true,
                    nom_entreprise: true,
                    ville: true,
                    pays: true,
                    expert_type: true,
                    status: true,
                    created_at: true,
                    user: { select: { email: true } },
                },
            }),
            prisma.aiSalesSuppressionEntry.groupBy({
                by: ["reason"],
                _count: { _all: true },
            }),
            prisma.$queryRawUnsafe(`
                SELECT
                    "campaign",
                    COUNT(*) FILTER (WHERE "isBot" = FALSE)::int AS "humanClicks",
                    COUNT(DISTINCT "ipHash") FILTER (WHERE "isBot" = FALSE)::int AS "uniqueVisitors",
                    COUNT(*) FILTER (WHERE "isBot" = FALSE AND "targetKey" = 'inscription')::int AS "inscriptionClicks",
                    COUNT(*) FILTER (WHERE "isBot" = FALSE AND "targetKey" = 'demo')::int AS "demoClicks",
                    COUNT(*) FILTER (WHERE "isBot" = FALSE AND "targetKey" = 'pourquoi')::int AS "videoClicks",
                    COUNT(*) FILTER (WHERE "isBot" = TRUE)::int AS "botClicks"
                FROM "EmailCampaignClick"
                GROUP BY "campaign"
            `) as Promise<any[]>,
            prisma.$queryRawUnsafe(`
                SELECT
                    "campaign",
                    "button",
                    "targetKey",
                    COUNT(*) FILTER (WHERE "isBot" = FALSE)::int AS "humanClicks",
                    COUNT(DISTINCT "ipHash") FILTER (WHERE "isBot" = FALSE)::int AS "uniqueVisitors"
                FROM "EmailCampaignClick"
                WHERE "isBot" = FALSE
                GROUP BY "campaign", "button", "targetKey"
                ORDER BY "humanClicks" DESC
                LIMIT 40
            `) as Promise<any[]>,
            prisma.$queryRawUnsafe(`
                SELECT
                    "id",
                    "campaign",
                    "button",
                    "targetKey",
                    "destinationUrl",
                    "recipientEmail",
                    "ipHash",
                    "userAgent",
                    "isBot",
                    "createdAt"
                FROM "EmailCampaignClick"
                ORDER BY "createdAt" DESC
                LIMIT 150
            `) as Promise<any[]>,
            prisma.$queryRawUnsafe(`
                SELECT
                    "eventType",
                    COUNT(*)::int AS "total"
                FROM "EmailDeliveryEvent"
                GROUP BY "eventType"
            `) as Promise<any[]>,
            prisma.$queryRawUnsafe(`
                SELECT
                    COALESCE("senderDomain", 'inconnu') AS "domain",
                    COUNT(*) FILTER (WHERE "eventType" = 'email.delivered')::int AS "delivered",
                    COUNT(*) FILTER (WHERE "eventType" = 'email.bounced')::int AS "bounced",
                    COUNT(*) FILTER (WHERE "eventType" = 'email.complained')::int AS "complained"
                FROM "EmailDeliveryEvent"
                GROUP BY COALESCE("senderDomain", 'inconnu')
                ORDER BY "delivered" DESC
            `) as Promise<any[]>,
        ]);

        // Map SQL clicks per campaign
        const sqlByCampaign: Record<
            string,
            {
                humanClicks: number;
                uniqueVisitors: number;
                inscriptionClicks: number;
                demoClicks: number;
                videoClicks: number;
                botClicks: number;
            }
        > = {};
        let totalSqlHumanClicks = 0;
        let totalSqlUniqueVisitors = 0;
        let totalSqlInscriptionClicks = 0;
        let totalSqlDemoClicks = 0;
        let totalSqlBotClicks = 0;

        for (const row of sqlCampaignStats || []) {
            const hc = Number(row.humanClicks || 0);
            const uv = Number(row.uniqueVisitors || 0);
            const ic = Number(row.inscriptionClicks || 0);
            const dc = Number(row.demoClicks || 0);
            const vc = Number(row.videoClicks || 0);
            const bc = Number(row.botClicks || 0);
            sqlByCampaign[row.campaign] = {
                humanClicks: hc,
                uniqueVisitors: uv,
                inscriptionClicks: ic,
                demoClicks: dc,
                videoClicks: vc,
                botClicks: bc,
            };
            totalSqlHumanClicks += hc;
            totalSqlUniqueVisitors += uv;
            totalSqlInscriptionClicks += ic;
            totalSqlDemoClicks += dc;
            totalSqlBotClicks += bc;
        }

        const legacyClicksBySrc: Record<string, number> = {};
        for (const r of clickLogRuns) {
            const k = r.brandSlug || "autre";
            legacyClicksBySrc[k] = (legacyClicksBySrc[k] || 0) + 1;
        }

        const sentByTemplate: Record<string, number> = {};
        let totalProgramSent = 0;
        for (const g of programSentGroups) {
            if (g.brandSlug) {
                sentByTemplate[g.brandSlug] = g._count._all;
                totalProgramSent += g._count._all;
            }
        }

        // Device breakdown & Today clicks from sqlRecentClicks
        let mobileClicks = 0;
        let desktopClicks = 0;
        let tabletClicks = 0;
        let clicksTodaySql = 0;
        for (const c of sqlRecentClicks || []) {
            if (c.isBot) continue;
            const dev = detectDeviceLabel(c.userAgent || "");
            if (dev === "MOBILE") mobileClicks++;
            else if (dev === "TABLET") tabletClicks++;
            else desktopClicks++;
            if (new Date(c.createdAt) >= startOfToday) {
                clicksTodaySql++;
            }
        }

        // Delivery webhook counters
        const deliveryMap: Record<string, number> = {};
        for (const d of sqlDeliveryStats || []) {
            deliveryMap[d.eventType] = Number(d.total || 0);
        }

        let unsubCount = 0;
        let bounceSupCount = 0;
        let spamSupCount = 0;
        for (const s of suppressionCounts) {
            const r = (s.reason || "").toUpperCase();
            if (r.includes("UNSUBSCRIBE")) unsubCount += s._count._all;
            else if (r.includes("BOUNCE") || r.includes("REBOND")) bounceSupCount += s._count._all;
            else if (r.includes("PLAINTE") || r.includes("SPAM")) spamSupCount += s._count._all;
        }

        const initialActiveId = req.nextUrl.searchParams.get("activeId") || "diag_1_lundi";

        // 1. DIAG100 (2 templates)
        const diagTemplates = DIAG100_CAMPAIGNS.map((d) => {
            const signupDest = "https://www.gainable.fr/inscription?type=diagnostiqueur&promo=DIAG100";
            const rubriqueDest = "https://www.gainable.fr/diagnostic-immobilier";
            const trackedSignup = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${d.id}_short`)}&dest=${encodeURIComponent(signupDest)}`;
            const trackedRubrique = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(`${d.id}_1min`)}&dest=${encodeURIComponent(rubriqueDest)}`;
            const isPre = d.id === initialActiveId;
            const diagHtml = isPre
                ? buildDiag100EmailHtml({
                      campaign: d,
                      companyName: "Diagnostic Immo & DPE Pro",
                      city: "Lyon",
                      trackedSignupUrl: trackedSignup,
                      trackedRubriqueUrl: trackedRubrique,
                      unsubscribeUrl: "https://www.gainable.fr/api/desinscription?email={EMAIL}",
                  })
                : null;
            const sqlStat = sqlByCampaign[d.id];
            const dClicks = Math.max(
                sqlStat?.humanClicks || 0,
                (legacyClicksBySrc[`${d.id}_short`] || 0) + (legacyClicksBySrc[`${d.id}_1min`] || 0)
            );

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
                    .replace(/\{\{Nom_Societe\}\}/g, "Diagnostic Immo & DPE Pro")
                    .replace(/\{\{Ville\}\}/g, "Lyon"),
                frenchMirror: null,
                landingShortUrl: signupDest,
                landingFullUrl: rubriqueDest,
                htmlShort30s: diagHtml,
                htmlFull1m: diagHtml,
                clicksCount: dClicks,
                uniqueClicks: sqlStat?.uniqueVisitors || 0,
                inscriptionClicks: sqlStat?.inscriptionClicks || 0,
                demoClicks: sqlStat?.demoClicks || 0,
                sentCount: sentByTemplate[d.id] || 0,
                channelSource: "CLOUD_RESEND",
            };
        });

        // 2. mCampaign 10 Scheduled Sends (BET + CVC FR/CH/BE Dec 07 - Dec 11)
        const mCampaignTemplates = MCAMPAIGN_10_SENDS.map((mc, idx) => {
            const sqlStat = sqlByCampaign[mc.id];
            const isPre = mc.id === initialActiveId;
            const rawHtml = isPre ? readMCampaignHtmlSafe(mc.fileRelPath) : null;
            return {
                id: mc.id,
                stepNum: idx + 1,
                countryCode: mc.countryCode,
                countryLabelFr: mc.countryLabelFr,
                flag: mc.flag,
                lang: "fr",
                languageLabel: `Français — ${mc.countryLabelFr} (Gainable.fr)`,
                brandName: "Gainable.fr (mCampaign)",
                waveKey: "mcampaign_dec",
                isoDate: "2026-12-07",
                scheduledDate: mc.scheduledDate,
                phaseBadge: mc.phaseBadge,
                recipientPoolCount: mc.recipientPoolCount,
                defaultVideo: "presentation" as const,
                subject: mc.subject,
                frenchMirror: null,
                landingShortUrl: "https://www.gainable.fr/pourquoi-gainable",
                landingFullUrl: "https://www.gainable.fr/inscription",
                htmlShort30s: rawHtml,
                htmlFull1m: rawHtml,
                clicksCount: sqlStat?.humanClicks || 0,
                uniqueClicks: sqlStat?.uniqueVisitors || 0,
                inscriptionClicks: sqlStat?.inscriptionClicks || 0,
                demoClicks: sqlStat?.demoClicks || 0,
                sentCount: mc.recipientPoolCount,
                channelSource: "MCAMPAIGN",
            };
        });

        // 3. 220 Multi-Country Bi-Weekly CVC Program
        const hvacTemplates = all220.map((tpl) => {
            const strictId = resolveStrictBrandIdentity(tpl.countryCode, tpl.lang);
            const sqlStat = sqlByCampaign[tpl.id];
            const templateClicks = Math.max(
                sqlStat?.humanClicks || 0,
                (legacyClicksBySrc[`${tpl.id}_short`] || 0) + (legacyClicksBySrc[`${tpl.id}_1min`] || 0)
            );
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
                uniqueClicks: sqlStat?.uniqueVisitors || 0,
                inscriptionClicks: sqlStat?.inscriptionClicks || 0,
                demoClicks: sqlStat?.demoClicks || 0,
                sentCount: sentByTemplate[tpl.id] || 0,
                channelSource: "CLOUD_RESEND",
            };
        });

        const templates = [...diagTemplates, ...mCampaignTemplates, ...hvacTemplates];

        const totalCompanyClicks = companyClickSumAgg._sum.videoClickCount || 0;
        const totalClicksCombined = Math.max(
            totalSqlHumanClicks,
            totalCompanyClicks,
            clickLogRuns.length
        );
        const sentOnly = draftsList.filter((d) => d.humanStatus === "SENT");
        const totalSentCloudAndAi = sentOnly.length + totalProgramSent;
        const deliveredResendCount = deliveryMap["email.delivered"] || 0;
        const bouncedResendCount = Math.max(deliveryMap["email.bounced"] || 0, bounceSupCount);
        const complainedResendCount = Math.max(deliveryMap["email.complained"] || 0, spamSupCount);

        const todayIso = new Date().toISOString().slice(0, 10);
        const warmupInfo = computeWarmupPerDomainCap(todayIso);

        return NextResponse.json({
            diag100Promo: {
                code: "DIAG100",
                maxUses: 100,
                usedCount: diag100Subs.length,
                remaining: Math.max(0, 100 - diag100Subs.length),
                signupUrl: "https://www.gainable.fr/inscription?type=diagnostiqueur&promo=DIAG100",
                subscribers: diag100Subs.map((s) => ({
                    id: s.id,
                    createdAt: s.createdAt,
                    companyName: s.expert?.nom_entreprise || "Diagnostiqueur",
                    city: s.expert?.ville || "",
                    postalCode: s.expert?.code_postal || "",
                    phone: s.expert?.telephone || "",
                    email: s.expert?.user?.email || "",
                })),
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
                uniqueClickVisitors: totalSqlUniqueVisitors,
                clicksToday: clicksTodaySql,
                inscriptionClicks: totalSqlInscriptionClicks,
                demoClicks: totalSqlDemoClicks,
                botClicksFiltered: totalSqlBotClicks,
                mobileClicks,
                desktopClicks,
                tabletClicks,
                hotCompaniesCount: hotCompanies.length,
                sentEmailsCount: totalSentCloudAndAi,
                mCampaignScheduledTotal: 36815,
                deliveredCount: deliveredResendCount,
                bouncedCount: bouncedResendCount,
                complainedCount: complainedResendCount,
                unsubscribedCount: unsubCount,
                deliveryRatePercent:
                    totalSentCloudAndAi > 0 && deliveredResendCount > 0
                        ? Number(
                              Math.min(100, (deliveredResendCount / totalSentCloudAndAi) * 100).toFixed(1)
                          )
                        : 100,
                draftsPreparedCount: draftsList.length,
                ctrPercent:
                    totalSentCloudAndAi > 0
                        ? Number(((totalClicksCombined / totalSentCloudAndAi) * 100).toFixed(1))
                        : 0,
            },
            byButton: sqlButtonStats || [],
            byDomain: sqlDomainStats || [],
            recentRegistrations: recentExpertsSignups.map((e) => ({
                id: e.id,
                companyName: e.nom_entreprise,
                city: e.ville,
                country: e.pays,
                expertType: e.expert_type,
                status: e.status,
                email: e.user?.email || "",
                createdAt: e.created_at,
            })),
            hotCompanies,
            recentClicks: (sqlRecentClicks || []).map((c: any) => ({
                id: c.id,
                createdAt: c.createdAt,
                source: c.campaign,
                button: c.button,
                targetKey: c.targetKey,
                who: c.recipientEmail || `Visiteur #${c.ipHash}`,
                device: detectDeviceLabel(c.userAgent || ""),
                isBot: Boolean(c.isBot),
                targetUrl: c.destinationUrl,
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
                phone: d.prospect?.company?.phone || "",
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
