export interface DiagCampaignItem {
    id: "diag_1_lundi" | "diag_2_vendredi";
    stepNum: number;
    countryCode: "DIAG_FR";
    countryLabelFr: string;
    flag: string;
    lang: "fr";
    languageLabel: string;
    brandName: "Gainable.fr";
    waveKey: "diag_launch";
    isoDate: string;
    scheduledDate: string;
    phaseBadge: string;
    recipientPoolCount: number;
    defaultVideo: "short" | "presentation";
    heroBadge: string;
    heroLine1: string;
    heroLine2: string;
    heroLead: string;
    subject: string;
    sectionTitleHtml: string;
    introParagraphs: string[];
}

export const DIAG100_CAMPAIGNS: DiagCampaignItem[] = [
    {
        id: "diag_1_lundi",
        stepNum: 1,
        countryCode: "DIAG_FR",
        countryLabelFr: "Diagnostiqueurs Immo (FR)",
        flag: "🏠",
        lang: "fr",
        languageLabel: "Français — Diagnostiqueurs Immobiliers (Code DIAG100)",
        brandName: "Gainable.fr",
        waveKey: "diag_launch",
        isoDate: "2026-12-07",
        scheduledDate: "Lundi 07 Décembre 2026 • Dès 08h15",
        phaseBadge: "Envoi #1/2 • Ouverture Officielle Diagnostic Immobilier (Code DIAG100)",
        recipientPoolCount: 1622,
        defaultVideo: "short",
        heroBadge: "OUVERTURE OFFICIELLE • CODE PROMO DIAG100 (100 PREMIÈRES ENTREPRISES)",
        heroLine1: "DIAGNOSTIQUEURS IMMOBILIERS & DPE",
        heroLine2: "ABONNEMENT PREMIUM 100 % OFFERT (SANS CB)",
        heroLead:
            "Gainable.fr réunit sur une même plateforme de référence les Bureaux d'Études Thermiques, les Diagnostiqueurs Immobiliers et les Installateurs CVC. Mettez votre expertise en Diagnostic Immobilier en avant gratuitement !",
        subject:
            "[Code DIAG100] Abonnement Premium 100 % Offert (Sans CB) aux 100 premiers Diagnostiqueurs sur {{Ville}}",
        sectionTitleHtml:
            `Mettez <span style="color:#D59B2B;">votre expertise en Diagnostic Immobilier</span> en avant sur la plateforme française des experts du bâtiment`,
        introParagraphs: [
            `Madame, Monsieur,\nÀ l'occasion de l'ouverture officielle du pôle Diagnostic Immobilier & Audit Énergétique sur Gainable.fr, nous offrons aux 100 premières entreprises de diagnostic un Abonnement Annuel Premium intégralement gratuit (0 € au lieu de 750 € HT/an — sans aucune Carte Bancaire demandée) grâce au code privilège DIAG100.`,
            `Pourquoi rejoindre Gainable.fr ? Parce que nous sommes la 1re plateforme française qui rassemble sous la même bannière les 3 métiers complémentaires de la performance énergétique et thermique du bâtiment : les Bureaux d'Études Thermiques, les Diagnostiqueurs Immobiliers (DPE, Audit énergétique, Amiante, Gaz, Électricité, Plomb, Carrez, Tertiaire) et les Installateurs CVC & Pompes à Chaleur.`,
            `Lorsqu'un propriétaire vendeur, un bailleur, une agence immobilière, un syndic ou un notaire cherche un diagnostiqueur certifié sur {{Ville}} — ou doit enchaîner un DPE / Audit énergétique avec une étude thermique ou des travaux de climatisation et chauffage — votre entreprise apparaît en première ligne, avec vos coordonnées affichées en clair et 0 % de commission.`,
        ],
    },
    {
        id: "diag_2_vendredi",
        stepNum: 2,
        countryCode: "DIAG_FR",
        countryLabelFr: "Diagnostiqueurs Immo (FR)",
        flag: "🏠",
        lang: "fr",
        languageLabel: "Français — Diagnostiqueurs Immobiliers (Relance DIAG100)",
        brandName: "Gainable.fr",
        waveKey: "diag_launch",
        isoDate: "2026-12-11",
        scheduledDate: "Vendredi 11 Décembre 2026 • Dès 08h15",
        phaseBadge: "Envoi #2/2 • Dernières Places Code DIAG100 (Sans CB)",
        recipientPoolCount: 1622,
        defaultVideo: "presentation",
        heroBadge: "DERNIÈRES PLACES SUR LES 100 • CODE PRIVILÈGE DIAG100 (SANS CB)",
        heroLine1: "METTEZ VOTRE EXPERTISE DIAG IMMO EN AVANT",
        heroLine2: "TOUS LES AVANTAGES PREMIUM POUR 0 €",
        heroLead:
            "Bureaux d'Études • Diagnostiqueurs Immobiliers • Installateurs CVC : prenez votre place gratuitement (sans CB) parmi les 100 premières entreprises référencées.",
        subject:
            "[Dernières places DIAG100] Votre Abonnement Premium Diagnostiqueur Offert (Sans CB) sur {{Ville}}",
        sectionTitleHtml:
            `Derniers accès <span style="color:#D59B2B;">DIAG100</span> : 120 articles SEO, Audit IA &amp; 0 % commission sur {{Ville}}`,
        introParagraphs: [
            `Madame, Monsieur,\nSuite à l'ouverture cette semaine de notre rubrique dédiée aux Diagnostiqueurs Immobiliers & Auditeurs Énergétiques, les 100 accès offerts avec le code promo DIAG100 s'attribuent rapidement partout en France.`,
            `Pour rappel, ce code vous donne exactement les mêmes droits et la même puissance que notre Abonnement Premium payant (valeur 750 € HT/an), mais pour 0 € et sans aucune saisie de Carte Bancaire : fiche PRO active immédiatement, outil d'Audit SEO & analyse concurrentielle en direct, et création jusqu'à 10 articles SEO optimisés par mois (soit 120 articles/an) pour dominer Google et les Agents IA sur {{Ville}}.`,
            `Fini les comparateurs qui revendent le même contact DPE à 5 diagnostiqueurs pour tirer les prix vers le bas : sur Gainable.fr, particuliers, agences immobilières, notaires, bureaux d'études et pros du CVC voient votre téléphone en clair et vous sollicitent en exclusivité directe.`,
        ],
    },
];

