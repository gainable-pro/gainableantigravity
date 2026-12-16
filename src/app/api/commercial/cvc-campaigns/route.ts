import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCommercial, unauthorizedCommercial } from "@/lib/commercial-auth";
import { verifyAdmin } from "@/lib/admin-auth";
import { hasCommercialCvcCampaignAccess } from "@/lib/cvc-campaign-permission";
import { ensureEmailTrackingTables, hashVisitorIp } from "@/lib/email-tracking-db";
import {
    computeProspectExpiry,
    FOUNDER_MAROANN_COMMERCIAL_ID,
    FOUNDER_MAROANN_DISPLAY_NAME,
} from "@/lib/commercial-expiration";
import { loadExistingClientsIndex } from "@/lib/existing-clients-matcher";

export const dynamic = "force-dynamic";

interface CvcCampaignDef {
    id: string;
    mCampaignId: string;
    title: string;
    subject: string;
    scheduledIso: string;
    scheduledLabelFr: string;
    recipientCount: number;
    htmlPubFile: string;
}

const CVC_CAMPAIGNS: CvcCampaignDef[] = [
    {
        id: "cvc_1_video_pourquoi",
        mCampaignId: "49981431",
        title: "CVC #1 — Vidéo Pourquoi Gainable.fr (FR / CH / BE)",
        subject: "[Vidéo 1 min] Pourquoi Gainable.fr change les règles pour les pros de la climatisation & du CVC",
        scheduledIso: "2026-12-07T09:30:00+01:00",
        scheduledLabelFr: "Lun. 07/12/2026 à 09h30",
        recipientCount: 7139,
        htmlPubFile: "01.html",
    },
    {
        id: "cvc_2_devis_gainable_vrv",
        mCampaignId: "49981436",
        title: "CVC #2 — Devis Gainable, VRV & Monosplit en exclusivité",
        subject: "Devis Gainable, VRV & Monosplit : recevez vos demandes clients en exclusivité (0 % commission)",
        scheduledIso: "2026-12-07T17:30:00+01:00",
        scheduledLabelFr: "Lun. 07/12/2026 à 17h30",
        recipientCount: 7139,
        htmlPubFile: "02.html",
    },
    {
        id: "cvc_3_expert_verifie",
        mCampaignId: "49981442",
        title: "CVC #3 — Label Expert Vérifié Gainable.fr",
        subject: "Label Expert Vérifié Gainable.fr : démarquez votre entreprise CVC face aux faux artisans",
        scheduledIso: "2026-12-08T10:30:00+01:00",
        scheduledLabelFr: "Mar. 08/12/2026 à 10h30",
        recipientCount: 7139,
        htmlPubFile: "03.html",
    },
    {
        id: "cvc_4_seo_120_articles",
        mCampaignId: "49981452",
        title: "CVC #4 — Jusqu'à 120 articles SEO Google (FR / CH / BE)",
        subject: "Jusqu'à 120 articles SEO CVC pour positionner votre entreprise en tête sur Google",
        scheduledIso: "2026-12-10T10:30:00+01:00",
        scheduledLabelFr: "Jeu. 10/12/2026 à 10h30",
        recipientCount: 7139,
        htmlPubFile: "04.html",
    },
    {
        id: "cvc_5_cloture_demo",
        mCampaignId: "49981456",
        title: "CVC #5 — Transformation & Prise de RDV Démo 15 min",
        subject: "15 minutes pour développer vos chantiers Gainable, VRV & Climatisation sur votre secteur",
        scheduledIso: "2026-12-11T08:30:00+01:00",
        scheduledLabelFr: "Ven. 11/12/2026 à 08h30",
        recipientCount: 7139,
        htmlPubFile: "05.html",
    },
];

