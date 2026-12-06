const fs = require("fs");
const path = require("path");

const OUT_DIR = path.resolve(__dirname, "..", "emails_marketing", "campagne_bet_5_envois");
const MASTER_FILE = path.resolve(__dirname, "..", "emails_marketing", "email_lancement_bureaux_etudes_cvc.html");
fs.mkdirSync(OUT_DIR, { recursive: true });

const CAMPAIGNS = [
    {
        file: "01_lundi_09h_ouverture_officielle.html",
        code: "bet_1_lundi_09h",
        schedule: "Lundi 07/12/2026 à 09h00",
        subject: "Lancement Gainable.fr : adhésion offerte aux 100 premiers Bureaux d'Études CVC",
        preheader: "Boostez votre notoriété et votre visibilité à l'échelle nationale : adhésion 100 % offerte sans CB aux 100 premiers Bureaux d'Études CVC + 120 articles SEO.",
        badge: "OUVERTURE OFFICIELLE • OFFRE 100 PREMIERS CABINETS",
        heroTop: "BUREAU D'ÉTUDES",
        heroGold: "VISIBILITÉ & NOTORIÉTÉ NATIONALE",
        heroSubtitle: "La 1re plateforme dédiée aux experts du Froid, du Génie Climatique et de l'Ingénierie CVC ouvre ses portes aux bureaux d'études pour booster leur rayonnement national.",
        heroImg: "https://www.gainable.fr/images/email-bet-hero-wide.jpg?v=3",
        heroAlt: "Ingénieur Bureau d'Études CVC Gainable.fr",
        secImgLeft: "https://www.gainable.fr/images/email-bet-handshake.jpg?v=3",
        secLeftTitle: "Nouez des partenariats B2B durables",
        secLeftDesc: "Connectez-vous en direct aux architectes, promoteurs, syndics et entreprises CVC sans aucun intermédiaire.",
        secImgRight: "https://www.gainable.fr/images/email-bet-bim-wide.jpg?v=3",
        secRightTitle: "Rayonnement à l'échelle nationale",
        secRightDesc: "Positionnez l'expertise thermique, fluides et BIM de votre bureau d'études partout en France et à l'international.",
        ctaTop: "Devenir membre Bureau d'étude — Offert (Sans CB)",
        h2White: "Une adhésion <span style=\"color:#D59B2B;\">100 % offerte</span> aux 100 premières entreprises pour booster votre notoriété",
        leadParagraph: "Madame, Monsieur,<br/>À l'occasion du lancement officiel de <a href=\"https://www.gainable.fr/api/track-click?c=bet_1_lundi_09h&amp;btn=lien_intro&amp;to=accueil\" target=\"_blank\" style=\"color:#1F2D3D;font-weight:700;text-decoration:underline;\">Gainable.fr</a>, nous réservons aux <strong>100 premiers Bureaux d'Études CVC, Thermique &amp; Fluides</strong> une adhésion partenaire intégralement offerte afin d'accélérer leur <strong>notoriété et leur visibilité à l'échelle nationale</strong>.",
        quoteText: "« Zéro demande de Carte Bancaire • Zéro commission • Aucun cryptage de vos coordonnées • Aucune revente de contact : une exclusivité totale sur vos demandes B2B & B2C. »",
        ctaBottom: "Réserver ma place parmi les 100 premiers →",
    },
    {
        file: "02_lundi_17h_puissance_120_articles_seo.html",
        code: "bet_2_lundi_17h",
        schedule: "Lundi 07/12/2026 à 17h00",
        subject: "Ingénierie CVC : 120 articles SEO offerts pour propulser votre notoriété nationale",
        preheader: "Positionnez votre Bureau d'Études sur Google à l'échelle nationale avec jusqu'à 120 articles SEO Ingénierie CVC inclus gratuitement (sans CB).",
        badge: "PUISSANCE SEO NATIONALE • 100 PREMIERS OFFERTS",
        heroTop: "120 ARTICLES SEO",
        heroGold: "BOOSTEZ VOTRE VISIBILITÉ NATIONALE",
        heroSubtitle: "Imposez la notoriété technique de votre bureau d'études en tête des recherches Google partout en France, Belgique, Suisse, Canada et à l'international.",
        heroImg: "https://www.gainable.fr/images/email-bet-bim-wide.jpg?v=3",
        heroAlt: "Études BIM 3D et Ingénierie CVC Gainable.fr",
        secImgLeft: "https://www.gainable.fr/images/email-bet-thermique-wide.jpg?v=3",
        secLeftTitle: "Autorité technique & études CVC",
        secLeftDesc: "Valorisez vos études RE 2020, bilans thermiques, réseaux aérauliques, VRV/DRV, CTA et audits énergétiques.",
        secImgRight: "https://www.gainable.fr/images/email-bet-handshake.jpg?v=3",
        secRightTitle: "Crédibilité immédiate auprès des pros",
        secRightDesc: "Renforcez votre image de marque avant chaque prise de contact avec les maîtres d'ouvrage et architectes.",
        ctaTop: "Activer mon pack 120 articles SEO offert (Sans CB)",
        h2White: "Propulsez la notoriété de votre cabinet <span style=\"color:#D59B2B;\">à l'échelle nationale</span>",
        leadParagraph: "Madame, Monsieur,<br/>Les maîtres d'ouvrage, architectes et donneurs d'ordres recherchent chaque jour sur Google des bureaux d'études qualifiés en <strong>ingénierie CVC, thermique RE 2020, dimensionnement gainable/VRV et décret tertiaire</strong>. Sur <strong>Gainable.fr</strong>, nous déployons pour votre cabinet une force de frappe éditoriale nationale.",
        quoteText: "« Jusqu'à 120 articles optimisés SEO orientés Ingénierie CVC et Bureau d'Études rattachés directement à votre fiche — 100 % inclus dans l'adhésion offerte aux 100 premiers inscrits, sans CB. »",
        ctaBottom: "Créer ma fiche Bureau d'Études gratuitement →",
    },
    {
        file: "03_mardi_10h_partenariat_notoriete_nationale.html",
        code: "bet_3_mardi_10h",
        schedule: "Mardi 08/12/2026 à 10h00",
        subject: "Bureaux d'Études CVC : développez vos partenariats B2B et votre visibilité nationale",
        preheader: "Architectes, promoteurs, syndics, installateurs CVC : nouez des partenariats directs à l'échelle nationale sur Gainable.fr (offert aux 100 premiers sans CB).",
        badge: "PARTENARIAT B2B & NOTORIÉTÉ • ZÉRO COMMISSION",
        heroTop: "PARTENARIATS DIRECTS",
        heroGold: "NOTORIÉTÉ & CONFIANCE B2B",
        heroSubtitle: "Développez vos relations avec les architectes, promoteurs, syndics et entreprises CVC à l'échelle nationale, sans intermédiaire ni commission.",
        heroImg: "https://www.gainable.fr/images/email-bet-handshake.jpg?v=3",
        heroAlt: "Partenariat B2B Bureau d'Études CVC et Maîtrise d'Ouvrage",
        secImgLeft: "https://www.gainable.fr/images/email-bet-equipe-wide.jpg?v=3",
        secLeftTitle: "Votre équipe d'ingénierie valorisée",
        secLeftDesc: "Une fiche dédiée haute crédibilité mettant en avant vos références, logiciels BIM et spécialités fluides.",
        secImgRight: "https://www.gainable.fr/images/email-bet-hero-wide.jpg?v=3",
        secRightTitle: "Contact en clair & Exclusivité 100 %",
        secRightDesc: "Aucun cryptage de vos coordonnées, aucune revente de leads et 0 % commission : vos demandes B2B et B2C vous reviennent en exclusivité.",
        ctaTop: "Inscrire mon Bureau d'Études gratuitement (Sans CB)",
        h2White: "Un partenariat gagnant pour <span style=\"color:#D59B2B;\">booster votre notoriété nationale</span>",
        leadParagraph: "Madame, Monsieur,<br/>Contrairement aux plateformes de mise en relation classiques, <strong>Gainable.fr</strong> a un seul objectif : <strong>booster votre visibilité et devenir la référence du CVC pour la mise en relation directe B2B et B2C</strong>. Aucune commission, aucun cryptage d'informations et aucune revente de contacts : chaque demande issue de votre fiche vous est transmise en <strong>exclusivité totale</strong>.",
        quoteText: "« Vos coordonnées et vos compétences d'ingénierie sont accessibles en direct partout en France et sur 4 pays francophones. Rejoignez les 100 premiers cabinets intégralement offerts sans CB. »",
        ctaBottom: "Activer ma visibilité nationale — Offre 100 premiers →",
    },
    {
        file: "04_jeudi_10h_rayonnement_national_international.html",
        code: "bet_4_jeudi_10h",
        schedule: "Jeudi 10/12/2026 à 10h00",
        subject: "Visibilité nationale & internationale : référencez votre Bureau d'Études CVC (Offert)",
        preheader: "Une inscription unique sans CB pour faire rayonner votre Bureau d'Études dans toute la France, en Belgique, Suisse, Canada et sur DuctedExpert.com.",
        badge: "RAYONNEMENT NATIONAL & INTERNATIONAL",
        heroTop: "ÉCHELLE NATIONALE &",
        heroGold: "RÉSEAU DUCTEDEXPERT.COM",
        heroSubtitle: "Une seule inscription gratuite pour positionner votre cabinet d'ingénierie CVC dans tous les départements français, en Belgique, Suisse, Canada et à l'international.",
        heroImg: "https://www.gainable.fr/images/email-bet-equipe-wide.jpg?v=3",
        heroAlt: "Équipe Bureau d'Études CVC Rayonnement National",
        secImgLeft: "https://www.gainable.fr/images/email-bet-handshake.jpg?v=3",
        secLeftTitle: "Confiance des donneurs d'ordres",
        secLeftDesc: "Attirez des projets tertiaires, industriels et résidentiels d'envergure sur tout le territoire national.",
        secImgRight: "https://www.gainable.fr/images/email-bet-thermique-wide.jpg?v=3",
        secRightTitle: "Double vitrine FR + International",
        secRightDesc: "Présence simultanée sur l'annuaire Gainable.fr (FR, BE, CH, CA) et sur le portail mondial DuctedExpert.com.",
        ctaTop: "Activer mon référencement National & International (Sans CB)",
        h2White: "Donnez une dimension <span style=\"color:#D59B2B;\">nationale et internationale</span> à votre bureau d'études",
        leadParagraph: "Madame, Monsieur,<br/>Les inscriptions au programme des <strong>100 premiers Bureaux d'Études partenaires</strong> se poursuivent cette semaine. En activant gratuitement votre profil, vous amplifiez durablement la <strong>notoriété nationale</strong> de votre structure sur <strong>Gainable.fr</strong> (France entière, Belgique, Suisse, Canada) ainsi qu'à l'international sur <strong>DuctedExpert.com</strong>.",
        quoteText: "« Adhésion complète offerte + visibilité nationale & internationale + jusqu'à 120 articles SEO Ingénierie CVC + aucune carte bancaire demandée. »",
        ctaBottom: "Vérifier et réserver ma place offerte →",
    },
    {
        file: "05_vendredi_08h_dernieres_places_100_premiers.html",
        code: "bet_5_vendredi_08h",
        schedule: "Vendredi 11/12/2026 à 08h00",
        subject: "Dernières places — Adhésion offerte aux 100 premiers Bureaux d'Études CVC (sans CB)",
        preheader: "Clôture de la semaine de lancement : bloquez en 2 minutes sans CB votre adhésion offerte et boostez la visibilité nationale de votre Bureau d'Études.",
        badge: "CLÔTURE SEMAINE DE LANCEMENT • DERNIÈRES PLACES",
        heroTop: "DERNIÈRES PLACES",
        heroGold: "100 PREMIERS BUREAUX D'ÉTUDES",
        heroSubtitle: "Clôture de notre semaine d'ouverture : activez votre adhésion 100 % offerte sans carte bancaire et hissez la notoriété nationale de votre cabinet.",
        heroImg: "https://www.gainable.fr/images/email-bet-thermique-wide.jpg?v=3",
        heroAlt: "Ingénierie Thermique et Fluides CVC Gainable.fr",
        secImgLeft: "https://www.gainable.fr/images/email-bet-handshake.jpg?v=3",
        secLeftTitle: "Adhésion Fondateur 100 % offerte",
        secLeftDesc: "Zéro frais d'inscription, aucune carte bancaire demandée et partenariat direct avec l'écosystème CVC.",
        secImgRight: "https://www.gainable.fr/images/email-bet-bim-wide.jpg?v=3",
        secRightTitle: "120 articles SEO & Visibilité Nationale",
        secRightDesc: "Un levier immédiat pour capter des missions d'études partout en France et sur 4 marchés francophones.",
        ctaTop: "Valider mon inscription offerte maintenant (Sans CB)",
        h2White: "Ne laissez pas passer votre <span style=\"color:#D59B2B;\">adhésion partenaire offerte</span>",
        leadParagraph: "Madame, Monsieur,<br/>Nous clôturons ce vendredi notre semaine de lancement dédiée aux <strong>Bureaux d'Études Thermiques, Fluides &amp; Ingénierie CVC</strong>. En 2 minutes seulement, vous pouvez encore bloquer gratuitement le référencement complet de votre cabinet parmi les <strong>100 premières entreprises</strong> et accélérer votre visibilité à l'échelle nationale.",
        quoteText: "« Rappel de vos avantages : Adhésion 100 % offerte • Zéro CB demandée • Notoriété & visibilité nationale sur Gainable.fr (FR, BE, CH, CA) & DuctedExpert.com • Jusqu'à 120 articles SEO Ingénierie CVC. »",
        ctaBottom: "Bloquer ma place gratuite sur Gainable.fr →",
    },
];

