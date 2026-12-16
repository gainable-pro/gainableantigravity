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
import { MCAMPAIGN_HTML_BY_ID } from "@/lib/ai-sales/mcampaign-html-previews";
import { ensureEmailTrackingTables, detectDeviceLabel } from "@/lib/email-tracking-db";

export const dynamic = "force-dynamic";

interface MCampaignSpec {
    id: string;
    fileRelPath: string;
    flag: string;
    countryCode: "MCAMPAIGN_FR";
    countryLabelFr: string;
    isoDate: string;
    scheduledAtIso: string;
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
        isoDate: "2026-12-07",
        scheduledAtIso: "2026-12-07T09:00:00+01:00",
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
        isoDate: "2026-12-07",
        scheduledAtIso: "2026-12-07T09:30:00+01:00",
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
        isoDate: "2026-12-07",
        scheduledAtIso: "2026-12-07T17:00:00+01:00",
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
        isoDate: "2026-12-07",
        scheduledAtIso: "2026-12-07T17:30:00+01:00",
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
        isoDate: "2026-12-08",
        scheduledAtIso: "2026-12-08T10:00:00+01:00",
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
        isoDate: "2026-12-08",
        scheduledAtIso: "2026-12-08T10:30:00+01:00",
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
        isoDate: "2026-12-10",
        scheduledAtIso: "2026-12-10T10:00:00+01:00",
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
        isoDate: "2026-12-10",
        scheduledAtIso: "2026-12-10T10:30:00+01:00",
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
        isoDate: "2026-12-11",
        scheduledAtIso: "2026-12-11T08:00:00+01:00",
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
        isoDate: "2026-12-11",
        scheduledAtIso: "2026-12-11T08:30:00+01:00",
        scheduledDate: "Vendredi 11 Décembre 2026 • 08h30",
        phaseBadge: "mCampaign CVC #5/5 • RDV Démo 15 min & Disponibilité Secteur",
        recipientPoolCount: 7139,
        subject: "Gainable CVC 5 — Réservez votre créneau démo de 15 min pour vérifier votre secteur",
    },
];

function getParisWallClock(d = new Date()): {
    isoDate: string;
    hour: number;
    minute: number;
    totalMinutes: number;
} {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Paris",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).formatToParts(d);
    const y = parts.find((p) => p.type === "year")?.value || "2026";
    const m = parts.find((p) => p.type === "month")?.value || "12";
    const day = parts.find((p) => p.type === "day")?.value || "07";
    const h = Number(parts.find((p) => p.type === "hour")?.value || "0") % 24;
    const min = Number(parts.find((p) => p.type === "minute")?.value || "0");
    return {
        isoDate: `${y}-${m}-${day}`,
        hour: h,
        minute: min,
        totalMinutes: h * 60 + min,
    };
}

function computeCloudSendStatus(params: {
    isoDate: string;
    todayParis: string;
    nowParisMinutes: number;
    sentCount: number;
    recipientPoolCount: number;
    scheduledDate: string;
}): {
    sendStatus: "COMPLETED" | "SENDING" | "TODAY_WAITING" | "PARTIAL_DONE" | "SCHEDULED";
    sendStatusLabelFr: string;
} {
    const { isoDate, todayParis, nowParisMinutes, sentCount, recipientPoolCount, scheduledDate } = params;
    const pct =
        recipientPoolCount > 0
            ? Math.min(100, Math.round((sentCount / recipientPoolCount) * 100))
            : 0;

    if (recipientPoolCount > 0 && sentCount >= recipientPoolCount) {
        return {
            sendStatus: "COMPLETED",
            sendStatusLabelFr: "✅ Terminé (100 % envoyé)",
        };
    }

    const diffDays = Math.round(
        (new Date(`${todayParis}T00:00:00Z`).getTime() - new Date(`${isoDate}T00:00:00Z`).getTime()) /
            86_400_000
    );

    if (sentCount > 0 && diffDays >= 0 && diffDays <= 1) {
        return {
            sendStatus: "SENDING",
            sendStatusLabelFr: `🚀 En cours d'envoi (${pct} %)`,
        };
    }

    if (sentCount > 0 && diffDays > 1) {
        return {
            sendStatus: "PARTIAL_DONE",
            sendStatusLabelFr: `☑️ Vague envoyée (${sentCount.toLocaleString("fr-FR")})`,
        };
    }

    if (isoDate === todayParis) {
        if (nowParisMinutes < 8 * 60 + 15) {
            return {
                sendStatus: "TODAY_WAITING",
                sendStatusLabelFr: "⚡ Départ aujourd'hui à 08h15",
            };
        }
        return {
            sendStatus: "SENDING",
            sendStatusLabelFr: "⏳ File active aujourd'hui (créneaux 2h)",
        };
    }

    return {
        sendStatus: "SCHEDULED",
        sendStatusLabelFr: `🗓️ Programmé (${scheduledDate.split("•")[0].trim()})`,
    };
}