function isNonCvcSegment(nameOrSector: string): boolean {
    return /diagnostiqueur|diagnostic\s+immobilier|bureau\s+d['’]?[ée]tude/i.test(nameOrSector || "");
}

export async function GET(req: NextRequest) {
    const user = await verifyCommercial();
    if (!user) return unauthorizedCommercial();

    const allowed = await hasCommercialCvcCampaignAccess(user.id, user.role);
    const { searchParams } = new URL(req.url);

    if (searchParams.get("checkAccess") === "1") {
        let hotCount = 0;
        if (allowed) {
            try {
                await ensureEmailTrackingTables();
                const rows = (await prisma.$queryRawUnsafe(`
                    SELECT COUNT(DISTINCT LOWER("recipientEmail"))::int AS "cnt"
                    FROM "EmailCampaignClick"
                    WHERE "isBot" = FALSE
                      AND "recipientEmail" IS NOT NULL
                      AND ("campaign" LIKE 'cvc_%' OR "campaign" LIKE 'ai_sales%')
                `)) as Array<{ cnt: number }>;
                hotCount = rows[0]?.cnt || 0;
            } catch {}
        }
        return NextResponse.json({
            allowed,
            isAdmin: user.role === "admin",
            hotCount,
        });
    }

    if (!allowed) {
        return NextResponse.json(
            {
                allowed: false,
                message:
                    "L'accès aux campagnes emails CVC et aux cliqueurs à chaud n'est pas encore activé sur votre profil commercial.",
            },
            { status: 403 }
        );
    }

    // Mode aperçu HTML d'un email CVC uniquement
    const previewId = searchParams.get("previewId");
    if (previewId) {
        const found = CVC_CAMPAIGNS.find((c) => c.id === previewId);
        if (!found) {
            return NextResponse.json({ message: "Campagne CVC introuvable" }, { status: 404 });
        }
        const htmlPath = path.join(process.cwd(), "public", "emails-cvc", found.htmlPubFile);
        const html = fs.existsSync(htmlPath)
            ? fs.readFileSync(htmlPath, "utf8")
            : "<p>Aperçu HTML indisponible</p>";
        return NextResponse.json({
            id: found.id,
            title: found.title,
            subject: found.subject,
            html,
        });
    }

    try {
        await ensureEmailTrackingTables();
        const now = new Date();

        // 1. Statistiques de clics CVC uniquement
        const campaignStatsRows = (await prisma.$queryRawUnsafe(`
            SELECT
                "campaign",
                COUNT(*) FILTER (WHERE "isBot" = FALSE)::int AS "humanClicks",
                COUNT(DISTINCT COALESCE(LOWER("recipientEmail"), "ipHash")) FILTER (WHERE "isBot" = FALSE)::int AS "uniqueClickers",
                COUNT(*) FILTER (WHERE "isBot" = FALSE AND "targetKey" = 'pourquoi')::int AS "videoClicks",
                COUNT(*) FILTER (WHERE "isBot" = FALSE AND "targetKey" = 'demo')::int AS "demoClicks",
                COUNT(*) FILTER (WHERE "isBot" = FALSE AND "targetKey" = 'inscription')::int AS "inscriptionClicks",
                COUNT(*) FILTER (WHERE "isBot" = FALSE AND "targetKey" = 'labels')::int AS "labelClicks"
            FROM "EmailCampaignClick"
            WHERE "campaign" LIKE 'cvc_%'
            GROUP BY "campaign"
        `)) as Array<{
            campaign: string;
            humanClicks: number;
            uniqueClickers: number;
            videoClicks: number;
            demoClicks: number;
            inscriptionClicks: number;
            labelClicks: number;
        }>;

        const statsByCode: Record<string, (typeof campaignStatsRows)[number]> = {};
        for (const r of campaignStatsRows) {
            statsByCode[r.campaign] = r;
        }

        let totalSentSoFar = 0;
        let totalHumanClicks = 0;
        let totalUniqueClickers = 0;
        let totalVideoClicks = 0;
        let totalDemoClicks = 0;
        let totalInscriptionClicks = 0;

        const campaigns = CVC_CAMPAIGNS.map((c) => {
            const schedDate = new Date(c.scheduledIso);
            const isSent = now >= schedDate;
            const sentCount = isSent ? c.recipientCount : 0;
            const st = statsByCode[c.id] || {
                humanClicks: 0,
                uniqueClickers: 0,
                videoClicks: 0,
                demoClicks: 0,
                inscriptionClicks: 0,
                labelClicks: 0,
            };

            if (isSent) totalSentSoFar += sentCount;
            totalHumanClicks += st.humanClicks;
            totalUniqueClickers += st.uniqueClickers;
            totalVideoClicks += st.videoClicks;
            totalDemoClicks += st.demoClicks;
            totalInscriptionClicks += st.inscriptionClicks;

            const ctrPercent =
                sentCount > 0 ? Number(((st.uniqueClickers / sentCount) * 100).toFixed(2)) : 0;

            return {
                id: c.id,
                mCampaignId: c.mCampaignId,
                title: c.title,
                subject: c.subject,
                scheduledLabelFr: c.scheduledLabelFr,
                status: isSent ? "SENT" : "SCHEDULED",
                statusLabelFr: isSent ? "Envoyé" : "Programmé",
                recipientCount: c.recipientCount,
                sentCount,
                humanClicks: st.humanClicks,
                uniqueClickers: st.uniqueClickers,
                ctrPercent,
                videoClicks: st.videoClicks,
                demoClicks: st.demoClicks,
                inscriptionClicks: st.inscriptionClicks,
                labelClicks: st.labelClicks,
            };
        });

        // 2. Entreprises CVC identifiées ayant cliqué (ou répondu) à chaud
        const emailClickRows = (await prisma.$queryRawUnsafe(`
            SELECT
                LOWER("recipientEmail") AS "email",
                COUNT(*)::int AS "clicksCount",
                MAX("createdAt") AS "lastClickedAt",
                (ARRAY_AGG("campaign" ORDER BY "createdAt" DESC))[1] AS "lastCampaign",
                (ARRAY_AGG("button" ORDER BY "createdAt" DESC))[1] AS "lastButton",
                (ARRAY_AGG("targetKey" ORDER BY "createdAt" DESC))[1] AS "lastTargetKey"
            FROM "EmailCampaignClick"
            WHERE "isBot" = FALSE
              AND "recipientEmail" IS NOT NULL
              AND ("campaign" LIKE 'cvc_%' OR "campaign" LIKE 'ai_sales%')
            GROUP BY LOWER("recipientEmail")
            ORDER BY MAX("createdAt") DESC
            LIMIT 300
        `)) as Array<{
            email: string;
            clicksCount: number;
            lastClickedAt: string;
            lastCampaign: string;
            lastButton: string;
            lastTargetKey: string;
        }>;

        const clickerEmails = emailClickRows.map((r) => r.email).filter(Boolean);

        // Fetch matching AiSalesCompany records + any CVC AiSalesCompany with videoClickCount > 0
        const aiCompanies = await prisma.aiSalesCompany.findMany({
            where: {
                OR: [
                    ...(clickerEmails.length > 0
                        ? [{ email: { in: clickerEmails, mode: "insensitive" as const } }]
                        : []),
                    { videoClickCount: { gt: 0 } },
                ],
            },
            orderBy: { videoClickedAt: "desc" },
            take: 300,
        });

        // Map AiSalesCompany by lowercase email
        const aiByEmail = new Map<string, (typeof aiCompanies)[number]>();
        for (const comp of aiCompanies) {
            if (comp.email) {
                aiByEmail.set(comp.email.trim().toLowerCase(), comp);
            }
        }

        // Fallback lookup in CvcCompanyBase for any clicker email not found in AiSalesCompany
        const missingEmails = clickerEmails.filter((e) => !aiByEmail.has(e));
        const cvcBaseFallback =
            missingEmails.length > 0
                ? await prisma.cvcCompanyBase.findMany({
                      where: { email: { in: missingEmails, mode: "insensitive" } },
                      take: 100,
                  })
                : [];
        const cvcBaseByEmail = new Map<string, (typeof cvcBaseFallback)[number]>();
        for (const b of cvcBaseFallback) {
            if (b.email) cvcBaseByEmail.set(b.email.trim().toLowerCase(), b);
        }

        // Check existing CRM CommercialProspect fiches so commercials can jump straight to the fiche to close the sale
        const allCandidateEmails = Array.from(
            new Set([
                ...clickerEmails,
                ...aiCompanies.map((c) => (c.email || "").trim().toLowerCase()).filter(Boolean),
            ])
        );
        const existingProspects =
            allCandidateEmails.length > 0
                ? await prisma.commercialProspect.findMany({
                      where: { email: { in: allCandidateEmails, mode: "insensitive" } },
                      include: {
                          commercial: { include: { commercialProfile: true } },
                          sales: { select: { id: true, status: true, montant: true } },
                      },
                  })
                : [];

        const prospectByEmail = new Map<string, (typeof existingProspects)[number]>();
        for (const p of existingProspects) {
            const key = (p.email || "").trim().toLowerCase();
            if (!key) continue;
            const expiry = computeProspectExpiry(p);
            if (!expiry.isExpired || expiry.isSold) {
                prospectByEmail.set(key, p);
            }
        }

        const clientsIndex = await loadExistingClientsIndex();

        // Assemble unified Hot CVC Companies list (strictly excluding BET & Diagnostiqueurs)
        const seenKeys = new Set<string>();
        const hotCvcCompanies: any[] = [];

        const pushCandidate = (params: {
            key: string;
            companyId: string | null;
            name: string;
            managerName: string | null;
            sector: string | null;
            email: string | null;
            phone: string | null;
            city: string | null;
            postalCode: string | null;
            countryCode: string;
            websiteUrl: string | null;
            googleRating: number | null;
            googleReviewsCount: number;
            installedBrands: string[];
            clicksCount: number;
            lastClickedAt: string | Date | null;
            lastCampaign: string;
            lastButton: string;
            lastTargetKey: string;
        }) => {
            if (seenKeys.has(params.key)) return;
            if (isNonCvcSegment(`${params.name} ${params.sector || ""}`)) return;
            seenKeys.add(params.key);

            const emailKey = (params.email || "").trim().toLowerCase();
            const linkedProspect = emailKey ? prospectByEmail.get(emailKey) : undefined;
            const isRegisteredClient = clientsIndex.isAlreadyClient({
                email: params.email,
                phone: params.phone,
                website: params.websiteUrl,
                name: params.name,
            });
            const effectiveOwnerId =
                linkedProspect?.commercialId ||
                (isRegisteredClient ? FOUNDER_MAROANN_COMMERCIAL_ID : null);
            const isMineOrAdmin =
                Boolean(effectiveOwnerId) &&
                (effectiveOwnerId === user.id || user.role === "admin");
            const ownerName = linkedProspect?.commercial?.commercialProfile
                ? `${linkedProspect.commercial.commercialProfile.prenom || ""} ${linkedProspect.commercial.commercialProfile.nom || ""}`.trim() ||
                  linkedProspect.commercial.email
                : linkedProspect?.commercial?.email ||
                  (isRegisteredClient ? FOUNDER_MAROANN_DISPLAY_NAME : null);

            hotCvcCompanies.push({
                ...params,
                crmStatus: effectiveOwnerId
                    ? isMineOrAdmin
                        ? "MY_PROSPECT"
                        : "LOCKED_OTHER"
                    : "AVAILABLE",
                prospectId: isMineOrAdmin ? linkedProspect?.id || null : null,
                prospectStage: linkedProspect?.status || (isRegisteredClient ? "DEJA_CLIENT" : null),
                lockedByName: !isMineOrAdmin && effectiveOwnerId ? ownerName : null,
            });
        };

        for (const row of emailClickRows) {
            const ai = aiByEmail.get(row.email);
            const fb = cvcBaseByEmail.get(row.email);
            pushCandidate({
                key: row.email,
                companyId: ai?.id || fb?.id || null,
                name: ai?.name || fb?.nomEntreprise || row.email.split("@")[1] || row.email,
                managerName: ai?.managerName || fb?.nomGerant || null,
                sector: ai?.sector || "Installateur Climatisation & CVC",
                email: row.email,
                phone: ai?.phone || fb?.telephone || null,
                city: ai?.city || fb?.ville || null,
                postalCode: ai?.postalCode || fb?.codePostal || null,
                countryCode: ai?.countryCode || "FR",
                websiteUrl: ai?.websiteUrl || fb?.siteWeb || null,
                googleRating: ai?.googleRating || fb?.noteGoogle || null,
                googleReviewsCount: ai?.googleReviewsCount || fb?.nombreAvis || 0,
                installedBrands: ai?.installedBrands || [],
                clicksCount: Math.max(row.clicksCount, ai?.videoClickCount || 1),
                lastClickedAt: row.lastClickedAt,
                lastCampaign: row.lastCampaign,
                lastButton: row.lastButton,
                lastTargetKey: row.lastTargetKey,
            });
        }

        for (const ai of aiCompanies) {
            const emailKey = (ai.email || "").trim().toLowerCase();
            pushCandidate({
                key: emailKey || ai.id,
                companyId: ai.id,
                name: ai.name,
                managerName: ai.managerName || null,
                sector: ai.sector || "Installateur Climatisation & CVC",
                email: ai.email || null,
                phone: ai.phone || null,
                city: ai.city || null,
                postalCode: ai.postalCode || null,
                countryCode: ai.countryCode || "FR",
                websiteUrl: ai.websiteUrl || null,
                googleRating: ai.googleRating || null,
                googleReviewsCount: ai.googleReviewsCount || 0,
                installedBrands: ai.installedBrands || [],
                clicksCount: ai.videoClickCount || 1,
                lastClickedAt: ai.videoClickedAt,
                lastCampaign: "cvc_1_video_pourquoi",
                lastButton: "video_pourquoi",
                lastTargetKey: "pourquoi",
            });
        }

        // Recent anonymous + identified CVC clicks stream (for real-time pulse)
        const recentCvcPulse = (await prisma.$queryRawUnsafe(`
            SELECT "id", "campaign", "button", "targetKey", "recipientEmail", "ipHash", "createdAt"
            FROM "EmailCampaignClick"
            WHERE "isBot" = FALSE
              AND "campaign" LIKE 'cvc_%'
            ORDER BY "createdAt" DESC
            LIMIT 40
        `)) as Array<any>;

        const globalCtrPercent =
            totalSentSoFar > 0
                ? Number(((totalUniqueClickers / totalSentSoFar) * 100).toFixed(2))
                : 0;

        return NextResponse.json({
            allowed: true,
            isAdmin: user.role === "admin",
            summary: {
                totalScheduledEmails: CVC_CAMPAIGNS.reduce((a, c) => a + c.recipientCount, 0),
                totalSentSoFar,
                totalHumanClicks,
                totalUniqueClickers,
                globalCtrPercent,
                totalVideoClicks,
                totalDemoClicks,
                totalInscriptionClicks,
                identifiedHotCompaniesCount: hotCvcCompanies.length,
            },
            campaigns,
            hotCvcCompanies,
            recentCvcPulse,
        });
    } catch (err: any) {
        console.error("[COMMERCIAL_CVC_CAMPAIGNS_GET]", err);
        return NextResponse.json(
            { message: err?.message || "Erreur serveur" },
            { status: 500 }
        );
    }
}

// POST (Admin uniquement) : Synchroniser des emails de cliqueurs CVC (ex. export statistiques Manageo mCampaign)
export async function POST(req: NextRequest) {
    const admin = await verifyAdmin();
    if (!admin) {
        return NextResponse.json({ message: "Réservé à l'administrateur" }, { status: 403 });
    }

    try {
        await ensureEmailTrackingTables();
        const body = await req.json();
        const campaign = String(body.campaign || "cvc_1_video_pourquoi").slice(0, 80);
        const items: Array<{
            email: string;
            button?: string;
            targetKey?: string;
            clickedAt?: string;
            clicksCount?: number;
        }> = Array.isArray(body.clickers) ? body.clickers : [];

        let imported = 0;
        let matchedCompanies = 0;

        for (const item of items) {
            const cleanEmail = String(item.email || "")
                .trim()
                .toLowerCase();
            if (!cleanEmail || !cleanEmail.includes("@")) continue;

            const button = String(item.button || "cta_haut_1").slice(0, 80);
            const targetKey = String(item.targetKey || "pourquoi").slice(0, 60);
            const clickedDate = item.clickedAt ? new Date(item.clickedAt) : new Date();
            const safeDate = isNaN(clickedDate.getTime()) ? new Date() : clickedDate;

            // Avoid duplicate sync row for same email + campaign + button
            const exists = (await prisma.$queryRawUnsafe(
                `
                SELECT "id" FROM "EmailCampaignClick"
                WHERE LOWER("recipientEmail") = $1 AND "campaign" = $2
                LIMIT 1
                `,
                cleanEmail,
                campaign
            )) as Array<{ id: string }>;

            if (exists.length === 0) {
                const id = `mc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
                await prisma.$executeRawUnsafe(
                    `
                    INSERT INTO "EmailCampaignClick"
                        ("id", "campaign", "button", "targetKey", "destinationUrl", "recipientEmail", "ipHash", "userAgent", "isBot", "createdAt")
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE, $9)
                    `,
                    id,
                    campaign,
                    button,
                    targetKey,
                    "https://www.gainable.fr/pourquoi-gainable",
                    cleanEmail,
                    hashVisitorIp(`mc_${cleanEmail}`),
                    "Manageo-mCampaign-Verified-Clicker",
                    safeDate
                );
                imported++;
            }

            // Update AiSalesCompany hot click counter
            const comp = await prisma.aiSalesCompany.findFirst({
                where: { email: { equals: cleanEmail, mode: "insensitive" } },
                select: { id: true, videoClickCount: true },
            });
            if (comp) {
                matchedCompanies++;
                await prisma.aiSalesCompany.update({
                    where: { id: comp.id },
                    data: {
                        videoClickedAt: safeDate,
                        videoClickCount: Math.max(comp.videoClickCount || 0, item.clicksCount || 1),
                    },
                });
            }
        }

        return NextResponse.json({
            success: true,
            submitted: items.length,
            imported,
            matchedCompanies,
        });
    } catch (err: any) {
        console.error("[COMMERCIAL_CVC_CAMPAIGNS_SYNC_POST]", err);
        return NextResponse.json(
            { message: err?.message || "Erreur synchronisation cliqueurs" },
            { status: 500 }
        );
    }
}