function renderEmailHtml(c) {
    return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>${c.subject}</title>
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
            .sec-pad { padding: 28px 18px !important; }
            .hero-title { font-size: 24px !important; line-height: 1.25 !important; }
            .pill-btn { width: 100% !important; box-sizing: border-box !important; text-align: center !important; padding: 15px 18px !important; }
            .col-half { display: block !important; width: 100% !important; max-width: 100% !important; padding-left: 0 !important; padding-right: 0 !important; margin-bottom: 16px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #E2E8F0;">

    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all;">
        ${c.preheader}&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #E2E8F0; padding: 18px 8px 28px 8px;">
        <tr>
            <td align="center">

                <div style="font-size: 11px; color: #64748B; margin-bottom: 10px; text-align: center;">
                    Si cet email ne s'affiche pas correctement, <a href="{PERMALIEN}" target="_blank" style="color: #1F2D3D; text-decoration: underline; font-weight: 600;">consultez la version en ligne</a>.
                </div>

                <table role="presentation" class="email-container" width="620" cellpadding="0" cellspacing="0" border="0" style="width: 620px; max-width: 620px; background-color: #FFFFFF; border-radius: 20px; overflow: hidden; box-shadow: 0 16px 36px rgba(31, 45, 61, 0.14);">

                    <!-- =========================================================
                         BLOC 1 : HERO SOMBRE #1F2D3D (CHARTE /BUREAU-ETUDE)
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" align="center" style="background-color: #1F2D3D; padding: 34px 36px 38px 36px; text-align: center;">
                            <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=header_logo&amp;to=accueil" target="_blank" style="text-decoration: none; display: inline-block; margin-bottom: 20px;">
                                <img src="https://www.gainable.fr/gainable-fr-logo-blanc-officiel-climatisation.png" alt="Gainable.fr" width="190" style="width: 190px; max-width: 190px; height: auto; margin: 0 auto;" />
                            </a>

                            <div style="margin-bottom: 14px;">
                                <span style="display: inline-block; background-color: rgba(213, 155, 43, 0.18); color: #D59B2B; border: 1px solid rgba(213, 155, 43, 0.45); font-size: 11px; font-weight: 700; letter-spacing: 1.3px; text-transform: uppercase; padding: 6px 16px; border-radius: 999px;">
                                    ${c.badge}
                                </span>
                            </div>

                            <h1 class="hero-title" style="margin: 0 0 14px 0; font-family: 'Montserrat', Helvetica, Arial, sans-serif; font-size: 29px; font-weight: 700; letter-spacing: 0.7px; line-height: 1.25; text-transform: uppercase;">
                                <span style="color: #FFFFFF;">${c.heroTop}</span><br />
                                <span style="color: #D59B2B;">${c.heroGold}</span>
                            </h1>

                            <p style="margin: 0 auto 22px auto; max-width: 520px; font-size: 14.5px; line-height: 1.65; color: #E2E8F0; font-weight: 500;">
                                ${c.heroSubtitle}
                            </p>

                            <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=hero_image&amp;to=inscription" target="_blank" style="text-decoration: none; display: block; margin-bottom: 26px;">
                                <img src="${c.heroImg}" alt="${c.heroAlt}" width="548" style="width: 100%; max-width: 548px; height: auto; border-radius: 16px; border: 3px solid rgba(213, 155, 43, 0.42); box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35); margin: 0 auto;" />
                            </a>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-bottom: 12px;">
                                        <!--[if mso]>
                                        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="https://www.gainable.fr/api/track-click?c=${c.code}&btn=cta_inscription_haut&to=inscription" style="height:52px;v-text-anchor:middle;width:450px;" arcsize="50%" stroke="f" fillcolor="#D59B2B">
                                            <w:anchorlock/>
                                            <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">${c.ctaTop}</center>
                                        </v:roundrect>
                                        <![endif]-->
                                        <!--[if !mso]><!-- -->
                                        <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=cta_inscription_haut&amp;to=inscription" target="_blank" class="pill-btn" style="display: inline-block; background-color: #D59B2B; color: #FFFFFF; font-family: 'Montserrat', Arial, sans-serif; font-size: 14.5px; font-weight: 700; text-decoration: none; padding: 16px 32px; border-radius: 999px; box-shadow: 0 8px 20px rgba(213, 155, 43, 0.35);">
                                            ${c.ctaTop}
                                        </a>
                                        <!--<![endif]-->
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center">
                                        <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=cta_rubrique_bet&amp;to=bureau_etude" target="_blank" class="pill-btn" style="display: inline-block; background-color: #FFFFFF; color: #1F2D3D; font-family: 'Montserrat', Arial, sans-serif; font-size: 12.5px; font-weight: 700; text-decoration: none; padding: 11px 26px; border-radius: 999px;">
                                            Découvrir la rubrique Bureau d'étude sur Gainable.fr &rarr;
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 2 : MESSAGE + CITATION BORDURE OR GAUCHE
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color: #FFFFFF; padding: 34px 36px 26px 36px;">
                            <h2 style="margin: 0 0 14px 0; font-family: 'Montserrat', Arial, sans-serif; font-size: 21px; font-weight: 700; color: #1F2D3D; line-height: 1.35;">
                                ${c.h2White}
                            </h2>
                            <p style="margin: 0 0 18px 0; font-size: 14.5px; line-height: 1.7; color: #475569;">
                                ${c.leadParagraph}
                            </p>
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; border-left: 4px solid #D59B2B; border-radius: 0 12px 12px 0; margin: 16px 0 6px 0;">
                                <tr>
                                    <td style="padding: 16px 20px;">
                                        <div style="font-size: 14px; font-weight: 700; color: #1F2D3D; line-height: 1.55;">
                                            ${c.quoteText}
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 3 : DUO VISUEL — SERRAGE DE MAIN B2B & RAYONNEMENT NATIONAL
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color: #FFFFFF; padding: 4px 36px 32px 36px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td class="col-half" width="48%" valign="top" style="padding-right: 10px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 14px; overflow: hidden;">
                                            <tr>
                                                <td>
                                                    <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=duo_left_img&amp;to=inscription" target="_blank" style="text-decoration: none; display: block;">
                                                        <img src="${c.secImgLeft}" alt="${c.secLeftTitle}" width="262" style="width: 100%; height: auto; display: block;" />
                                                    </a>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 14px 16px;">
                                                    <div style="font-size: 14px; font-weight: 700; color: #1F2D3D; margin-bottom: 5px;">${c.secLeftTitle}</div>
                                                    <div style="font-size: 12.5px; line-height: 1.55; color: #64748B;">${c.secLeftDesc}</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td class="col-half" width="48%" valign="top" style="padding-left: 10px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 14px; overflow: hidden;">
                                            <tr>
                                                <td>
                                                    <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=duo_right_img&amp;to=inscription" target="_blank" style="text-decoration: none; display: block;">
                                                        <img src="${c.secImgRight}" alt="${c.secRightTitle}" width="262" style="width: 100%; height: auto; display: block;" />
                                                    </a>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 14px 16px;">
                                                    <div style="font-size: 14px; font-weight: 700; color: #1F2D3D; margin-bottom: 5px;">${c.secRightTitle}</div>
                                                    <div style="font-size: 12.5px; line-height: 1.55; color: #64748B;">${c.secRightDesc}</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 4 : LES 4 PILIERS DE L'OFFRE 100 PREMIERS CABINETS
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color: #F8FAFC; padding: 30px 36px; border-top: 1px solid #F1F5F9; border-bottom: 1px solid #F1F5F9;">
                            <h3 style="margin: 0 0 18px 0; font-family: 'Montserrat', Arial, sans-serif; font-size: 18px; font-weight: 700; color: #1F2D3D;">
                                Vos avantages exclusifs <span style="color: #D59B2B;">(100 premiers Bureaux d'Études)</span> :
                            </h3>

                            <!-- Avantage 1 : Zéro commission, zéro cryptage, zéro revente, exclusivité B2B & B2C -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 2px solid #D59B2B; border-radius: 12px; margin-bottom: 11px; box-shadow: 0 4px 12px rgba(213, 155, 43, 0.10);">
                                <tr>
                                    <td style="padding: 16px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top: 5px;"><div style="width: 9px; height: 9px; border-radius: 50%; background-color: #D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size: 14.5px; font-weight: 700; color: #1F2D3D; margin-bottom: 5px;">Zéro commission, aucun cryptage &amp; exclusivité totale des contacts</div>
                                                    <div style="font-size: 13px; line-height: 1.6; color: #475569;">
                                                        <strong>Aucune commission</strong> sur vos études, <strong>aucun cryptage ni masquage de vos informations</strong> (téléphone, email et site web affichés en clair) et <strong>aucune revente de contacts</strong> : vous bénéficiez d'une <strong>exclusivité totale sur chaque demande reçue</strong>.<br />
                                                        <span style="color: #1F2D3D; font-weight: 700;">Notre seul objectif :</span> booster votre visibilité et faire de <strong>Gainable.fr la référence du CVC</strong> pour la mise en relation directe <strong>B2B et B2C</strong>.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Avantage 2 : Visibilité nationale & internationale -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; margin-bottom: 11px;">
                                <tr>
                                    <td style="padding: 15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top: 5px;"><div style="width: 9px; height: 9px; border-radius: 50%; background-color: #D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size: 14px; font-weight: 700; color: #1F2D3D; margin-bottom: 4px;">Notoriété &amp; visibilité à l'échelle nationale + internationale</div>
                                                    <div style="font-size: 13px; line-height: 1.55; color: #64748B;">
                                                        Référencement complet dans toute la <strong>France</strong> (<img src="https://flagcdn.com/w20/fr.png" alt="FR" width="14" style="display:inline-block;vertical-align:middle;" />), en <img src="https://flagcdn.com/w20/be.png" alt="BE" width="14" style="display:inline-block;vertical-align:middle;" /> <strong>Belgique</strong>, <img src="https://flagcdn.com/w20/ch.png" alt="CH" width="14" style="display:inline-block;vertical-align:middle;" /> <strong>Suisse</strong>, <img src="https://flagcdn.com/w20/ca.png" alt="CA" width="14" style="display:inline-block;vertical-align:middle;" /> <strong>Canada</strong> sur <strong>Gainable.fr</strong> et à l'international sur <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=lien_ductedexpert&amp;to=ductedexpert" target="_blank" style="color: #1F2D3D; font-weight: 700; text-decoration: underline;">DuctedExpert.com</a>.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Avantage 3 : 120 articles SEO -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; margin-bottom: 11px;">
                                <tr>
                                    <td style="padding: 15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top: 5px;"><div style="width: 9px; height: 9px; border-radius: 50%; background-color: #D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size: 14px; font-weight: 700; color: #1F2D3D; margin-bottom: 4px;">Jusqu'à 120 articles optimisés SEO Ingénierie CVC</div>
                                                    <div style="font-size: 13px; line-height: 1.55; color: #64748B;">
                                                        Diffusion d'articles techniques rattachés à votre bureau d'études (RE 2020, dimensionnement CVC &amp; gainable, VRV/DRV, CTA, bilans thermiques, audits) pour dominer Google à l'échelle nationale.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Avantage 4 : Adhésion 100 % offerte sans CB -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;">
                                <tr>
                                    <td style="padding: 15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top: 5px;"><div style="width: 9px; height: 9px; border-radius: 50%; background-color: #D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size: 14px; font-weight: 700; color: #1F2D3D; margin-bottom: 4px;">Adhésion 100 % offerte sans demande de Carte Bancaire</div>
                                                    <div style="font-size: 13px; line-height: 1.55; color: #64748B;">
                                                        Inscription immédiate sans aucun moyen de paiement requis ni engagement financier, réservée aux <strong>100 premières entreprises</strong> inscrites.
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
                         BLOC 5 : ÉTAPES D'INSCRIPTION + BOUTON PILL BAS
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color: #1F2D3D; padding: 34px 36px; color: #FFFFFF;">
                            <h3 style="margin: 0 0 20px 0; font-family: 'Montserrat', Arial, sans-serif; font-size: 19px; font-weight: 700; color: #FFFFFF;">
                                Activer votre adhésion offerte <span style="color: #D59B2B;">en 2 minutes</span> :
                            </h3>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 14px;">
                                <tr>
                                    <td width="42" valign="top"><div style="width: 30px; height: 30px; line-height: 30px; border-radius: 50%; background-color: #D59B2B; color: #1F2D3D; text-align: center; font-weight: 800; font-size: 14px;">1</div></td>
                                    <td valign="top" style="font-size: 13.5px; color: #E2E8F0; line-height: 1.55;">
                                        <strong>En ligne (sans CB) :</strong> inscrivez votre cabinet sur <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=step1_inscription&amp;to=inscription" target="_blank" style="color: #D59B2B; font-weight: 700; text-decoration: underline;">https://www.gainable.fr/inscription</a>
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 26px;">
                                <tr>
                                    <td width="42" valign="top"><div style="width: 30px; height: 30px; line-height: 30px; border-radius: 50%; background-color: #D59B2B; color: #1F2D3D; text-align: center; font-weight: 800; font-size: 14px;">2</div></td>
                                    <td valign="top" style="font-size: 13.5px; color: #E2E8F0; line-height: 1.55;">
                                        <strong>Ou sur simple demande :</strong> écrivez-nous à <a href="mailto:contact@gainable.fr?subject=Adh%C3%A9sion%20Offerte%20100%20Premiers%20-%20Bureau%20d%27%C3%89tudes%20CVC" style="color: #D59B2B; font-weight: 700; text-decoration: underline;">contact@gainable.fr</a> ou via la <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=step2_contact&amp;to=contact" target="_blank" style="color: #FFFFFF; font-weight: 700; text-decoration: underline;">rubrique Contact</a>.
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center">
                                        <!--[if mso]>
                                        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="https://www.gainable.fr/api/track-click?c=${c.code}&btn=cta_inscription_bas&to=inscription" style="height:52px;v-text-anchor:middle;width:430px;" arcsize="50%" stroke="f" fillcolor="#D59B2B">
                                            <w:anchorlock/>
                                            <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${c.ctaBottom}</center>
                                        </v:roundrect>
                                        <![endif]-->
                                        <!--[if !mso]><!-- -->
                                        <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=cta_inscription_bas&amp;to=inscription" target="_blank" class="pill-btn" style="display: inline-block; background-color: #D59B2B; color: #FFFFFF; font-family: 'Montserrat', Arial, sans-serif; font-size: 15px; font-weight: 700; text-decoration: none; padding: 16px 36px; border-radius: 999px; box-shadow: 0 8px 22px rgba(213, 155, 43, 0.35);">
                                            ${c.ctaBottom}
                                        </a>
                                        <!--<![endif]-->
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         FOOTER LÉGAL & LIEN DE DÉSINSCRIPTION NATIF MCAMPAIGN
                         ========================================================= -->
                    <tr>
                        <td align="center" style="background-color: #16202C; padding: 24px 28px; color: #94A3B8; font-size: 12px; line-height: 1.6;">
                            <p style="margin: 0 0 6px 0; font-size: 14px; font-weight: 700; color: #FFFFFF;">Gainable.fr &bull; DuctedExpert.com</p>
                            <p style="margin: 0 0 12px 0;">
                                <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=footer_gainable&amp;to=accueil" target="_blank" style="color: #D59B2B; text-decoration: none; font-weight: 700;">www.gainable.fr</a>
                                &nbsp;&bull;&nbsp;
                                <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=footer_inscription&amp;to=inscription" target="_blank" style="color: #D59B2B; text-decoration: none; font-weight: 700;">www.gainable.fr/inscription</a>
                                &nbsp;&bull;&nbsp;
                                <a href="mailto:contact@gainable.fr" style="color: #D59B2B; text-decoration: none; font-weight: 700;">contact@gainable.fr</a>
                            </p>
                            <div style="border-top: 1px solid #293849; padding-top: 12px; margin-top: 8px; font-size: 11px; color: #94A3B8;">
                                Communication professionnelle adressée aux bureaux d'études thermiques, fluides et ingénierie CVC.<br />
                                Conformément au RGPD, vous pouvez à tout moment <a href="{DESINSCRIPTION}" target="_blank" style="color: #D59B2B; text-decoration: underline; font-weight: 700;">vous désinscrire en un clic ici</a>.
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

for (const c of CAMPAIGNS) {
    fs.writeFileSync(path.join(OUT_DIR, c.file), renderEmailHtml(c), "utf8");
    console.log(`Generated ${c.file} (${c.schedule})`);
}

// Update master file open in user's editor as well
const masterConfig = { ...CAMPAIGNS[0], code: "bet_lancement_100" };
fs.writeFileSync(MASTER_FILE, renderEmailHtml(masterConfig), "utf8");
console.log("Updated master template email_lancement_bureaux_etudes_cvc.html");