function getMCampaignHtmlSafe(campaignId: string): string {
    return (
        MCAMPAIGN_HTML_BY_ID[campaignId] ||
        "<div style='padding:30px;font-family:sans-serif;'>Aperçu HTML mCampaign indisponible.</div>"
    );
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
                const rawHtml = getMCampaignHtmlSafe(mcTarget.id);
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
                    companyName: "Votre Entreprise Diagnostic",
                    city: "votre secteur",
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

        const nowDate = new Date();
        const parisNow = getParisWallClock(nowDate);
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const twentySixHoursAgo = new Date(nowDate.getTime() - 26 * 3_600_000);

        const [
            draftsList,
            clickLogRuns,
            hotCompanies,
            companyClickSumAgg,
            programSentGroups,
            recentCloudSendRuns,
            todayWindowSendRuns,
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
            sqlRecentDeliveryRows,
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
                _min: { createdAt: true },
                _max: { createdAt: true },
            }),
            prisma.aiSalesAgentRun.findMany({
                where: { toolsUsed: { has: "cloud_email_program" } },
                orderBy: { createdAt: "desc" },
                take: 120,
                select: {
                    id: true,
                    brandSlug: true,
                    companyName: true,
                    missionSummary: true,
                    sourcesConsulted: true,
                    status: true,
                    createdAt: true,
                },
            }),
            prisma.aiSalesAgentRun.findMany({
                where: {
                    toolsUsed: { has: "cloud_email_program" },
                    createdAt: { gte: twentySixHoursAgo },
                },
                orderBy: { createdAt: "desc" },
                select: {
                    brandSlug: true,
                    createdAt: true,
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
                WHERE "isBot" = FALSE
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
            prisma.$queryRawUnsafe(`
                SELECT "recipientEmail", "eventType"
                FROM "EmailDeliveryEvent"
                ORDER BY "createdAt" DESC
                LIMIT 500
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
        const firstSentByTemplate: Record<string, Date | null> = {};
        const lastSentByTemplate: Record<string, Date | null> = {};
        let totalProgramSent = 0;
        let globalLastDispatchedAt: Date | null = null;

        for (const g of programSentGroups) {
            if (g.brandSlug) {
                sentByTemplate[g.brandSlug] = g._count._all;
                firstSentByTemplate[g.brandSlug] = g._min?.createdAt || null;
                lastSentByTemplate[g.brandSlug] = g._max?.createdAt || null;
                totalProgramSent += g._count._all;
                if (
                    g._max?.createdAt &&
                    (!globalLastDispatchedAt || g._max.createdAt > globalLastDispatchedAt)
                ) {
                    globalLastDispatchedAt = g._max.createdAt;
                }
            }
        }

        // Compute exact sends today (Paris date) & 6 daily cron slots (08h15 -> 18h15)
        const CRON_SLOT_DEFS = [
            { key: "08h15", label: "08h15", minuteMark: 8 * 60 + 15, minH: 0, maxH: 9 },
            { key: "10h15", label: "10h15", minuteMark: 10 * 60 + 15, minH: 10, maxH: 11 },
            { key: "12h15", label: "12h15", minuteMark: 12 * 60 + 15, minH: 12, maxH: 13 },
            { key: "14h15", label: "14h15", minuteMark: 14 * 60 + 15, minH: 14, maxH: 15 },
            { key: "16h15", label: "16h15", minuteMark: 16 * 60 + 15, minH: 16, maxH: 17 },
            { key: "18h15", label: "18h15", minuteMark: 18 * 60 + 15, minH: 18, maxH: 23 },
        ];

        const slotCounts: Record<string, number> = {
            "08h15": 0,
            "10h15": 0,
            "12h15": 0,
            "14h15": 0,
            "16h15": 0,
            "18h15": 0,
        };
        const slotCampaignSets: Record<string, Set<string>> = {
            "08h15": new Set(),
            "10h15": new Set(),
            "12h15": new Set(),
            "14h15": new Set(),
            "16h15": new Set(),
            "18h15": new Set(),
        };
        const sentTodayByTemplate: Record<string, number> = {};
        let programSentToday = 0;

        for (const runRow of todayWindowSendRuns) {
            const p = getParisWallClock(runRow.createdAt);
            if (p.isoDate !== parisNow.isoDate) continue;
            programSentToday++;
            if (runRow.brandSlug) {
                sentTodayByTemplate[runRow.brandSlug] =
                    (sentTodayByTemplate[runRow.brandSlug] || 0) + 1;
            }
            const matchedSlot =
                CRON_SLOT_DEFS.find((s) => p.hour >= s.minH && p.hour <= s.maxH) ||
                CRON_SLOT_DEFS[0];
            slotCounts[matchedSlot.key] = (slotCounts[matchedSlot.key] || 0) + 1;
            if (runRow.brandSlug) {
                slotCampaignSets[matchedSlot.key].add(runRow.brandSlug);
            }
        }

        let nextFound = false;
        let nextSlotLabel = "Demain à 08h15";
        let minutesUntilNextSlot =
            (24 * 60 - parisNow.totalMinutes) + (8 * 60 + 15);

        const todayCronSlots = CRON_SLOT_DEFS.map((slot) => {
            const count = slotCounts[slot.key] || 0;
            const passed = parisNow.totalMinutes >= slot.minuteMark + 4;
            let status: "DONE" | "NEXT" | "UPCOMING" = "UPCOMING";
            if (passed || count > 0) {
                status = "DONE";
            } else if (!nextFound) {
                status = "NEXT";
                nextFound = true;
                nextSlotLabel = `Aujourd'hui à ${slot.label}`;
                minutesUntilNextSlot = Math.max(1, slot.minuteMark - parisNow.totalMinutes);
            }
            return {
                slotLabel: slot.label,
                sentCount: count,
                status,
                campaigns: Array.from(slotCampaignSets[slot.key]),
            };
        });

        // Build per-recipient delivery & click lookup for the Live Sent Feed
        const clickedEmailSet = new Set<string>();
        for (const c of sqlRecentClicks || []) {
            if (!c.isBot && c.recipientEmail) {
                clickedEmailSet.add(String(c.recipientEmail).trim().toLowerCase());
            }
        }
        const deliveryStatusByEmail: Record<string, string> = {};
        for (const row of sqlRecentDeliveryRows || []) {
            const em = String(row.recipientEmail || "").trim().toLowerCase();
            if (!em) continue;
            // Keep highest priority event (bounced/complained/delivered)
            const prev = deliveryStatusByEmail[em];
            if (row.eventType === "email.bounced") deliveryStatusByEmail[em] = "BOUNCED";
            else if (row.eventType === "email.complained") deliveryStatusByEmail[em] = "COMPLAINED";
            else if (row.eventType === "email.delivered" && !prev) {
                deliveryStatusByEmail[em] = "DELIVERED";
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
                      companyName: "Votre Entreprise Diagnostic",
                      city: "votre secteur",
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
            const sentCount = sentByTemplate[d.id] || 0;
            const remainingCount = Math.max(0, d.recipientPoolCount - sentCount);
            const progressPercent =
                d.recipientPoolCount > 0
                    ? Number(Math.min(100, (sentCount / d.recipientPoolCount) * 100).toFixed(1))
                    : 0;
            const statusObj = computeCloudSendStatus({
                isoDate: d.isoDate,
                todayParis: parisNow.isoDate,
                nowParisMinutes: parisNow.totalMinutes,
                sentCount,
                recipientPoolCount: d.recipientPoolCount,
                scheduledDate: d.scheduledDate,
            });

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
                    .replace(/\{\{Nom_Societe\}\}/g, "votre entreprise")
                    .replace(/\{\{Ville\}\}/g, "votre secteur"),
                frenchMirror: null,
                landingShortUrl: signupDest,
                landingFullUrl: rubriqueDest,
                htmlShort30s: diagHtml,
                htmlFull1m: diagHtml,
                clicksCount: dClicks,
                uniqueClicks: sqlStat?.uniqueVisitors || 0,
                inscriptionClicks: sqlStat?.inscriptionClicks || 0,
                demoClicks: sqlStat?.demoClicks || 0,
                sentCount,
                sentTodayCount: sentTodayByTemplate[d.id] || 0,
                remainingCount,
                progressPercent,
                firstSentAt: firstSentByTemplate[d.id] || null,
                lastSentAt: lastSentByTemplate[d.id] || null,
                sendStatus: statusObj.sendStatus,
                sendStatusLabelFr: statusObj.sendStatusLabelFr,
                channelSource: "CLOUD_RESEND",
            };
        });

        // 2. mCampaign 10 Scheduled Sends (BET + CVC FR/CH/BE Dec 07 - Dec 11)
        const mCampaignTemplates = MCAMPAIGN_10_SENDS.map((mc, idx) => {
            const sqlStat = sqlByCampaign[mc.id];
            const isPre = mc.id === initialActiveId;
            const rawHtml = isPre ? getMCampaignHtmlSafe(mc.id) : null;

            const scheduledMs = new Date(mc.scheduledAtIso).getTime();
            const elapsedMin = (nowDate.getTime() - scheduledMs) / 60_000;
            const hasClicks = (sqlStat?.humanClicks || 0) > 0;

            let mcSentCount = 0;
            let mcProgressPct = 0;
            let mcStatus: "COMPLETED" | "SENDING" | "TODAY_WAITING" | "SCHEDULED" = "SCHEDULED";
            let mcStatusLabelFr = `🗓️ Programmé (${mc.scheduledDate.split("•")[0].trim()})`;
            const timePart = mc.scheduledDate.split("•")[1]?.trim() || "09h00";

            if (elapsedMin >= 20 || hasClicks) {
                mcSentCount = mc.recipientPoolCount;
                mcProgressPct = 100;
                mcStatus = "COMPLETED";
                mcStatusLabelFr = "✅ Envoyé via mCampaign (100 %)";
            } else if (elapsedMin >= 0 && elapsedMin < 20) {
                mcProgressPct = Math.min(95, Math.max(10, Math.round((elapsedMin / 20) * 100)));
                mcSentCount = Math.round((mc.recipientPoolCount * mcProgressPct) / 100);
                mcStatus = "SENDING";
                mcStatusLabelFr = `🚀 Diffusion mCampaign en cours (${mcProgressPct} %)`;
            } else if (mc.isoDate === parisNow.isoDate) {
                mcSentCount = 0;
                mcProgressPct = 0;
                mcStatus = "TODAY_WAITING";
                mcStatusLabelFr = `⚡ Départ aujourd'hui à ${timePart}`;
            }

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
                isoDate: mc.isoDate,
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
                sentCount: mcSentCount,
                sentTodayCount: mc.isoDate === parisNow.isoDate ? mcSentCount : 0,
                remainingCount: Math.max(0, mc.recipientPoolCount - mcSentCount),
                progressPercent: mcProgressPct,
                firstSentAt: elapsedMin >= 0 ? mc.scheduledAtIso : null,
                lastSentAt: elapsedMin >= 0 ? mc.scheduledAtIso : null,
                sendStatus: mcStatus,
                sendStatusLabelFr: mcStatusLabelFr,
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
            const sentCount = sentByTemplate[tpl.id] || 0;
            const remainingCount = Math.max(0, tpl.recipientPoolCount - sentCount);
            const progressPercent =
                tpl.recipientPoolCount > 0
                    ? Number(Math.min(100, (sentCount / tpl.recipientPoolCount) * 100).toFixed(1))
                    : 0;
            const statusObj = computeCloudSendStatus({
                isoDate: tpl.isoDate,
                todayParis: parisNow.isoDate,
                nowParisMinutes: parisNow.totalMinutes,
                sentCount,
                recipientPoolCount: tpl.recipientPoolCount,
                scheduledDate: tpl.scheduledDate,
            });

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
                sentCount,
                sentTodayCount: sentTodayByTemplate[tpl.id] || 0,
                remainingCount,
                progressPercent,
                firstSentAt: firstSentByTemplate[tpl.id] || null,
                lastSentAt: lastSentByTemplate[tpl.id] || null,
                sendStatus: statusObj.sendStatus,
                sendStatusLabelFr: statusObj.sendStatusLabelFr,
                channelSource: "CLOUD_RESEND",
            };
        });

        const templates = [...diagTemplates, ...mCampaignTemplates, ...hvacTemplates];

        // Build active & upcoming priority queue (today's sends + in-progress + this week's sends)
        const priorityTemplates = templates.filter(
            (t) =>
                t.sendStatus === "SENDING" ||
                t.sendStatus === "TODAY_WAITING" ||
                t.sentTodayCount > 0 ||
                t.countryCode === "DIAG_FR" ||
                t.countryCode === "MCAMPAIGN_FR"
        );

        // Build per-segment / per-country summary progress
        const SEGMENT_DEFS = [
            { code: "DIAG_FR", flag: "🏠", label: "Diagnostiqueurs Immo France (DIAG100)", channel: "Cloud Resend" },
            { code: "MCAMPAIGN_BET", flag: "📐", label: "Bureaux d'Études CVC (mCampaign)", channel: "mCampaign" },
            { code: "MCAMPAIGN_CVC", flag: "📨", label: "Installateurs CVC FR/CH/BE (mCampaign)", channel: "mCampaign" },
            { code: "FR", flag: "🇫🇷", label: "France — Installateurs CVC", channel: "Cloud Resend" },
            { code: "CH", flag: "🇨🇭", label: "Suisse — CVC (Gainable.ch)", channel: "Cloud Resend" },
            { code: "BE", flag: "🇧🇪", label: "Belgique — CVC (Gainable.be)", channel: "Cloud Resend" },
            { code: "GB", flag: "🇬🇧", label: "Angleterre / UK (DuctedExpert)", channel: "Cloud Resend" },
            { code: "CA", flag: "🇨🇦", label: "Canada (DuctedExpert)", channel: "Cloud Resend" },
            { code: "US", flag: "🇺🇸", label: "États-Unis / USA (DuctedExpert)", channel: "Cloud Resend" },
            { code: "DE", flag: "🇩🇪", label: "Allemagne (DuctedExpert)", channel: "Cloud Resend" },
            { code: "ES", flag: "🇪🇸", label: "Espagne (DuctedExpert)", channel: "Cloud Resend" },
            { code: "IT", flag: "🇮🇹", label: "Italie (DuctedExpert)", channel: "Cloud Resend" },
            { code: "FI", flag: "🇫🇮", label: "Finlande (DuctedExpert)", channel: "Cloud Resend" },
            { code: "AE", flag: "🇦🇪", label: "Émirats Arabes Unis — CVC Arabe (DuctedExpert)", channel: "Cloud Resend" },
            { code: "SA", flag: "🇸🇦", label: "Arabie Saoudite — CVC Arabe (DuctedExpert)", channel: "Cloud Resend" },
            { code: "QA", flag: "🇶🇦", label: "Qatar — CVC Arabe (DuctedExpert)", channel: "Cloud Resend" },
        ];

        const bySegmentProgress = SEGMENT_DEFS.map((seg) => {
            const matching = templates.filter((t) => {
                if (seg.code === "MCAMPAIGN_BET") return t.id.startsWith("bet_");
                if (seg.code === "MCAMPAIGN_CVC") return t.id.startsWith("cvc_");
                return t.countryCode === seg.code;
            });
            const poolPerWave = matching[0]?.recipientPoolCount || 0;
            const totalSent = matching.reduce((acc, m) => acc + (m.sentCount || 0), 0);
            const totalClicksSeg = matching.reduce((acc, m) => acc + (m.clicksCount || 0), 0);
            const completedWaves = matching.filter(
                (m) => m.sendStatus === "COMPLETED" || m.sendStatus === "PARTIAL_DONE"
            ).length;
            const activeWave =
                matching.find((m) => m.sendStatus === "SENDING" || m.sendStatus === "TODAY_WAITING") ||
                matching.find((m) => m.sendStatus === "SCHEDULED") ||
                matching[matching.length - 1];

            return {
                code: seg.code,
                flag: seg.flag,
                label: seg.label,
                channel: seg.channel,
                poolPerWave,
                totalWaves: matching.length,
                completedWaves,
                totalSent,
                totalClicks: totalClicksSeg,
                nextOrActiveId: activeWave?.id || "",
                nextOrActiveDate: activeWave?.scheduledDate || "",
                nextOrActiveStatus: activeWave?.sendStatusLabelFr || "",
                activeWaveProgressPct: activeWave?.progressPercent || 0,
                activeWaveSent: activeWave?.sentCount || 0,
                activeWaveRemaining: activeWave?.remainingCount || 0,
            };
        });

        const totalCompanyClicks = companyClickSumAgg._sum.videoClickCount || 0;
        const totalClicksCombined = Math.max(
            totalSqlHumanClicks,
            totalCompanyClicks,
            clickLogRuns.length
        );
        const sentOnly = draftsList.filter((d) => d.humanStatus === "SENT");
        const mCampaignSentSoFar = mCampaignTemplates.reduce((acc, m) => acc + (m.sentCount || 0), 0);
        const totalSentCloudAndAi = sentOnly.length + totalProgramSent;
        const deliveredResendCount = deliveryMap["email.delivered"] || 0;
        const bouncedResendCount = Math.max(deliveryMap["email.bounced"] || 0, bounceSupCount);
        const complainedResendCount = Math.max(deliveryMap["email.complained"] || 0, spamSupCount);

        const warmupInfo = computeWarmupPerDomainCap(parisNow.isoDate);
        const dailyTotalCap = verifiedDomains.length * warmupInfo.perDomainDaily;

        return NextResponse.json({
            serverParisTime: `${String(parisNow.hour).padStart(2, "0")}h${String(parisNow.minute).padStart(2, "0")}`,
            serverParisDate: parisNow.isoDate,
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
                dailyTotalCap,
                perSlotCap: Math.ceil(dailyTotalCap / 6),
                sentToday: programSentToday,
                remainingTodayCap: Math.max(0, dailyTotalCap - programSentToday),
                todayProgressPercent:
                    dailyTotalCap > 0
                        ? Number(Math.min(100, (programSentToday / dailyTotalCap) * 100).toFixed(1))
                        : 0,
                totalSentByCloud: totalProgramSent,
                lastDispatchedAt: globalLastDispatchedAt,
                nextSlotLabel,
                minutesUntilNextSlot,
                todayCronSlots,
            },
            sendProgressOverview: {
                priorityTemplates,
                bySegmentProgress,
                mCampaignSentSoFar,
                mCampaignScheduledTotal: 36815,
            },
            recentDispatchedEmails: recentCloudSendRuns.map((r) => {
                const recipientEmail = (r.companyName || "").trim().toLowerCase();
                const compName = r.sourcesConsulted?.[0] || recipientEmail || "Destinataire";
                const compCity = r.sourcesConsulted?.[1] || "";
                let deliveryState:
                    | "CLICKED"
                    | "DELIVERED"
                    | "BOUNCED"
                    | "COMPLAINED"
                    | "DISPATCHED" = "DISPATCHED";
                if (recipientEmail && clickedEmailSet.has(recipientEmail)) {
                    deliveryState = "CLICKED";
                } else if (recipientEmail && deliveryStatusByEmail[recipientEmail] === "BOUNCED") {
                    deliveryState = "BOUNCED";
                } else if (recipientEmail && deliveryStatusByEmail[recipientEmail] === "COMPLAINED") {
                    deliveryState = "COMPLAINED";
                } else if (recipientEmail && deliveryStatusByEmail[recipientEmail] === "DELIVERED") {
                    deliveryState = "DELIVERED";
                }
                return {
                    id: r.id,
                    sentAt: r.createdAt,
                    campaignId: r.brandSlug || "cloud",
                    recipientEmail,
                    companyName: compName,
                    city: compCity,
                    deliveryState,
                };
            }),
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
                mCampaignSentSoFar,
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
