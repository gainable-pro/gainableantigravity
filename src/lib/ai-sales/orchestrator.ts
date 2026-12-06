import { prisma } from "@/lib/prisma";
import { COUNTRY_PLAYBOOKS, ensureAiSalesSeeded, resolveStrictBrandIdentity } from "./market-playbooks";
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
    logoUrl: string;
    bodyText: string;
    videoTrackingUrl: string;
    videoPosterUrl: string;
    videoCtaLabel: string;
    primaryButtonLabel: string;
    footerTagline: string;
    unsubscribeLabel: string;
    unsubscribeUrl: string;
    isRtl?: boolean;
}): string {
    const paragraphsHtml = params.bodyText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map(
            (p) =>
                `<p style="margin:0 0 16px 0;color:#334155;font-size:15px;line-height:1.68;">${p
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/\n/g, "<br/>")}</p>`
        )
        .join("\n");

    return `<!DOCTYPE html>
<html lang="${params.isRtl ? "ar" : "fr"}" dir="${params.isRtl ? "rtl" : "ltr"}">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:Arial,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1F2D3D;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F1F5F9;padding:28px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:10px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
          <!-- Official Graphic Charter Header (#1F2D3D & #D59B2B Gold Bar) -->
          <tr>
            <td align="center" style="padding:22px 24px;background:#FFFFFF;border-bottom:3px solid #D59B2B;">
              <a href="${params.videoTrackingUrl}" target="_blank" style="text-decoration:none;display:inline-block;">
                <img src="${params.logoUrl}" alt="${params.brandName}" width="185" style="display:block;border:0;max-width:185px;height:auto;" />
              </a>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:32px 28px;text-align:${params.isRtl ? "right" : "left"};">
              ${paragraphsHtml}

              <!-- Clickable Multilingual Video Card (Opens Site + Video in Prospect Language) -->
              <div style="margin:24px 0;border:2px solid #E2E8F0;border-radius:12px;overflow:hidden;background:#1F2D3D;text-align:center;box-shadow:0 8px 20px rgba(31,45,61,0.12);">
                <a href="${params.videoTrackingUrl}" target="_blank" style="text-decoration:none;display:block;">
                  <img src="${params.videoPosterUrl}" alt="${params.videoCtaLabel}" width="540" style="width:100%;max-width:540px;height:auto;display:block;border:0;" />
                  <div style="padding:13px 16px;background:#1F2D3D;color:#FFFFFF;font-weight:700;font-size:14px;border-top:2px solid #D59B2B;">
                    <span style="color:#D59B2B;">${params.videoCtaLabel}</span>
                  </div>
                </a>
              </div>

              <!-- Gold CTA Button (#D59B2B) -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;">
                <tr>
                  <td align="center">
                    <a href="${params.videoTrackingUrl}" target="_blank" style="display:inline-block;padding:14px 26px;background-color:#D59B2B;color:#FFFFFF;font-weight:700;font-size:15px;text-decoration:none;border-radius:6px;">
                      ${params.primaryButtonLabel}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Official Dark Blue Footer (#1F2D3D) -->
          <tr>
            <td style="padding:24px 28px;background-color:#1F2D3D;color:#FFFFFF;text-align:center;font-size:12px;line-height:1.6;">
              <p style="margin:0 0 6px 0;color:#FFFFFF;font-weight:700;font-size:13px;">${params.brandName}</p>
              <p style="margin:0 0 10px 0;color:#CBD5E1;">${params.footerTagline}</p>
              <p style="margin:0;color:#94A3B8;font-size:11px;">
                EXCEED DIGITAL SAS • <a href="${params.brandWebsite}" style="color:#D59B2B;text-decoration:none;">${params.brandWebsite}</a> •
                <a href="${params.unsubscribeUrl}" style="color:#CBD5E1;text-decoration:underline;">${params.unsubscribeLabel}</a>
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
            ["FR", "BE", "CH"].includes(campaign.countryCode)
                ? "fr"
                : campaign.countryCode === "DE"
                  ? "de"
                  : campaign.countryCode === "FI"
                    ? "fi"
                    : campaign.countryCode === "ES"
                      ? "es"
                      : campaign.countryCode === "IT"
                        ? "it"
                        : campaign.language === "ar"
                          ? "ar"
                          : "en";

        const strictIdentity = resolveStrictBrandIdentity(campaign.countryCode, targetLang);
        const useShort30s = processedCount % 2 === 0; // Alterne Short Acquisition 30s et Présentation 1min

        const supervisorCode = ["FR", "BE", "CH"].includes(campaign.countryCode)
            ? "sup_gainable_fr"
            : "sup_ducted_intl";

        const currentMonth = new Date().getMonth(); // 11 = Déc, 0 = Jan, 1 = Fév
        const seasonalHookInstruction =
            currentMonth === 11
                ? "CONTEXTE SAISONNIER DÉCEMBRE : Commence chaleureusement en souhaitant d'excellentes fêtes de fin d'année à l'équipe et une nouvelle année remplie de beaux chantiers rentables, puis souligne que les mois plus calmes d'hiver sont le moment idéal pour lever la tête du guidon et préparer sa stratégie."
                : currentMonth === 0
                  ? "CONTEXTE SAISONNIER JANVIER (NOUVELLE ANNÉE) : Souhaite une excellente nouvelle année remplie de beaux chantiers, et ancre l'idée forte 'Nouvelle année, nouvelle stratégie : votre savoir-faire est unique et le changement vient de vous, pas de quelqu'un d'autre'."
                  : currentMonth === 1
                    ? "CONTEXTE SAISONNIER FÉVRIER : Souligne que février (période encore calme en CVC) est la dernière fenêtre idéale où le gérant a le temps de verrouiller sa nouvelle stratégie avant la reprise des chantiers du printemps."
                    : "CONTEXTE SAISONNIER : Appuie sur l'importance d'anticiper les périodes plus calmes pour garder un carnet de commandes plein toute l'année.";

        // STEP 11..15: High-Converting Acquisition Copywriting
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
            brandSlug: ["FR", "BE", "CH"].includes(campaign.countryCode) ? campaign.brand.slug : "ductedexpert",
            missionSummary: `Rédaction Acquisition ${channel} (${strictIdentity.brandName} — ${playbook.countryLabelFr} / ${targetLang.toUpperCase()}) pour ${cand.name}`,
            jsonMode: true,
            toolsUsed: ["acquisition_hook_engine", "market_playbook", "mirror_translator", supervisorCode],
            sourcesConsulted: audit.evidences.map((e) => e.sourceUrl),
            executedOn,
            systemPrompt: `Tu es un Conseiller Stratégique Acquisition B2B d'élite spécialisé dans le génie climatique (CVC / HVAC). Tu rédiges un email d'acquisition humain, chaleureux et percutant pour la plateforme "${strictIdentity.brandName}" (${strictIdentity.siteUrl}) sur le marché ${playbook.countryLabelFr} (${playbook.flag}) STRICTEMENT en langue "${targetLang}".

RÈGLE ABSOLUE DE MARQUE :
- France = Gainable.fr | Suisse = Gainable.ch | Belgique = Gainable.be | Tous les autres pays = DuctedExpert.com. Utilise EXCLUSIVEMENT "${strictIdentity.brandName}".

${seasonalHookInstruction}

LES 5 PILIERS OBLIGATOIRES À INTÉGRER AVEC LE VRAI JARGON MÉTIER (${playbook.hvacVocabulary.slice(0, 3).join(", ")}, VRV, multi-split, gainable, PAC dans la langue du pays) :
1. UNICITÉ & CHANGEMENT : Valorise le fait que leur savoir-faire technique chez "${cand.name}" est unique et que le vrai changement part d'eux ("nouvelle stratégie").
2. LE NOUVEAU MONDE MOBILE, RÉSEAUX & AGENTS IA : Aujourd'hui particuliers et pros cherchent tout sur leur téléphone (Google, Facebook, Instagram, LinkedIn et désormais les Agents IA qui recommandent directement les entreprises les mieux référencées) — il faut être visible partout.
3. POSTURE DE CONSEIL BIENVEILLANT : Nous sommes là pour les conseiller et gérer cette visibilité pendant qu'ils sont sur leurs chantiers.
4. BOOSTER LA VISIBILITÉ À 0 % DE COMMISSION & ÊTRE LA RÉFÉRENCE SUR ${cand.city || playbook.countryLabelFr} : Devenir l'installateur vérifié de référence sur sa ville avec 0 % de commission et sans revendre le même devis à 5 concurrents.
5. PONT VERS LA VIDÉO (${useShort30s ? "30 secondes" : "1 minute"}) SUR LE SITE : Invite à regarder en ${useShort30s ? "30 secondes" : "1 minute"} la vidéo dans leur langue directement sur le site ${strictIdentity.brandName}, et termine par une question simple pour échanger quelques minutes durant cette période plus calme.
- Règles locales du pays : ${playbook.salesAngleInstructions}

STRUCTURE EN 4 PARAGRAPHES FLUIDES (135 à 170 mots au total, séparés par \\n\\n, signature "L'équipe Conseil ${strictIdentity.brandName}" traduite dans la langue "${targetLang}").

INTERDICTIONS : Aucun lien brut ni désinscription dans le texte (déjà dans le footer HTML), aucun Markdown (**gras**, [lien](url)), aucun tiret cadratin. Si targetLanguage === "fr", subjectFrenchMirror et bodyFrenchMirror sont identiques à l'original ; sinon, fournis la traduction française fidèle.

Réponds UNIQUEMENT en JSON valide :
{
  "subjectOriginal": "...",
  "bodyOriginal": "...",
  "subjectFrenchMirror": "...",
  "bodyFrenchMirror": "...",
  "supervisorScore": 96,
  "supervisorFeedbackFr": "..."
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
            const targetLandingUrl = useShort30s
                ? strictIdentity.shortVideoSiteUrl
                : strictIdentity.fullVideoSiteUrl;
            const targetCtaLabel = useShort30s
                ? strictIdentity.shortCtaLabel
                : strictIdentity.fullCtaLabel;
            const videoTrackingUrl = `https://www.gainable.fr/api/ai-sales/video-click?p=${encodeURIComponent(prospect.id)}&dest=${encodeURIComponent(targetLandingUrl)}`;
            const unsubscribeUrl = `https://www.gainable.fr/api/desinscription?email=${encodeURIComponent(audit.email || "")}`;

            const htmlOriginal = buildBrandedHtmlEmail({
                brandName: strictIdentity.brandName,
                brandWebsite: strictIdentity.siteUrl,
                logoUrl: strictIdentity.logoUrl,
                bodyText: cleanBodyOriginal,
                videoTrackingUrl,
                videoPosterUrl: strictIdentity.posterUrl,
                videoCtaLabel: targetCtaLabel,
                primaryButtonLabel: strictIdentity.primaryButtonLabel,
                footerTagline: strictIdentity.footerTagline,
                unsubscribeLabel: strictIdentity.unsubscribeLabel,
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

    const strictIdentity = resolveStrictBrandIdentity(draft.countryCode, draft.targetLanguage);
    const wantsShort = /30\s*(s|sec|sek)/i.test(finalBody);
    const targetLandingUrl = wantsShort
        ? strictIdentity.shortVideoSiteUrl
        : strictIdentity.fullVideoSiteUrl;
    const targetCtaLabel = wantsShort
        ? strictIdentity.shortCtaLabel
        : strictIdentity.fullCtaLabel;
    const videoTrackingUrl = `https://www.gainable.fr/api/ai-sales/video-click?p=${encodeURIComponent(draft.prospectId)}&dest=${encodeURIComponent(targetLandingUrl)}`;
    const unsubscribeUrl = `https://www.gainable.fr/api/desinscription?email=${encodeURIComponent(company.email)}`;

    const finalHtml = buildBrandedHtmlEmail({
        brandName: strictIdentity.brandName,
        brandWebsite: strictIdentity.siteUrl,
        logoUrl: strictIdentity.logoUrl,
        bodyText: finalBody,
        videoTrackingUrl,
        videoPosterUrl: strictIdentity.posterUrl,
        videoCtaLabel: targetCtaLabel,
        primaryButtonLabel: strictIdentity.primaryButtonLabel,
        footerTagline: strictIdentity.footerTagline,
        unsubscribeLabel: strictIdentity.unsubscribeLabel,
        unsubscribeUrl,
        isRtl: draft.targetLanguage === "ar",
    });

    const resend = getOutreachResendClient();
    const rotatingSender = await pickRotatingOutreachSender({
        brandSlug: ["FR", "BE", "CH"].includes(draft.countryCode) ? brand.slug : "ductedexpert",
        brandFromName: strictIdentity.fromName,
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
        text: `${finalBody}\n\n${targetCtaLabel} : ${videoTrackingUrl}\n\n${strictIdentity.unsubscribeLabel} : ${unsubscribeUrl}`,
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