function esc(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Renders the 5-Block Pro HTML Marketing Email specifically tailored for French Diagnostiqueurs Immobiliers (Code DIAG100):
 * - Direct CTA -> https://www.gainable.fr/inscription?type=diagnostiqueur&promo=DIAG100 (tracked!)
 * - Secondary CTA -> https://www.gainable.fr/diagnostic-immobilier
 * - Highlights:DIAG100 code box, Zero CB, Full Premium Features, 3-Pillar Thermal Ecosystem (BET + Diag Immo + CVC), 120 SEO articles, 0% commission.
 */
export function buildDiag100EmailHtml(params: {
    campaign: DiagCampaignItem;
    companyName: string;
    city: string;
    trackedSignupUrl: string;
    trackedRubriqueUrl: string;
    unsubscribeUrl: string;
}): string {
    const { campaign, companyName, city, trackedSignupUrl, trackedRubriqueUrl, unsubscribeUrl } = params;

    const sectionH2 = campaign.sectionTitleHtml
        .replace(/\{\{Nom_Societe\}\}/g, esc(companyName))
        .replace(/\{\{Ville\}\}/g, esc(city));

    const paragraphsHtml = campaign.introParagraphs
        .map((p) =>
            p
                .replace(/\{\{Nom_Societe\}\}/g, companyName)
                .replace(/\{\{Ville\}\}/g, city)
        )
        .map(
            (p) =>
                `<p style="margin:0 0 16px 0;font-size:14.5px;line-height:1.72;color:#475569;">${esc(p).replace(
                    /\n/g,
                    "<br/>"
                )}</p>`
        )
        .join("\n");

    const heroPhoto =
        campaign.id === "diag_1_lundi"
            ? "https://www.gainable.fr/images/email-bet-thermique-wide.jpg?v=3"
            : "https://www.gainable.fr/images/email-cvc-terrain-wide.jpg?v=1";

    return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="robots" content="noindex, nofollow">
    <title>Gainable.fr — Code Promo DIAG100 : Abonnement Premium Offert (Sans CB)</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap" rel="stylesheet" type="text/css">
    <!--[if mso]>
    <noscript>
        <xml>
            <o:OfficeDocumentSettings>
                <o:AllowPNG/>
                <o:PixelsPerInch>96</o:PixelsPerInch>
            </o:OfficeDocumentSettings>
        </xml>
    </noscript>
    <![endif]-->
    <style type="text/css">
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse; }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; display: block; }
        body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #E2E8F0; font-family: 'Montserrat', 'Segoe UI', Helvetica, Arial, sans-serif; color: #1F2D3D; }
        @media only screen and (max-width: 620px) {
            .email-container { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
            .sec-pad { padding: 26px 18px !important; }
            .hero-title { font-size: 23px !important; line-height: 1.28 !important; }
            .pill-btn { width: 100% !important; box-sizing: border-box !important; text-align: center !important; padding: 15px 18px !important; }
            .col-half { display: block !important; width: 100% !important; max-width: 100% !important; padding-left: 0 !important; padding-right: 0 !important; margin-bottom: 16px !important; }
        }
    </style>
</head>
<body style="margin:0;padding:0;background-color:#E2E8F0;">

    <div style="display:none;font-size:1px;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;mso-hide:all;">
        Code privilège DIAG100 (limité aux 100 premiers Diagnostiqueurs Immobiliers) : Abonnement Premium 100 % Offert sans CB sur Gainable.fr (0 % commission, 120 articles SEO, coordonnées en clair).&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#E2E8F0;padding:18px 8px 28px 8px;">
        <tr>
            <td align="center">

                <div style="font-size:11px;color:#64748B;margin-bottom:10px;text-align:center;">
                    Offre réservée aux Diagnostiqueurs Immobiliers certifiés • <a href="${trackedSignupUrl}" target="_blank" style="color:#1F2D3D;text-decoration:underline;font-weight:700;">Activer mon code DIAG100 en ligne (Sans CB)</a>
                </div>

                <table role="presentation" class="email-container" width="620" cellpadding="0" cellspacing="0" border="0" style="width:620px;max-width:620px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;box-shadow:0 16px 36px rgba(31,45,61,0.14);">

                    <!-- =========================================================
                         BLOC 1 : HERO SOMBRE #1F2D3D + ENCADRÉ CODE DIAG100
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" align="center" style="background-color:#1F2D3D;padding:34px 36px 38px 36px;text-align:center;">
                            <a href="${trackedSignupUrl}" target="_blank" style="text-decoration:none;display:inline-block;margin-bottom:20px;">
                                <img src="https://www.gainable.fr/gainable-fr-logo-blanc-officiel-climatisation.png" alt="Gainable.fr — La plateforme des experts" width="190" style="width:190px;max-width:190px;height:auto;margin:0 auto;display:block;border:0;" />
                            </a>

                            <div style="margin-bottom:14px;">
                                <span style="display:inline-block;background-color:rgba(213,155,43,0.18);color:#D59B2B;border:1px solid rgba(213,155,43,0.48);font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:6px 16px;border-radius:999px;">
                                    ${esc(campaign.heroBadge)}
                                </span>
                            </div>

                            <h1 class="hero-title" style="margin:0 0 14px 0;font-family:'Montserrat',Helvetica,Arial,sans-serif;font-size:27px;font-weight:800;letter-spacing:0.5px;line-height:1.25;text-transform:uppercase;">
                                <span style="color:#FFFFFF;">${esc(campaign.heroLine1)}</span><br/>
                                <span style="color:#D59B2B;">${esc(campaign.heroLine2)}</span>
                            </h1>

                            <p style="margin:0 auto 20px auto;max-width:535px;font-size:14.5px;line-height:1.65;color:#E2E8F0;font-weight:500;">
                                ${esc(campaign.heroLead)}
                            </p>

                            <!-- ENCADRÉ COUPON OFFICIEL DIAG100 -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:510px;margin:0 auto 24px auto;background-color:#16202C;border:2px dashed #D59B2B;border-radius:14px;">
                                <tr>
                                    <td align="center" style="padding:16px 20px;">
                                        <div style="font-size:11px;font-weight:700;color:#CBD5E1;letter-spacing:1.2px;text-transform:uppercase;margin-bottom:6px;">
                                            🎁 VOTRE CODE PROMO EXCLUSIF (LIMITÉ AUX 100 PREMIÈRES ENTREPRISES)
                                        </div>
                                        <div style="font-family:'Montserrat',monospace;font-size:26px;font-weight:800;color:#D59B2B;letter-spacing:3px;margin-bottom:4px;">
                                            DIAG100
                                        </div>
                                        <div style="font-size:12.5px;color:#10B981;font-weight:700;">
                                            ✓ 0 € au lieu de 750 € HT/an &nbsp;•&nbsp; ✓ Aucune Carte Bancaire &nbsp;•&nbsp; ✓ 100 % des fonctions Premium
                                        </div>
                                    </td>
                                </tr>
                            </table>

                            <a href="${trackedSignupUrl}" target="_blank" style="text-decoration:none;display:block;margin-bottom:26px;">
                                <img src="${heroPhoto}" alt="Diagnostic Immobilier, DPE & Audit Énergétique sur Gainable.fr" width="548" style="width:100%;max-width:548px;height:auto;border-radius:16px;border:3px solid rgba(213,155,43,0.48);box-shadow:0 12px 28px rgba(0,0,0,0.38);margin:0 auto;display:block;" />
                            </a>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-bottom:12px;">
                                        <!--[if mso]>
                                        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${trackedSignupUrl}" style="height:52px;v-text-anchor:middle;width:480px;" arcsize="50%" stroke="f" fillcolor="#D59B2B">
                                            <w:anchorlock/>
                                            <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">Activer mon Abonnement Premium Offert (Code DIAG100)</center>
                                        </v:roundrect>
                                        <![endif]-->
                                        <!--[if !mso]><!-- -->
                                        <a href="${trackedSignupUrl}" target="_blank" class="pill-btn" style="display:inline-block;background-color:#D59B2B;color:#FFFFFF;font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:16px 30px;border-radius:999px;box-shadow:0 8px 20px rgba(213,155,43,0.35);">
                                            Activer mon Abonnement Premium Offert (Code DIAG100) →
                                        </a>
                                        <!--<![endif]-->
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center">
                                        <a href="${trackedRubriqueUrl}" target="_blank" class="pill-btn" style="display:inline-block;background-color:#FFFFFF;color:#1F2D3D;font-family:'Montserrat',Arial,sans-serif;font-size:12.5px;font-weight:700;text-decoration:none;padding:11px 26px;border-radius:999px;">
                                            Découvrir la rubrique Diagnostic Immobilier sur Gainable.fr →
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 2 : ARGUMENTAIRE ÉCOSYSTÈME THERMIQUE + BADGES DPE
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color:#FFFFFF;padding:34px 36px 26px 36px;">
                            <h2 style="margin:0 0 16px 0;font-family:'Montserrat',Arial,sans-serif;font-size:20.5px;font-weight:700;color:#1F2D3D;line-height:1.35;">
                                ${sectionH2}
                            </h2>

                            ${paragraphsHtml}

                            <div style="margin:16px 0 18px 0;">
                                <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">✓ DPE Vente, Location &amp; Neuf</span>
                                <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">✓ Audit Énergétique Réglementaire</span>
                                <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">✓ Amiante • Plomb • Gaz • Élec • Carrez</span>
                                <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">✓ DPE Mention / Tertiaire</span>
                            </div>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;border-left:4px solid #D59B2B;border-radius:0 12px 12px 0;margin:12px 0 6px 0;">
                                <tr>
                                    <td style="padding:16px 20px;">
                                        <div style="font-size:13.5px;font-weight:700;color:#1F2D3D;line-height:1.58;">
                                            « Zéro demande de Carte Bancaire • Zéro commission sur vos missions • Coordonnées en clair • Aucune revente de contact à 5 concurrents : exclusivité totale B2C &amp; B2B. »
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 3 : DUO VISUEL — SYNERGIE 3 MÉTIERS THERMIQUES & CONTACT DIRECT
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color:#FFFFFF;padding:4px 36px 32px 36px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td class="col-half" width="48%" valign="top" style="padding-right:10px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
                                            <tr>
                                                <td>
                                                    <a href="${trackedSignupUrl}" target="_blank" style="text-decoration:none;display:block;">
                                                        <img src="https://www.gainable.fr/gainable-fr-diagnostic-immobilier-inspecteur.png" alt="Synergie Diagnostic, Bureau d'Études & CVC" width="262" style="width:100%;height:auto;display:block;" />
                                                    </a>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding:14px 16px;">
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:5px;">Synergie Thermique Unique en France</div>
                                                    <div style="font-size:12.5px;line-height:1.55;color:#64748B;">Bureaux d&apos;études, Diagnostiqueurs DPE et Installateurs CVC réunis sur la même plateforme de référence.</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td class="col-half" width="48%" valign="top" style="padding-left:10px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
                                            <tr>
                                                <td>
                                                    <a href="${trackedSignupUrl}" target="_blank" style="text-decoration:none;display:block;">
                                                        <img src="https://www.gainable.fr/images/email-bet-handshake.jpg?v=3" alt="Particuliers, Agences, Notaires & Syndics en direct" width="262" style="width:100%;height:auto;display:block;" />
                                                    </a>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding:14px 16px;">
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:5px;">Particuliers &amp; Prescripteurs Pro</div>
                                                    <div style="font-size:12.5px;line-height:1.55;color:#64748B;">Propriétaires, agences immobilières, notaires, syndics et bureaux d&apos;études vous contactent sans intermédiaire.</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 4 : TOUS LES AVANTAGES DE L'ABONNEMENT PREMIUM OFFERTS AVEC DIAG100
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color:#F8FAFC;padding:30px 36px;border-top:1px solid #F1F5F9;border-bottom:1px solid #F1F5F9;">
                            <h3 style="margin:0 0 18px 0;font-family:'Montserrat',Arial,sans-serif;font-size:18px;font-weight:700;color:#1F2D3D;">
                                Ce que débloque gratuitement votre code <span style="color:#D59B2B;">DIAG100</span> (équivalent Premium) :
                            </h3>

                            <!-- Avantage 1 -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:2px solid #D59B2B;border-radius:12px;margin-bottom:11px;box-shadow:0 4px 12px rgba(213,155,43,0.10);">
                                <tr>
                                    <td style="padding:16px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top:5px;"><div style="width:9px;height:9px;border-radius:50%;background-color:#D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size:14.5px;font-weight:700;color:#1F2D3D;margin-bottom:5px;">Abonnement Premium 100 % Offert (0 € au lieu de 750 € HT/an) — Sans CB</div>
                                                    <div style="font-size:13px;line-height:1.6;color:#475569;">
                                                        Aucun moyen de paiement requis à l&apos;inscription : votre abonnement est <strong>immédiatement validé avec 100 % des fonctionnalités Premium</strong> (strictement réservé aux <strong>100 premières entreprises</strong> utilisant le code <strong>DIAG100</strong>).
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Avantage 2 -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:11px;">
                                <tr>
                                    <td style="padding:15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top:5px;"><div style="width:9px;height:9px;border-radius:50%;background-color:#D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:4px;">Création de 10 articles SEO / mois (120 / an) + Assistant IA intégré</div>
                                                    <div style="font-size:13px;line-height:1.55;color:#64748B;">
                                                        Générez en 1 clic des articles ultra-ciblés sur vos communes (DPE vente/location, passoires thermiques F/G, audit énergétique, diagnostics obligatoires) adossés aux <strong>58 921 pages locales</strong> de Gainable.fr pour sortir en tête sur Google et ChatGPT.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Avantage 3 -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:11px;">
                                <tr>
                                    <td style="padding:15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top:5px;"><div style="width:9px;height:9px;border-radius:50%;background-color:#D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:4px;">Outil d&apos;Audit SEO &amp; Analyse Concurrentielle en direct inclus</div>
                                                    <div style="font-size:13px;line-height:1.55;color:#64748B;">
                                                        Pilotez depuis votre Espace Pro l&apos;audit technique de votre propre site internet et comparez votre visibilité locale face à vos concurrents.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Avantage 4 -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;">
                                <tr>
                                    <td style="padding:15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top:5px;"><div style="width:9px;height:9px;border-radius:50%;background-color:#D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:4px;">0 % commission, coordonnées en clair &amp; missions illimitées</div>
                                                    <div style="font-size:13px;line-height:1.55;color:#64748B;">
                                                        Page PRO dédiée + présence sur la carte interactive nationale : le client choisit votre entreprise et vous appelle directement sans aucun intermédiaire.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 5 : MODE D'EMPLOI EN 2 ÉTAPES (CODE PRÉ-REMPLI DIAG100)
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color:#1F2D3D;padding:36px 36px;color:#FFFFFF;">
                            <div style="text-align:center;margin-bottom:10px;">
                                <span style="display:inline-block;background-color:rgba(213,155,43,0.20);color:#D59B2B;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:5px 14px;border-radius:999px;">
                                    ACTIVATION IMMÉDIATE EN 2 MINUTES • AUCUNE CARTE BANCAIRE
                                </span>
                            </div>

                            <h3 style="margin:0 0 18px 0;font-family:'Montserrat',Arial,sans-serif;font-size:20px;font-weight:700;color:#FFFFFF;text-align:center;line-height:1.35;">
                                Comment activer votre accès offert <span style="color:#D59B2B;">DIAG100</span> :
                            </h3>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px;">
                                <tr>
                                    <td width="42" valign="top"><div style="width:30px;height:30px;line-height:30px;border-radius:50%;background-color:#D59B2B;color:#1F2D3D;text-align:center;font-weight:800;font-size:14px;">1</div></td>
                                    <td valign="top" style="font-size:13.5px;color:#E2E8F0;line-height:1.55;">
                                        <strong>Cliquez sur le lien pré-rempli :</strong> rendez-vous sur <a href="${trackedSignupUrl}" target="_blank" style="color:#D59B2B;font-weight:700;text-decoration:underline;">gainable.fr/inscription (Offre Diagnostiqueur + Code DIAG100 déjà sélectionné)</a>
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:26px;">
                                <tr>
                                    <td width="42" valign="top"><div style="width:30px;height:30px;line-height:30px;border-radius:50%;background-color:#D59B2B;color:#1F2D3D;text-align:center;font-weight:800;font-size:14px;">2</div></td>
                                    <td valign="top" style="font-size:13.5px;color:#E2E8F0;line-height:1.55;">
                                        <strong>Validez en 1 clic sans CB :</strong> renseignez votre SIRET, vérifiez que le code <strong>DIAG100</strong> affiche bien <strong>0 € HT</strong> et validez directement votre Abonnement Premium !
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-bottom:12px;">
                                        <!--[if mso]>
                                        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${trackedSignupUrl}" style="height:52px;v-text-anchor:middle;width:470px;" arcsize="50%" stroke="f" fillcolor="#D59B2B">
                                            <w:anchorlock/>
                                            <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">Souscrire gratuitement avec le code DIAG100 (Sans CB) →</center>
                                        </v:roundrect>
                                        <![endif]-->
                                        <!--[if !mso]><!-- -->
                                        <a href="${trackedSignupUrl}" target="_blank" class="pill-btn" style="display:inline-block;background-color:#D59B2B;color:#FFFFFF;font-family:'Montserrat',Arial,sans-serif;font-size:14.5px;font-weight:700;text-decoration:none;padding:16px 34px;border-radius:999px;box-shadow:0 8px 22px rgba(213,155,43,0.35);">
                                            Souscrire gratuitement avec le code DIAG100 (Sans CB) →
                                        </a>
                                        <!--<![endif]-->
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         FOOTER LÉGAL & DÉSINSCRIPTION 1 CLIC (#16202C)
                         ========================================================= -->
                    <tr>
                        <td align="center" style="background-color:#16202C;padding:24px 28px;color:#94A3B8;font-size:12px;line-height:1.6;">
                            <p style="margin:0 0 6px 0;font-size:14px;font-weight:700;color:#FFFFFF;">Gainable.fr — La plateforme des experts (Bureau d&apos;étude • Diagnostic Immobilier • Génie Climatique)</p>
                            <p style="margin:0 0 12px 0;">
                                <a href="${trackedSignupUrl}" target="_blank" style="color:#D59B2B;text-decoration:none;font-weight:700;">Souscription Gratuite (DIAG100)</a>
                                &nbsp;&bull;&nbsp;
                                <a href="${trackedRubriqueUrl}" target="_blank" style="color:#D59B2B;text-decoration:none;font-weight:700;">Rubrique Diagnostic Immobilier</a>
                                &nbsp;&bull;&nbsp;
                                <a href="mailto:contact@gainable.fr" style="color:#D59B2B;text-decoration:none;font-weight:700;">contact@gainable.fr</a>
                            </p>
                            <div style="border-top:1px solid #293849;padding-top:12px;margin-top:8px;font-size:11px;color:#94A3B8;">
                                Communication professionnelle B2B adressée aux professionnels et entreprises du diagnostic immobilier et de l&apos;audit énergétique.<br/>
                                Conformément au RGPD, vous pouvez à tout moment <a href="${unsubscribeUrl}" target="_blank" style="color:#D59B2B;text-decoration:underline;font-weight:700;">vous désinscrire en 1 clic ici</a>.
                            </div>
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
 * Hardcoded legal litigation shield: returns TRUE if ANY field matches Ekihom (or variants).
 */
export function isBlockedLitigationEntity(company: {
    name?: string | null;
    email?: string | null;
    websiteUrl?: string | null;
    canonicalDomain?: string | null;
}): boolean {
    const combined = [
        company.name || "",
        company.email || "",
        company.websiteUrl || "",
        company.canonicalDomain || "",
    ]
        .join(" ")
        .toLowerCase();

    return /ekihom|eki-hom|ekihome/i.test(combined);
}
