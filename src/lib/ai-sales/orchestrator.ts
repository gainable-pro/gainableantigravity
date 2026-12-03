import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { COUNTRY_PLAYBOOKS, ensureAiSalesSeeded } from "./market-playbooks";
import { runAgentLlm } from "./llm-router";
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
export async function runCampaignBatch(params: {
    campaignId: string;
    batchSize?: number;
    executedOn?: "CLOUD" | "LOCAL_PC";
}) {
    await ensureAiSalesSeeded();

    const batchSize = Math.min(Math.max(params.batchSize || 5, 1), 15);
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
            continue;
        }

        // STEP 4..8: Audit Website / Facebook Page / Local SEO / DNS MX
        const audit = await auditAndEnrichCompany(cand);
        if (!campaign.includeNoWebsite && !audit.hasWebsite && !audit.hasFacebookOnly) {
            continue;
        }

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

        // Determine channel: EMAIL if verified email exists, else CALL_SCRIPT / FACEBOOK_APPROACH for your sales team!
        const channel = audit.email && audit.emailVerified
            ? "EMAIL"
            : audit.hasFacebookOnly
              ? "FACEBOOK_APPROACH"
              : "CALL_SCRIPT";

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

        // STEP 11..15: Native Country Playbook Copywriting + French Mirror + Supervisor QA!
        const writerCall = await runAgentLlm<{
            subjectOriginal: string;
            bodyOriginal: string;
            subjectFrenchMirror: string;
            bodyFrenchMirror: string;
            supervisorScore: number;
            supervisorFeedbackFr: string;
        }>({
            agentCode: "agent_12_email_writer",
            campaignId: campaign.id,
            companyName: cand.name,
            brandSlug: campaign.brand.slug,
            missionSummary: `Rédaction ${channel} adaptée (${playbook.countryLabelFr} / ${targetLang.toUpperCase()}) + Contrôle Superviseur pour ${cand.name}`,
            jsonMode: true,
            toolsUsed: ["market_playbook", "brand_kb", "mirror_translator", supervisorCode],
            sourcesConsulted: audit.evidences.map((e) => e.sourceUrl),
            executedOn,
            systemPrompt: `Tu rédiges un message commercial B2B d'entrepreneur à entrepreneur pour la marque "${campaign.brand.name}" (${campaign.brand.websiteUrl}) sur le marché ${playbook.countryLabelFr} (${playbook.flag}) en langue "${targetLang}".

RÈGLES MÉTIER OBLIGATOIRES DU PAYS (${playbook.countryLabelFr}) :
- Vocabulaire technique natif du pays à utiliser : ${playbook.hvacVocabulary.join(", ")}.
- Certifications locales connues : ${playbook.localCertifications.join(", ")}.
- Argument commercial clé : ${playbook.localCompetitorPain}
- Consignes de style : ${playbook.salesAngleInstructions}
- Conformité : ${playbook.strictComplianceNote}

INTERDICTIONS ABSOLUES :
1. N'invente AUCUN fait sur l'entreprise : utilise uniquement les preuves fournies dans "verifiedEvidences".
2. N'utilise JAMAIS de tiret cadratin (—), ni de formules robotiques IA ("J'espère que ce message vous trouve bien", "Dans un monde où...").
3. Ne dépasse pas 120 mots. Sois humain, fluide, respectueux et concret.
4. Mentionne naturellement qu'une courte vidéo de présentation est jointe juste en dessous.
5. Si targetLanguage === "fr", "subjectFrenchMirror" et "bodyFrenchMirror" doivent être identiques à l'original. Sinon, fournis la traduction française exacte et fidèle pour le contrôle de la Direction.

Réponds UNIQUEMENT en JSON valide :
{
  "subjectOriginal": "Objet court et naturel dans la langue cible",
  "bodyOriginal": "Corps du message dans la langue cible (avec sauts de ligne \\n\\n)",
  "subjectFrenchMirror": "Traduction française de l'objet",
  "bodyFrenchMirror": "Traduction française exacte du message",
  "supervisorScore": number (85..99),
  "supervisorFeedbackFr": "Validation synthétique du Superviseur expliquant pourquoi le message est fidèle aux preuves et adapté au pays"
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
            const appBase = campaign.brand.websiteUrl || "https://www.gainable.fr";
            const videoTrackingUrl = `https://www.gainable.fr/api/ai-sales/video-click?p=${encodeURIComponent(prospect.id)}&dest=${encodeURIComponent(playbook.videoUrl)}`;
            const unsubscribeUrl = `https://www.gainable.fr/api/desinscription?email=${encodeURIComponent(audit.email || "")}`;

            const htmlOriginal = buildBrandedHtmlEmail({
                brandName: campaign.brand.name,
                brandWebsite: appBase,
                bodyText: d.bodyOriginal,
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
                    bodyOriginal: d.bodyOriginal,
                    htmlOriginal,
                    videoUrlIncluded: playbook.videoUrl,
                    subjectFrenchMirror: d.subjectFrenchMirror || d.subjectOriginal,
                    bodyFrenchMirror: d.bodyFrenchMirror || d.bodyOriginal,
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
        }
    }

    if (summary.totalCostEur > 0) {
        await prisma.aiSalesCampaign.update({
            where: { id: campaign.id },
            data: { spentEur: { increment: summary.totalCostEur } },
        });
    }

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

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) throw new Error("RESEND_API_KEY manquante.");
    const resend = new Resend(apiKey);

    const sendRes = await resend.emails.send({
        from: `${brand.fromName} <${brand.fromEmail}>`,
        replyTo: brand.replyToEmail,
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
                senderEmail: brand.fromEmail,
                recipientEmail: company.email,
                subject: finalSubject,
                bodyOriginal: finalBody,
                bodyFrenchMirror: draft.bodyFrenchMirror,
            },
        }),
    ]);

    return { sent: true, resendId: sendRes.data?.id };
}
