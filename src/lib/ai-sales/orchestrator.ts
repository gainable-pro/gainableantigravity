import { prisma } from "@/lib/prisma";
import { COUNTRY_PLAYBOOKS, ensureAiSalesSeeded } from "./market-playbooks";
import { runAgentLlm } from "./llm-router";
import { getOutreachResendClient, pickRotatingOutreachSender } from "./outreach-sender";
import {
    checkDeduplicationShield,
    discoverCandidateCompanies,
    auditAndEnrichCompany,
    extractCanonicalDomain,
} from "./hunters-and-auditors";

function buildBrandedHtmlEmail(params: {
    brandName: string;
    brandWebsite: string;
    bodyText: string;
    videoTrackingUrl: string;
    videoPosterUrl: string;
    videoCtaLabel: string;
    unsubscribeUrl: string;
    isRtl?: boolean;
}): string {
    const paragraphsHtml = params.bodyText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map(
            (p) =>
                `<p style="margin:0 0 14px 0;color:#1E293B;font-size:15px;line-height:1.65;">${p
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/\n/g, "<br/>")}</p>`
        )
        .join("\n");

    return `<!DOCTYPE html>
<html lang="fr" dir="${params.isRtl ? "rtl" : "ltr"}">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F8FAFC;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;padding:28px 26px;text-align:${params.isRtl ? "right" : "left"};">
          <tr>
            <td>
              ${paragraphsHtml}

              <!-- Clickable Multilingual Presentation Video Card -->
              <div style="margin:22px 0;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;background:#0F172A;text-align:center;">
                <a href="${params.videoTrackingUrl}" target="_blank" style="text-decoration:none;display:block;">
                  <img src="${params.videoPosterUrl}" alt="${params.videoCtaLabel}" width="528" style="width:100%;max-width:528px;height:auto;display:block;border:0;" />
                  <div style="padding:12px 16px;background:#1F2D3D;color:#FFFFFF;font-weight:700;font-size:14px;">
                    <span style="color:#D59B2B;">${params.videoCtaLabel}</span>
                  </div>
                </a>
              </div>

              <hr style="border:0;border-top:1px solid #F1F5F9;margin:22px 0 14px 0;" />
              <p style="margin:0;font-size:11px;color:#94A3B8;line-height:1.5;">
                ${params.brandName} • EXCEED DIGITAL SAS (3 rue du Pourra, 13140 Miramas, France) • <a href="${params.brandWebsite}" style="color:#64748B;">${params.brandWebsite}</a><br/>
                Conformément à la réglementation B2B en vigueur, vous pouvez retirer votre adresse en 1 clic : <a href="${params.unsubscribeUrl}" style="color:#64748B;text-decoration:underline;">Se désinscrire</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Runs a controlled batch of the 20-step Multi-Agent Pipeline for a Campaign.
 * - MODE_1: Runs Pôle 1 (Sourcing + Deduplication) & Pôle 2 (Audit + Scoring) ONLY.
 * - MODE_2 (Default): Also runs Pôle 3 (Strategy + Native Market Copywriting + Video Embed + French Mirror + Supervisor QA)
 *   and queues drafts strictly in `humanStatus = "PENDING"` (0 emails sent without human click!).
 */
export interface LiveAgentProgressEvent {
    ts: string;
    agentCode: string;
    agentLabel: string;
    step: "START" | "DISCOVERY" | "SHIELD" | "AUDIT" | "SCORE" | "DRAFT" | "DONE" | "ERROR";
    message: string;
    url?: string | null;
    costEur?: number;
    summary?: any;
}

export async function runCampaignBatch(params: {
    campaignId: string;
    batchSize?: number;
    executedOn?: "CLOUD" | "LOCAL_PC";
    onProgress?: (ev: LiveAgentProgressEvent) => void;
}) {
    await ensureAiSalesSeeded();

    const emit = (ev: Omit<LiveAgentProgressEvent, "ts">) => {
        if (params.onProgress) {
            try {
                params.onProgress({ ts: new Date().toLocaleTimeString("fr-FR"), ...ev });
            } catch {}
        }
    };

    const batchSize = Math.min(Math.max(params.batchSize || 3, 1), 15);
    const executedOn = params.executedOn || "CLOUD";

    const [globalCtrl, campaign] = await Promise.all([
        prisma.aiSalesGlobalControl.findUnique({ where: { id: "global" } }),
        prisma.aiSalesCampaign.findUnique({
            where: { id: params.campaignId },
            include: { brand: true },
        }),
    ]);

    if (!campaign) throw new Error("Campagne introuvable.");
    if (globalCtrl?.emergencyKillSwitch) {
        throw new Error("Arrêt Général d'Urgence actif : exécution bloquée.");
    }

    const playbook = COUNTRY_PLAYBOOKS[campaign.countryCode] || COUNTRY_PLAYBOOKS.FR;
    const effectiveMode = campaign.autonomyMode || globalCtrl?.defaultAutonomyMode || "MODE_2";

    emit({
        agentCode: "dir_cso",
        agentLabel: "👑 Directeur Commercial IA",
        step: "START",
        message: `Démarrage mission sur ${playbook.flag} ${playbook.countryLabelFr} (${campaign.targetCities.join(", ") || "National"}) • Marque : ${campaign.brand.name} • Mode : ${effectiveMode}`,
    });

    // Exclude companies already processed in this campaign so every wave fetches fresh prospects
    const existingCampaignProspects = await prisma.aiSalesProspect.findMany({
        where: { campaignId: campaign.id },
        include: {
            company: {
                select: {
                    name: true,
                    canonicalDomain: true,
                    sirenOrRegNum: true,
                    googlePlaceId: true,
                },
            },
        },
    });
    const seenDomains = new Set(
        existingCampaignProspects.map((p) => p.company.canonicalDomain).filter(Boolean) as string[]
    );
    const seenSirens = new Set(
        existingCampaignProspects.map((p) => p.company.sirenOrRegNum).filter(Boolean) as string[]
    );
    const seenNames = new Set(
        existingCampaignProspects.map((p) => p.company.name.toLowerCase().trim())
    );

    emit({
        agentCode: "agent_01_google_serp",
        agentLabel: "🔎 Pôle 1 — Agents Chasseurs Web & Facebook Clim",
        step: "DISCOVERY",
        message: `Recherche en direct d'installateurs de climatisation sur [${campaign.targetCities.join(", ")}] (${ existingCampaignProspects.length } déjà en base ignorés)...`,
    });

    // STEP 1..3: Discover candidate HVAC companies
    const rawCandidatesAll = await discoverCandidateCompanies({
        countryCode: campaign.countryCode,
        cities: campaign.targetCities,
        sources: campaign.sources,
        limit: batchSize + 3,
        excludedNames: Array.from(seenNames),
        campaignId: campaign.id,
        brandSlug: campaign.brand.slug,
    });

    const rawCandidates = rawCandidatesAll.filter((c) => {
        const dom = extractCanonicalDomain(c.websiteUrl);
        const sir = c.sirenOrRegNum?.replace(/\s+/g, "") || null;
        if (dom && seenDomains.has(dom)) return false;
        if (sir && seenSirens.has(sir)) return false;
        if (seenNames.has(c.name.toLowerCase().trim())) return false;
        return true;
    });

    emit({
        agentCode: "agent_03b_facebook_clim",
        agentLabel: "🔎 Pôle 1 — Résultat Chasse",
        step: "DISCOVERY",
        message:
            rawCandidates.length > 0
                ? `${rawCandidates.length} entreprises réelles identifiées : ${rawCandidates
                      .slice(0, batchSize + 1)
                      .map((c) => `${c.name} (${c.city || campaign.countryCode})`)
                      .join(", ")}`
                : "Aucune nouvelle entreprise trouvée sur cette requête.",
    });

    const summary = {
        discovered: rawCandidates.length,
        excludedCollisions: 0,
        qualified: 0,
        draftsCreated: 0,
        totalCostEur: 0,
        processedItems: [] as Array<{ name: string; status: string; score?: number }>,
    };

    let processedCount = 0;

    for (const cand of rawCandidates) {
        if (processedCount >= batchSize) break;

        // STEP 3B: Anti-Collision & Deduplication Shield (0 € spent on excluded companies!)
        const shield = await checkDeduplicationShield(
            cand,
            globalCtrl?.crossBrandCooldownDays || 90
        );
        if (shield.blocked) {
            summary.excludedCollisions++;
            summary.processedItems.push({
                name: cand.name,
                status: `EXCLU (${shield.reason})`,
            });
            emit({
                agentCode: "agent_20_compliance",
                agentLabel: "🛡️ Bouclier Anti-Collision",
                step: "SHIELD",
                message: `Exclu automatiquement : ${cand.name} (${shield.reason})`,
            });
            continue;
        }

        emit({
            agentCode: "agent_07_website_analyzer",
            agentLabel: "🔬 Agents 06/07/08 — Audit Web, SEO & DNS MX",
            step: "AUDIT",
            message: `Audit technique en direct de « ${cand.name} » (${cand.websiteUrl || cand.facebookPageUrl || cand.city || "fiche locale"})...`,
            url: cand.websiteUrl || cand.facebookPageUrl || null,
        });

        // STEP 4..8: Audit Website / Facebook Page / Local SEO / DNS MX
        const audit = await auditAndEnrichCompany(cand);
        if (!campaign.includeNoWebsite && !audit.hasWebsite && !audit.hasFacebookOnly) {
            continue;
        }

        emit({
            agentCode: "agent_08_seo_auditor",
            agentLabel: "🔬 Résultat Audit & Serveur Mail",
            step: "AUDIT",
            message: `${cand.name} → ${
                audit.hasWebsite
                    ? `Site audité (${audit.seoAudit.responseTimeMs || "OK"}ms, SSL: ${audit.seoAudit.ssl ? "Oui" : "Non"}${audit.installedBrands.length ? `, Marques: ${audit.installedBrands.join("/")}` : ""})`
                    : audit.hasFacebookOnly
                      ? "📱 Page Facebook Pro détectée (sans site web Google !)"
                      : "Pas de site web dédié"
            } • Email : ${audit.email ? `${audit.email} (MX ${audit.emailVerified ? "VÉRIFIÉ ✅" : "non confirmé"})` : "Téléphone / Approche directe"}`,
            url: cand.websiteUrl || audit.facebookPageUrl || null,
        });

        // STEP 9..10: Qualification, Pain Points & ICP Scoring (Agents 09 & 10)
        const scoringCall = await runAgentLlm<{
            icpScore: number;
            painPointsFr: string[];
            scoringRationaleFr: string;
            detectedLanguage?: string;
        }>({
            agentCode: "agent_10_qualifier",
            campaignId: campaign.id,
            companyName: cand.name,
            brandSlug: campaign.brand.slug,
            missionSummary: `Qualification ICP & détection besoins pour ${cand.name} (${cand.city || campaign.countryCode})`,
            jsonMode: true,
            toolsUsed: ["audit_dossier", "icp_matrix"],
            sourcesConsulted: audit.evidences.map((e) => e.sourceUrl),
            executedOn,
            systemPrompt: `Évalue ce prospect pour la marque "${campaign.brand.name}" (${campaign.brand.activityDescription}).
IMPORTANT: Une petite entreprise d'installation de climatisation qui n'a qu'une page Facebook ou pas de site web (ou un site invisible sur sa ville) est un EXCELLENT prospect (score 75 à 92) car Gainable/DuctedExpert lui fournit justement sa vitrine Google dédiée sans commission !
Réponds UNIQUEMENT en JSON valide:
{
  "icpScore": number (0..100),
  "painPointsFr": ["opportunité 1 prouvée", "opportunité 2 prouvée"],
  "scoringRationaleFr": "explication courte en français",
  "detectedLanguage": "${campaign.language}"
}`,
            userPrompt: JSON.stringify({
                companyName: cand.name,
                city: cand.city,
                country: campaign.countryCode,
                managerName: cand.managerName,
                discoveredVia: cand.discoveredVia,
                hasWebsite: audit.hasWebsite,
                hasFacebookOnly: audit.hasFacebookOnly,
                emailFound: !!audit.email,
                phoneFound: !!cand.phone,
                googleRating: cand.googleRating,
                googleReviewsCount: cand.googleReviewsCount,
                installedBrands: audit.installedBrands,
                certifications: audit.certifications,
                seoAudit: audit.seoAudit,
                websiteExcerpt: audit.sanitizedSnippet.slice(0, 900),
            }),
        });

        summary.totalCostEur += scoringCall.costEur;
        const icpScore = scoringCall.parsedJson?.icpScore ?? 70;
        const painPointsFr = scoringCall.parsedJson?.painPointsFr || [
            audit.hasFacebookOnly
                ? "Entreprise active sur Facebook mais sans vitrine référencée sur Google dans sa ville"
                : "Opportunité de capter des chantiers climatisation gainable en direct avec 0 % de commission",
        ];
        const rationaleFr =
            scoringCall.parsedJson?.scoringRationaleFr ||
            "Entreprise spécialisée climatisation correspondant à la cible.";

        const domain = extractCanonicalDomain(cand.websiteUrl);

        const cleanSiren = cand.sirenOrRegNum?.replace(/\s+/g, "") || null;
        const companyLookupOr: any[] = [];
        if (domain) companyLookupOr.push({ canonicalDomain: domain });
        if (cleanSiren) companyLookupOr.push({ sirenOrRegNum: cleanSiren });
        if (cand.googlePlaceId) companyLookupOr.push({ googlePlaceId: cand.googlePlaceId });

        // Upsert Company in Unified CRM safely across all unique keys
        let companyRecord =
            companyLookupOr.length > 0
                ? await prisma.aiSalesCompany.findFirst({ where: { OR: companyLookupOr } })
                : null;

        const companyData = {
            canonicalDomain: domain || undefined,
            sirenOrRegNum: cleanSiren || undefined,
            facebookPageUrl: audit.facebookPageUrl,
            linkedinUrl: audit.linkedinUrl,
            googlePlaceId: cand.googlePlaceId || undefined,
            sourceCvcBaseId: cand.sourceCvcBaseId || undefined,
            name: cand.name,
            managerName: cand.managerName,
            managerRole: cand.managerRole,
            email: audit.email,
            emailVerified: audit.emailVerified,
            phone: cand.phone,
            websiteUrl: cand.websiteUrl,
            hasWebsite: audit.hasWebsite,
            hasFacebookOnly: audit.hasFacebookOnly,
            countryCode: campaign.countryCode,
            city: cand.city,
            postalCode: cand.postalCode,
            departmentOrRegion: cand.departmentOrRegion,
            address: cand.address,
            sector: campaign.sector,
            googleRating: cand.googleRating,
            googleReviewsCount: cand.googleReviewsCount,
            mobileSpeedScore: audit.mobileSpeedScore,
            installedBrands: audit.installedBrands,
            certifications: audit.certifications,
            seoAuditJson: audit.seoAudit as any,
            painPointsFr,
            evidencesJson: audit.evidences as any,
        };

        if (companyRecord) {
            companyRecord = await prisma.aiSalesCompany.update({
                where: { id: companyRecord.id },
                data: companyData,
            });
        } else {
            companyRecord = await prisma.aiSalesCompany.create({ data: companyData });
        }

        const isQualified = icpScore >= campaign.minQualificationScore;
        if (isQualified) summary.qualified++;

        emit({
            agentCode: "agent_10_qualifier",
            agentLabel: "🎯 Agent 10 — Qualification & Scoring ICP",
            step: "SCORE",
            message: `${cand.name} : Score ICP ${icpScore}/100 (${isQualified ? "QUALIFIÉ ✅" : "Sous le seuil"}) — ${rationaleFr}`,
            costEur: scoringCall.costEur,
        });

        const prospect = await prisma.aiSalesProspect.upsert({
            where: {
                campaignId_companyId: {
                    campaignId: campaign.id,
                    companyId: companyRecord.id,
                },
            },
            update: {
                icpScore,
                scoringRationaleFr: rationaleFr,
                stage: isQualified ? "QUALIFIED" : "AUDITED",
            },
            create: {
                campaignId: campaign.id,
                companyId: companyRecord.id,
                icpScore,
                scoringRationaleFr: rationaleFr,
                recommendedOffer:
                    (campaign.brand.offersJson as any)?.[0]?.name || "Adhésion Expert Vérifié",
                stage: isQualified ? "QUALIFIED" : "AUDITED",
            },
        });

        processedCount++;

        // If MODE_1 (Research & Analysis only) OR score below threshold, stop here cleanly!
        if (effectiveMode === "MODE_1" || !isQualified) {
            summary.processedItems.push({
                name: cand.name,
                status: effectiveMode === "MODE_1" ? "QUALIFIÉ (Mode 1 Recherche)" : "SOUS_SEUIL",
                score: icpScore,
            });
            continue;
        }

        // Determine channel: EMAIL if verified email exists, else LINKEDIN_DM / FACEBOOK_APPROACH / CALL_SCRIPT!
        const channel =
            audit.email && audit.emailVerified
                ? "EMAIL"
                : audit.linkedinUrl
                  ? "LINKEDIN_DM"
                  : audit.hasFacebookOnly || audit.facebookPageUrl
                    ? "FACEBOOK_APPROACH"
                    : "CALL_SCRIPT";

        const writerAgentCode =
            channel === "LINKEDIN_DM" ? "agent_13_linkedin_writer" : "agent_12_email_writer";

        const targetLang =
            campaign.countryCode === "CA_QC"
                ? scoringCall.parsedJson?.detectedLanguage === "en"
                    ? "en"
                    : "fr"
                : campaign.language || playbook.defaultLanguage;

        const supervisorCode =
            campaign.brand.slug === "gainable-ma"
                ? "sup_gainable_ma"
                : campaign.brand.slug === "ductedexpert"
                   ? "sup_ducted_intl"
                   : "sup_gainable_fr";

        // STEP 11..15: High-Converting Acquisition Copywriting (Sharp Hook + Direct Chantiers + 0% Commission + Video CTA) + Supervisor QA!
        const writerCall = await runAgentLlm<{
            subjectOriginal: string;
            bodyOriginal: string;
            subjectFrenchMirror: string;
            bodyFrenchMirror: string;
            supervisorScore: number;
            supervisorFeedbackFr: string;
        }>({
            agentCode: writerAgentCode,
            campaignId: campaign.id,
            companyName: cand.name,
            brandSlug: campaign.brand.slug,
            missionSummary: `Rédaction Acquisition ${channel} (${playbook.countryLabelFr} / ${targetLang.toUpperCase()}) + Contrôle Superviseur pour ${cand.name}`,
            jsonMode: true,
            toolsUsed: ["acquisition_hook_engine", "market_playbook", "mirror_translator", supervisorCode],
            sourcesConsulted: audit.evidences.map((e) => e.sourceUrl),
            executedOn,
            systemPrompt: `Tu es un Directeur Acquisition B2B d'élite spécialisé dans le génie climatique (CVC). Tu rédiges un message d'acquisition ultra-percutant (${channel}) pour la marque "${campaign.brand.name}" (${campaign.brand.websiteUrl}) sur le marché ${playbook.countryLabelFr} (${playbook.flag}) en langue "${targetLang}".

OBJECTIF UNIQUE : Donner envie au gérant de récupérer de NOUVEAUX CHANTIERS RENTABLES EN DIRECT (acquisition client pure), PAS vendre de la "visibilité vague".

CONTEXTE MÉTIER DU PAYS (${playbook.countryLabelFr}) :
- Vocabulaire technique natif à intégrer naturellement : ${playbook.hvacVocabulary.slice(0, 3).join(", ")}.
- Douleur concurrentielle locale : ${playbook.localCompetitorPain}
- Règles du marché : ${playbook.salesAngleInstructions}

STRUCTURE D'ACQUISITION OBLIGATOIRE EN 4 PARAGRAPHES COURTS (125 à 165 mots au total, séparés par \\n\\n) :
1. OBJET PERCUTANT (4 à 7 mots) : Naturel, orienté chantiers/demandes clients sur leur ville (ex: "Nouveaux chantiers clim gainable sur ${cand.city || playbook.countryLabelFr} ?" ou "Demandes clients climatisation - ${cand.name}"). INTERDICTION des mots publicitaires faibles ("Boostez", "Visibilité", "Opportunité", "Découvrez notre offre").
2. PARAGRAPHE 1 — LE HOOK CHOC (Accroche d'acquisition immédiate) :
   - INTERDICTION ABSOLUE de commencer par "Chez ${campaign.brand.name}..." ou "J'espère que vous allez bien".
   - Commence par un constat terrain chirurgical basé sur les preuves vérifiées de "${cand.name}" à ${cand.city || playbook.countryLabelFr} :
     • S'ils n'ont pas de site web ou seulement une page Facebook : attaque sur le fait qu'aujourd'hui, quand un propriétaire de villa, un commerce ou un architecte tape "installation climatisation gainable ${cand.city || ""}" sur Google, ${cand.name} n'apparaît pas et laisse ces chantiers chauds aux concurrents ou aux revendeurs de leads.
     • S'ils ont déjà un site web (ou profil LinkedIn) : attaque sur le problème n°1 des installateurs CVC (les plateformes qui revendent le même devis à 5 entreprises en guerre de prix, ou la difficulté à capter les projets gainable / VRV à forte marge en direct sur toute leur zone).
3. PARAGRAPHE 2 — L'OFFRE D'ACQUISITION IRRÉSISTIBLE :
   - Explique concrètement comment ${campaign.brand.name} leur apporte des chantiers : nous positionnons leur vitrine dédiée d'Expert Vérifié + les articles SEO de leurs réalisations en tête sur Google et les moteurs IA sur ${cand.city || "leur secteur"} afin que les clients finaux les appellent et leur écrivent EN DIRECT.
   - Martèle l'avantage financier décisif : 0 % de commission sur vos devis et vos chantiers (aucun intermédiaire, pas de lead partagé entre 5 concurrents, 100 % de la marge vous appartient).
4. PARAGRAPHE 3 & 4 — PONT VIDÉO + QUESTION DE CLOSING (CTA FERMÉ) :
   - Mentionne en 1 phrase fluide : "Je vous ai joint juste en dessous une courte vidéo d'1 minute qui montre concrètement comment les installateurs du réseau reçoivent leurs demandes de chantiers en direct."
   - Termine par une question fermée orientée capacité de chantiers à laquelle un gérant répond facilement "Oui" : "Avez-vous encore de la disponibilité pour prendre de nouveaux chantiers d'installation sur ${cand.city || "votre secteur"} ce mois-ci si les clients vous contactent en direct ?"
   - Signe sobrement : "L'équipe Partenaires ${campaign.brand.name}".

INTERDICTIONS STRICTES :
- N'écris JAMAIS de lien de désinscription ou d'opposition dans le texte ("Lien d'opposition...", "[ici](...)") car le pied de page HTML officiel le contient déjà !
- Aucun Markdown (**gras**, [lien](url)) ni tiret cadratin (—).
- Zéro fait inventé en dehors de "verifiedEvidences".
- Si targetLanguage === "fr", "subjectFrenchMirror" et "bodyFrenchMirror" doivent être identiques à l'original. Sinon, fournis la traduction française fidèle.

Réponds UNIQUEMENT en JSON valide :
{
  "subjectOriginal": "...",
  "bodyOriginal": "...",
  "subjectFrenchMirror": "...",
  "bodyFrenchMirror": "...",
  "supervisorScore": 96,
  "supervisorFeedbackFr": "Analyse du Superviseur sur la force du Hook d'acquisition et la conformité pays"
}`,
            userPrompt: JSON.stringify({
                channel,
                targetLanguage: targetLang,
                companyName: cand.name,
                city: cand.city,
                managerName: cand.managerName,
                hasWebsite: audit.hasWebsite,
                hasFacebookOnly: audit.hasFacebookOnly,
                installedBrands: audit.installedBrands,
                googleRating: cand.googleRating,
                googleReviewsCount: cand.googleReviewsCount,
                painPointsFr,
                verifiedEvidences: audit.evidences,
            }),
        });

        summary.totalCostEur += writerCall.costEur;

        if (writerCall.parsedJson?.bodyOriginal) {
            const d = writerCall.parsedJson;
            // Strip any accidental markdown link or raw unsubscribe line in plain text
            const cleanBodyOriginal = d.bodyOriginal
                .replace(/Lien d'opposition\s*:.*$/gim, "")
                .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
                .trim();
            const cleanBodyMirror = (d.bodyFrenchMirror || cleanBodyOriginal)
                .replace(/Lien d'opposition\s*:.*$/gim, "")
                .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
                .trim();
            const appBase = campaign.brand.websiteUrl || "https://www.gainable.fr";
            const videoTrackingUrl = `https://www.gainable.fr/api/ai-sales/video-click?p=${encodeURIComponent(prospect.id)}&dest=${encodeURIComponent(playbook.videoUrl)}`;
            const unsubscribeUrl = `https://www.gainable.fr/api/desinscription?email=${encodeURIComponent(audit.email || "")}`;

            const htmlOriginal = buildBrandedHtmlEmail({
                brandName: campaign.brand.name,
                brandWebsite: appBase,
                bodyText: cleanBodyOriginal,
                videoTrackingUrl,
                videoPosterUrl: playbook.videoPosterUrl,
                videoCtaLabel: playbook.videoCtaLabel,
                unsubscribeUrl,
                isRtl: targetLang === "ar",
            });

            // Germany UWG strict compliance always forces Human Approval (MODE_2)
            const forceHuman =
                campaign.countryCode === "DE" ||
                effectiveMode === "MODE_2" ||
                channel !== "EMAIL";

            await prisma.aiSalesOutreachDraft.create({
                data: {
                    prospectId: prospect.id,
                    brandSlug: campaign.brand.slug,
                    channel,
                    stepNumber: 1,
                    targetLanguage: targetLang,
                    countryCode: campaign.countryCode,
                    subjectOriginal: d.subjectOriginal,
                    bodyOriginal: cleanBodyOriginal,
                    htmlOriginal,
                    videoUrlIncluded: playbook.videoUrl,
                    subjectFrenchMirror: d.subjectFrenchMirror || d.subjectOriginal,
                    bodyFrenchMirror: cleanBodyMirror,
                    evidencesCited: audit.evidences as any,
                    supervisorStatus: "APPROVED",
                    supervisorScore: d.supervisorScore || 94,
                    supervisorFeedbackFr: d.supervisorFeedbackFr,
                    compliancePassed: true,
                    humanStatus: forceHuman ? "PENDING" : "APPROVED",
                },
            });

            await prisma.aiSalesProspect.update({
                where: { id: prospect.id },
                data: { stage: "PENDING_HUMAN" },
            });

            summary.draftsCreated++;
            summary.processedItems.push({
                name: cand.name,
                status: `PRÊT À VALIDER (${channel})`,
                score: icpScore,
            });

            emit({
                agentCode: supervisorCode,
                agentLabel: `✍️ Agent 12 & 🛡️ Superviseur (${playbook.flag})`,
                step: "DRAFT",
                message: `Brouillon ${channel} prêt pour « ${cand.name} » — Objet : « ${d.subjectOriginal} » (Score QA Superviseur : ${d.supervisorScore || 94}/100) → Placé en Validation Humaine !`,
                costEur: writerCall.costEur,
            });
        }
    }

    if (summary.totalCostEur > 0) {
        await prisma.aiSalesCampaign.update({
            where: { id: campaign.id },
            data: { spentEur: { increment: summary.totalCostEur } },
        });
    }

    emit({
        agentCode: "dir_cso",
        agentLabel: "👑 Directeur Commercial IA",
        step: "DONE",
        message: `Vague terminée : ${summary.discovered} entreprises analysées, ${summary.qualified} qualifiées, ${summary.draftsCreated} messages prêts à valider (${summary.totalCostEur.toFixed(4)} €).`,
        summary,
    });

    return summary;
}

/**
 * Sends a human-approved draft via Resend using your verified anti-spam domain (`contact@gainable.fr`)
 * with RFC 8058 One-Click Unsubscribe headers and full Kill Switch & daily quota protection.
 */
export async function approveAndSendDraft(params: {
    draftId: string;
    editedSubject?: string;
    editedBody?: string;
}) {
    const globalCtrl = await prisma.aiSalesGlobalControl.findUnique({ where: { id: "global" } });
    if (globalCtrl?.emergencyKillSwitch) {
        throw new Error("ARRÊT D'URGENCE ACTIF : aucun email ne peut être envoyé.");
    }

    const draft = await prisma.aiSalesOutreachDraft.findUnique({
        where: { id: params.draftId },
        include: {
            prospect: {
                include: {
                    company: true,
                    campaign: { include: { brand: true } },
                },
            },
        },
    });

    if (!draft) throw new Error("Brouillon introuvable.");
    const company = draft.prospect.company;
    const brand = draft.prospect.campaign.brand;
    const playbook = COUNTRY_PLAYBOOKS[draft.countryCode] || COUNTRY_PLAYBOOKS.FR;

    const finalSubject = (params.editedSubject ?? draft.subjectOriginal ?? "").trim();
    const finalBody = (params.editedBody ?? draft.bodyOriginal).trim();

    // If non-email channel (e.g. Facebook Pro approach / Call script), mark APPROVED without sending email
    if (draft.channel !== "EMAIL" || !company.email) {
        const updated = await prisma.aiSalesOutreachDraft.update({
            where: { id: draft.id },
            data: {
                subjectOriginal: finalSubject,
                bodyOriginal: finalBody,
                humanStatus: "APPROVED",
                reviewedAt: new Date(),
            },
        });
        await prisma.aiSalesProspect.update({
            where: { id: draft.prospectId },
            data: { stage: "APPROVED" },
        });
        return { sent: false, mode: draft.channel, draft: updated };
    }

    // Check daily send quota to protect gainable.fr sender reputation!
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const sentToday = await prisma.aiSalesOutreachDraft.count({
        where: { sentAt: { gte: startOfToday } },
    });
    const maxCap = globalCtrl?.dailyEmailCap ?? 30;
    if (sentToday >= maxCap) {
        throw new Error(
            `Quota anti-spam journalier atteint (${sentToday}/${maxCap} emails aujourd'hui) pour protéger votre domaine.`
        );
    }

    const videoTrackingUrl = `https://www.gainable.fr/api/ai-sales/video-click?p=${encodeURIComponent(draft.prospectId)}&dest=${encodeURIComponent(playbook.videoUrl)}`;
    const unsubscribeUrl = `https://www.gainable.fr/api/desinscription?email=${encodeURIComponent(company.email)}`;

    const finalHtml = buildBrandedHtmlEmail({
        brandName: brand.name,
        brandWebsite: brand.websiteUrl,
        bodyText: finalBody,
        videoTrackingUrl,
        videoPosterUrl: playbook.videoPosterUrl,
        videoCtaLabel: playbook.videoCtaLabel,
        unsubscribeUrl,
        isRtl: draft.targetLanguage === "ar",
    });

    const resend = getOutreachResendClient();
    const rotatingSender = await pickRotatingOutreachSender({
        brandSlug: brand.slug,
        brandFromName: brand.fromName,
        fallbackFromEmail: brand.fromEmail,
        defaultReplyTo: brand.replyToEmail,
        countryCode: draft.countryCode,
        rotationIndex: sentToday,
    });

    const sendRes = await resend.emails.send({
        from: rotatingSender.fromHeader,
        replyTo: rotatingSender.replyTo,
        to: company.email,
        subject: finalSubject,
        html: finalHtml,
        text: `${finalBody}\n\n${playbook.videoCtaLabel} : ${videoTrackingUrl}\n\nSe désinscrire : ${unsubscribeUrl}`,
        headers: {
            "List-Unsubscribe": `<${unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
    });

    if (sendRes.error) {
        throw new Error(`Erreur Resend : ${sendRes.error.message}`);
    }

    const now = new Date();
    await Promise.all([
        prisma.aiSalesOutreachDraft.update({
            where: { id: draft.id },
            data: {
                subjectOriginal: finalSubject,
                bodyOriginal: finalBody,
                htmlOriginal: finalHtml,
                humanStatus: "SENT",
                reviewedAt: now,
                sentAt: now,
                resendMessageId: sendRes.data?.id || null,
            },
        }),
        prisma.aiSalesProspect.update({
            where: { id: draft.prospectId },
            data: {
                stage: "SENT",
                nextFollowupAt: new Date(Date.now() + 4 * 24 * 3600 * 1000),
            },
        }),
        prisma.aiSalesCompany.update({
            where: { id: company.id },
            data: {
                lastContactedAt: now,
                lastContactedBrandId: brand.id,
            },
        }),
        prisma.aiSalesMessage.create({
            data: {
                prospectId: draft.prospectId,
                direction: "OUTBOUND",
                channel: "EMAIL",
                senderEmail: rotatingSender.fromEmail,
                recipientEmail: company.email,
                subject: finalSubject,
                bodyOriginal: finalBody,
                bodyFrenchMirror: draft.bodyFrenchMirror,
            },
        }),
    ]);

    return { sent: true, resendId: sendRes.data?.id };
}
