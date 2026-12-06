const fs = require("fs");
const path = require("path");

const OUT_DIR = path.resolve(__dirname, "..", "emails_marketing", "campagne_cvc_fr_ch_be_5_envois");
const PUB_DIR = path.resolve(__dirname, "..", "public", "emails-cvc");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(PUB_DIR, { recursive: true });

const CAMPAIGNS = [
    {
        file: "01_cvc_video_pourquoi_gainable.html",
        pubFile: "01.html",
        code: "cvc_1_video_pourquoi",
        slotLabel: "Envoi #1 (Lundi 09h30)",
        subject: "[Vidéo 1 min] Pourquoi Gainable.fr change les règles pour les pros de la climatisation & du CVC",
        preheader: "Découvrez en vidéo Pourquoi Gainable.fr existe : devis Gainable, VRV & Monosplit en direct, 0 % commission, aucun cryptage et exclusivité des contacts.",
        badge: "FRANCE • SUISSE • BELGIQUE — RÉSEAU D'EXPERTS CVC",
        heroTop: "POURQUOI GAINABLE.FR",
        heroGold: "EXISTE POUR LES VRAIS PROS CVC",
        heroSubtitle: "Fini les plateformes qui revendent le même contact à 5 concurrents. Découvrez en 1 minute comment Gainable.fr rétablit une relation directe, saine et rentable avec vos futurs clients.",
        heroImg: "https://www.gainable.fr/images/email-cvc-video-pourquoi.jpg?v=1",
        heroAlt: "Regarder la vidéo Pourquoi Gainable.fr (1 min 17)",
        heroTarget: "pourquoi",
        ctaTop: "▶ Regarder la vidéo Pourquoi Gainable.fr",
        ctaTopTarget: "pourquoi",
        ctaSecondary: "Inscrire mon entreprise CVC sur Gainable.fr →",
        ctaSecondaryTarget: "inscription",
        h2White: "Devis <span style=\"color:#D59B2B;\">Gainable, VRV &amp; Monosplit</span> : reprenez le contrôle de vos chantiers",
        leadParagraph: "Madame, Monsieur,<br/>Sur le terrain en <strong>France, Suisse et Belgique</strong>, le constat est partout le même : des installateurs sérieux et qualifiés pénalisés par des vendeurs de leads qui masquent les coordonnées et cassent les prix.<br/><br/>C'est pour mettre fin à ce modèle que nous avons créé <a href=\"https://www.gainable.fr/api/track-click?c=cvc_1_video_pourquoi&amp;btn=lien_pourquoi&amp;to=pourquoi\" target=\"_blank\" style=\"color:#1F2D3D;font-weight:700;text-decoration:underline;\">Gainable.fr</a> : la plateforme de référence dédiée aux professionnels de la <strong>climatisation gainable, VRV/DRV, monosplit, multisplit et PAC</strong>.",
        quoteText: "« Zéro commission sur vos devis • Aucun cryptage de vos coordonnées • Aucune revente de contacts : 100 % d'exclusivité sur chaque demande B2B et B2C issue de votre fiche. »",
        secImgLeft: "https://www.gainable.fr/images/email-cvc-clim-split.jpg?v=1",
        secLeftTitle: "Projets Résidentiels & Tertiaires",
        secLeftDesc: "Captez des demandes ciblées en climatisation gainable, systèmes VRV/DRV, monosplit, multisplit et pompes à chaleur.",
        secImgRight: "https://www.gainable.fr/images/email-bet-handshake.jpg?v=3",
        secRightTitle: "Mise en relation B2B & B2C directe",
        secRightDesc: "Particuliers, architectes, bureaux d'études et entreprises vous contactent en direct, sans filtre ni intermédiaire.",
        showVerifiedBanner: false,
        ctaBottomPrimary: "Demander ma démo personnalisée (15 min) →",
        ctaBottomPrimaryTarget: "demo",
        ctaBottomSecondary: "Ou inscrire directement mon entreprise →",
        ctaBottomSecondaryTarget: "inscription",
    },
    {
        file: "02_cvc_devis_gainable_vrv_monosplit.html",
        pubFile: "02.html",
        code: "cvc_2_devis_gainable_vrv",
        slotLabel: "Envoi #2 (Lundi 17h30)",
        subject: "Devis Gainable, VRV & Monosplit : recevez vos demandes clients en exclusivité (0 % commission)",
        preheader: "Ne payez plus jamais pour des leads partagés : recevez vos demandes de devis climatisation gainable, VRV et split en direct sur Gainable.fr.",
        badge: "ACQUISITION CHANTIERS CVC • ZÉRO REVENTE DE LEADS",
        heroTop: "DEVIS GAINABLE, VRV",
        heroGold: "& MONOSPLIT EN EXCLUSIVITÉ",
        heroSubtitle: "Arrêtez de financer des plateformes qui vendent la même demande à 5 entreprises. Sur Gainable.fr, le client choisit votre entreprise et vous contacte en direct.",
        heroImg: "https://www.gainable.fr/images/email-cvc-video-devis.jpg?v=1",
        heroAlt: "Voir comment fonctionnent les demandes de devis directes sur Gainable.fr",
        heroTarget: "pourquoi",
        ctaTop: "Voir comment recevoir mes demandes en direct",
        ctaTopTarget: "pourquoi",
        ctaSecondary: "Réserver une démo de 15 min sur mon secteur →",
        ctaSecondaryTarget: "demo",
        h2White: "Vos coordonnées affichées <span style=\"color:#D59B2B;\">en clair</span>, vos marges préservées",
        leadParagraph: "Madame, Monsieur,<br/>Qu'il s'agisse d'une installation en <strong>climatisation gainable sous combles, d'un réseau VRV/DRV tertiaire ou d'un monosplit/multisplit résidentiel</strong>, un projet bien vendu commence par une relation directe avec le client.<br/><br/>Sur <strong>Gainable.fr</strong> (actif en France, Suisse et Belgique), votre numéro de téléphone, votre site internet et votre formulaire dédié sont affichés <strong>sans aucun cryptage</strong>.",
        quoteText: "« Notre seul objectif : booster votre visibilité locale et nationale, et faire de Gainable.fr la référence incontournable du CVC pour la mise en relation directe B2B et B2C. »",
        secImgLeft: "https://www.gainable.fr/images/email-cvc-devis-signe.jpg?v=1",
        secLeftTitle: "Des clients qualifiés & rassurés",
        secLeftDesc: "Des porteurs de projets informés qui recherchent un installateur sérieux plutôt que le devis le moins cher.",
        secImgRight: "https://www.gainable.fr/images/email-cvc-clim-split.jpg?v=1",
        secRightTitle: "Gainable • VRV • Split • PAC",
        secRightDesc: "Mettez en avant vos marques installées (Daikin, Mitsubishi, Atlantic, Toshiba, Hitachi...) et vos réalisations.",
        showVerifiedBanner: false,
        ctaBottomPrimary: "Prendre RDV pour une démo (15 min) →",
        ctaBottomPrimaryTarget: "demo",
        ctaBottomSecondary: "Créer la fiche de mon entreprise CVC →",
        ctaBottomSecondaryTarget: "inscription",
    },
    {
        file: "03_cvc_label_expert_verifie.html",
        pubFile: "03.html",
        code: "cvc_3_expert_verifie",
        slotLabel: "Envoi #3 (Mardi 10h30)",
        subject: "Label Expert Vérifié Gainable.fr : démarquez votre entreprise CVC face aux faux artisans",
        preheader: "Valorisez vos assurances, votre attestation fluides et votre savoir-faire CVC grâce au label Expert Vérifié Gainable.fr (France, Suisse, Belgique).",
        badge: "DISTINCTION OFFICIELLE • TIERS DE CONFIANCE CVC",
        heroTop: "LABEL EXPERT VÉRIFIÉ",
        heroGold: "VALORISEZ VOTRE SAVOIR-FAIRE CVC",
        heroSubtitle: "Être présent sur Gainable.fr n'est pas un annuaire automatique : c'est une reconnaissance qui distingue les vrais professionnels du génie climatique.",
        heroImg: "https://www.gainable.fr/images/email-cvc-terrain-wide.jpg?v=1",
        heroAlt: "Réseau d'Experts Vérifiés Gainable.fr",
        heroTarget: "labels",
        ctaTop: "Découvrir le Label Expert Vérifié Gainable.fr",
        ctaTopTarget: "labels",
        ctaSecondary: "Voir la vidéo Pourquoi Gainable.fr →",
        ctaSecondaryTarget: "pourquoi",
        h2White: "Ne soyez plus mis au même niveau que <span style=\"color:#D59B2B;\">les structures non conformes</span>",
        leadParagraph: "Madame, Monsieur,<br/>Vous investissez dans vos assurances, vos outillages frigorifiques, vos attestations fluides et la formation de vos équipes. Pourtant, sur Internet, les clients peinent à distinguer un vrai frigoriste/climaticien d'un sous-traitant improvisé.<br/><br/>Avec la sélection <a href=\"https://www.gainable.fr/api/track-click?c=cvc_3_expert_verifie&amp;btn=lien_labels&amp;to=labels\" target=\"_blank\" style=\"color:#1F2D3D;font-weight:700;text-decoration:underline;\">Expert Vérifié Gainable.fr</a>, nous contrôlons chaque entreprise (immatriculation France/Suisse/Belgique, assurances, qualifications et avis clients) pour rassurer immédiatement vos prospects.",
        quoteText: "« Ce n'est pas le plus offrant qui est mis en avant sur Gainable.fr, mais le professionnel le plus sérieux. Moins de profils par zone, plus de visibilité et de chantiers signés pour chacun. »",
        secImgLeft: "https://www.gainable.fr/images/email-cvc-video-pourquoi.jpg?v=1",
        secLeftTitle: "Constat terrain en vidéo (1:17)",
        secLeftDesc: "Comprenez pourquoi les clients particuliers et B2B privilégient désormais un Expert Vérifié.",
        secImgRight: "https://www.gainable.fr/images/email-cvc-devis-signe.jpg?v=1",
        secRightTitle: "Taux de transformation supérieur",
        secRightDesc: "Un badge de confiance officiel qui justifie la qualité de vos devis Gainable, VRV et Split.",
        showVerifiedBanner: true,
        ctaBottomPrimary: "Vérifier l'éligibilité de mon secteur en démo →",
        ctaBottomPrimaryTarget: "demo",
        ctaBottomSecondary: "Demander mon référencement Expert Vérifié →",
        ctaBottomSecondaryTarget: "inscription",
    },
    {
        file: "04_cvc_visibilite_seo_120_articles_fr_ch_be.html",
        pubFile: "04.html",
        code: "cvc_4_seo_120_articles",
        slotLabel: "Envoi #4 (Jeudi 10h30)",
        subject: "Jusqu'à 120 articles SEO CVC pour positionner votre entreprise en tête sur Google",
        preheader: "Dominez les recherches Google locales (Gainable, VRV, Monosplit, PAC) en France, Suisse et Belgique + visibilité internationale DuctedExpert.com.",
        badge: "PUISSANCE SEO GOOGLE • FRANCE, SUISSE & BELGIQUE",
        heroTop: "120 ARTICLES SEO CVC",
        heroGold: "DOMINEZ GOOGLE SUR VOTRE SECTEUR",
        heroSubtitle: "Au-delà de votre fiche Expert Vérifié, Gainable.fr déploie jusqu'à 120 articles optimisés SEO rattachés à votre entreprise pour capter les recherches locales sur Google.",
        heroImg: "https://www.gainable.fr/images/email-cvc-clim-split.jpg?v=1",
        heroAlt: "Visibilité SEO Climatisation Gainable VRV Split sur Google",
        heroTarget: "pourquoi",
        ctaTop: "Découvrir l'écosystème Gainable.fr",
        ctaTopTarget: "pourquoi",
        ctaSecondary: "Planifier une démo de 15 min avec notre équipe →",
        ctaSecondaryTarget: "demo",
        h2White: "Soyez visible exactement quand vos clients cherchent <span style=\"color:#D59B2B;\">un pro sur Google</span>",
        leadParagraph: "Madame, Monsieur,<br/>Chaque jour dans votre département, votre canton ou votre province, des propriétaires et des entreprises tapent sur Google : <em>« pose climatisation gainable », « installateur VRV », « devis monosplit réversible »</em>.<br/><br/>En rejoignant <strong>Gainable.fr</strong>, votre entreprise profite d'une page dédiée ultra-optimisée, jusqu'à <strong>120 articles métiers SEO</strong> publiés sous votre nom, et d'une présence sur <strong>Gainable.fr (France, Suisse, Belgique, Canada)</strong> ainsi que sur <strong>DuctedExpert.com</strong>.",
        quoteText: "« Visibilité durable sur Google + Label Expert Vérifié + 0 % commission + exclusivité totale sur vos demandes de devis B2B et B2C. »",
        secImgLeft: "https://www.gainable.fr/images/email-cvc-video-pourquoi.jpg?v=1",
        secLeftTitle: "Présentation vidéo (1 min 17)",
        secLeftDesc: "Découvrez en images comment notre moteur de visibilité attire vos futurs clients.",
        secImgRight: "https://www.gainable.fr/images/email-bet-handshake.jpg?v=3",
        secRightTitle: "Synergie B2B & B2C complète",
        secRightDesc: "Recevez aussi des sollicitations de bureaux d'études, architectes et maîtres d'œuvre du réseau.",
        showVerifiedBanner: true,
        ctaBottomPrimary: "Réserver ma démo visibilité (15 min) →",
        ctaBottomPrimaryTarget: "demo",
        ctaBottomSecondary: "Rejoindre Gainable.fr maintenant →",
        ctaBottomSecondaryTarget: "inscription",
    },
    {
        file: "05_cvc_transformation_prise_rdv_demo.html",
        pubFile: "05.html",
        code: "cvc_5_cloture_demo",
        slotLabel: "Envoi #5 (Vendredi 08h30)",
        subject: "15 minutes pour développer vos chantiers Gainable, VRV & Climatisation sur votre secteur",
        preheader: "Réservez votre créneau de démo sur Gainable.fr/demo ou inscrivez votre entreprise CVC : 0 % commission, contacts exclusifs en clair et Label Expert Vérifié.",
        badge: "INVITATION PRO CVC • PLACES LIMITÉES PAR SECTEUR",
        heroTop: "15 MINUTES POUR VOIR",
        heroGold: "LE POTENTIEL SUR VOTRE ZONE",
        heroSubtitle: "Nous limitons volontairement le nombre d'entreprises CVC référencées par secteur en France, Suisse et Belgique afin de garantir une visibilité maximale à chaque membre.",
        heroImg: "https://www.gainable.fr/images/email-cvc-devis-signe.jpg?v=1",
        heroAlt: "Démonstration Pro Gainable.fr — Chantiers Gainable, VRV & Split",
        heroTarget: "demo",
        ctaTop: "Réserver mon créneau de démo (15 min)",
        ctaTopTarget: "demo",
        ctaSecondary: "Revoir la vidéo Pourquoi Gainable.fr →",
        ctaSecondaryTarget: "pourquoi",
        h2White: "Faisons le point en direct sur <span style=\"color:#D59B2B;\">votre zone d'intervention</span>",
        leadParagraph: "Madame, Monsieur,<br/>Avant d'attribuer les emplacements restants sur votre secteur géographique, nous vous proposons un échange rapide et sans engagement de <strong>15 minutes</strong> sur <a href=\"https://www.gainable.fr/api/track-click?c=cvc_5_cloture_demo&amp;btn=lien_demo_texte&amp;to=demo\" target=\"_blank\" style=\"color:#1F2D3D;font-weight:700;text-decoration:underline;\">Gainable.fr/demo</a>.<br/><br/>Vous verrez concrètement comment positionner votre entreprise sur les demandes de <strong>devis Gainable, VRV/DRV, Monosplit et PAC</strong> avec une transparence totale.",
        quoteText: "« Récapitulatif de nos engagements : Zéro commission • Aucun cryptage d'informations • Aucune revente de contacts • Exclusivité des demandes • Label Expert Vérifié • Jusqu'à 120 articles SEO. »",
        secImgLeft: "https://www.gainable.fr/images/email-cvc-video-pourquoi.jpg?v=1",
        secLeftTitle: "Pourquoi Gainable.fr (Vidéo)",
        secLeftDesc: "1 minute 17 pour comprendre la différence avec toutes les plateformes existantes.",
        secImgRight: "https://www.gainable.fr/images/email-cvc-terrain-wide.jpg?v=1",
        secRightTitle: "Accompagnement clé en main",
        secRightDesc: "Création de votre fiche Expert Vérifié et paramétrage SEO complet avec notre équipe.",
        showVerifiedBanner: true,
        ctaBottomPrimary: "Choisir mon créneau sur Gainable.fr/demo →",
        ctaBottomPrimaryTarget: "demo",
        ctaBottomSecondary: "Ou inscrire directement mon entreprise sur Gainable.fr →",
        ctaBottomSecondaryTarget: "inscription",
    },
];

function renderEmailHtml(c) {
    const verifiedBannerHtml = c.showVerifiedBanner
        ? `
                    <!-- BANDEAU OFFICIEL BADGE EXPERT VÉRIFIÉ -->
                    <tr>
                        <td class="sec-pad" align="center" style="background-color: #FFFFFF; padding: 0 36px 26px 36px;">
                            <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=badge_expert_verifie&amp;to=labels" target="_blank" style="text-decoration: none; display: block;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 2px solid #E2E8F0; border-radius: 16px; overflow: hidden;">
                                    <tr>
                                        <td align="center" style="padding: 14px 20px;">
                                            <img src="https://www.gainable.fr/images/email-cvc-label-verifie.jpg?v=1" alt="Label Expert Vérifié — Réseau Gainable" width="340" style="width: 100%; max-width: 340px; height: auto; margin: 0 auto;" />
                                            <div style="font-size: 12px; font-weight: 700; color: #D59B2B; margin-top: 6px;">
                                                IMMATRICULATION VÉRIFIÉE &bull; ASSURANCE DÉCENNALE &bull; QUALIFICATIONS CVC &bull; AVIS CONTRÔLÉS
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </a>
                        </td>
                    </tr>`
        : "";

    return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="robots" content="noindex, nofollow">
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
                         BLOC 1 : HERO SOMBRE #1F2D3D + VIDÉO / VISUEL CLIQUABLE
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" align="center" style="background-color: #1F2D3D; padding: 34px 36px 38px 36px; text-align: center;">
                            <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=header_logo&amp;to=accueil" target="_blank" style="text-decoration: none; display: inline-block; margin-bottom: 20px;">
                                <img src="https://www.gainable.fr/gainable-fr-logo-blanc-officiel-climatisation.png" alt="Gainable.fr" width="190" style="width: 190px; max-width: 190px; height: auto; margin: 0 auto;" />
                            </a>

                            <div style="margin-bottom: 14px;">
                                <span style="display: inline-block; background-color: rgba(213, 155, 43, 0.18); color: #D59B2B; border: 1px solid rgba(213, 155, 43, 0.45); font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; padding: 6px 16px; border-radius: 999px;">
                                    ${c.badge}
                                </span>
                            </div>

                            <h1 class="hero-title" style="margin: 0 0 14px 0; font-family: 'Montserrat', Helvetica, Arial, sans-serif; font-size: 28px; font-weight: 700; letter-spacing: 0.6px; line-height: 1.25; text-transform: uppercase;">
                                <span style="color: #FFFFFF;">${c.heroTop}</span><br />
                                <span style="color: #D59B2B;">${c.heroGold}</span>
                            </h1>

                            <p style="margin: 0 auto 22px auto; max-width: 525px; font-size: 14.5px; line-height: 1.65; color: #E2E8F0; font-weight: 500;">
                                ${c.heroSubtitle}
                            </p>

                            <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=hero_visual&amp;to=${c.heroTarget}" target="_blank" style="text-decoration: none; display: block; margin-bottom: 26px;">
                                <img src="${c.heroImg}" alt="${c.heroAlt}" width="548" style="width: 100%; max-width: 548px; height: auto; border-radius: 16px; border: 3px solid rgba(213, 155, 43, 0.48); box-shadow: 0 12px 28px rgba(0, 0, 0, 0.38); margin: 0 auto;" />
                            </a>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-bottom: 12px;">
                                        <!--[if mso]>
                                        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="https://www.gainable.fr/api/track-click?c=${c.code}&btn=cta_haut_1&to=${c.ctaTopTarget}" style="height:52px;v-text-anchor:middle;width:450px;" arcsize="50%" stroke="f" fillcolor="#D59B2B">
                                            <w:anchorlock/>
                                            <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">${c.ctaTop}</center>
                                        </v:roundrect>
                                        <![endif]-->
                                        <!--[if !mso]><!-- -->
                                        <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=cta_haut_1&amp;to=${c.ctaTopTarget}" target="_blank" class="pill-btn" style="display: inline-block; background-color: #D59B2B; color: #FFFFFF; font-family: 'Montserrat', Arial, sans-serif; font-size: 14.5px; font-weight: 700; text-decoration: none; padding: 16px 32px; border-radius: 999px; box-shadow: 0 8px 20px rgba(213, 155, 43, 0.35);">
                                            ${c.ctaTop}
                                        </a>
                                        <!--<![endif]-->
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center">
                                        <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=cta_haut_2&amp;to=${c.ctaSecondaryTarget}" target="_blank" class="pill-btn" style="display: inline-block; background-color: #FFFFFF; color: #1F2D3D; font-family: 'Montserrat', Arial, sans-serif; font-size: 12.5px; font-weight: 700; text-decoration: none; padding: 11px 26px; border-radius: 999px;">
                                            ${c.ctaSecondary}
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

                            <!-- Tags Spécialités Devis CVC -->
                            <div style="margin: 14px 0 18px 0;">
                                <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">✓ Devis Gainable</span>
                                <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">✓ Systèmes VRV / DRV</span>
                                <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">✓ Monosplit &amp; Multisplit</span>
                                <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">✓ PAC Air-Air &amp; Air-Eau</span>
                            </div>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; border-left: 4px solid #D59B2B; border-radius: 0 12px 12px 0; margin: 12px 0 6px 0;">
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
${verifiedBannerHtml}
                    <!-- =========================================================
                         BLOC 3 : DUO VISUEL — TERRAIN, VIDÉO & CHANTIERS CVC
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color: #FFFFFF; padding: 4px 36px 32px 36px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td class="col-half" width="48%" valign="top" style="padding-right: 10px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 14px; overflow: hidden;">
                                            <tr>
                                                <td>
                                                    <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=duo_left_img&amp;to=pourquoi" target="_blank" style="text-decoration: none; display: block;">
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
                                                    <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=duo_right_img&amp;to=demo" target="_blank" style="text-decoration: none; display: block;">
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
                         BLOC 4 : LES AVANTAGES EXCLUSIFS GAINABLE.FR POUR LES PROS CVC
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color: #F8FAFC; padding: 30px 36px; border-top: 1px solid #F1F5F9; border-bottom: 1px solid #F1F5F9;">
                            <h3 style="margin: 0 0 18px 0; font-family: 'Montserrat', Arial, sans-serif; font-size: 18px; font-weight: 700; color: #1F2D3D;">
                                Pourquoi les entreprises CVC rejoignent <span style="color: #D59B2B;">Gainable.fr</span> :
                            </h3>

                            <!-- Avantage 1 : Zéro commission, zéro cryptage, zéro revente, exclusivité B2B & B2C -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 2px solid #D59B2B; border-radius: 12px; margin-bottom: 11px; box-shadow: 0 4px 12px rgba(213, 155, 43, 0.10);">
                                <tr>
                                    <td style="padding: 16px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top: 5px;"><div style="width: 9px; height: 9px; border-radius: 50%; background-color: #D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size: 14.5px; font-weight: 700; color: #1F2D3D; margin-bottom: 5px;">Zéro commission, aucun cryptage &amp; exclusivité totale des demandes</div>
                                                    <div style="font-size: 13px; line-height: 1.6; color: #475569;">
                                                        <strong>Aucune commission</strong> sur vos chantiers, <strong>aucun cryptage ni masquage de vos coordonnées</strong> (téléphone, email et site web affichés en clair) et <strong>aucune revente de contacts</strong> : chaque demande de devis (Gainable, VRV, Monosplit, PAC) vous arrive en <strong>exclusivité totale</strong>.<br />
                                                        <span style="color: #1F2D3D; font-weight: 700;">Notre seul objectif :</span> booster votre visibilité et faire de <strong>Gainable.fr la référence du CVC</strong> pour la mise en relation directe <strong>B2B et B2C</strong>.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Avantage 2 : Label Expert Vérifié -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; margin-bottom: 11px;">
                                <tr>
                                    <td style="padding: 15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top: 5px;"><div style="width: 9px; height: 9px; border-radius: 50%; background-color: #D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size: 14px; font-weight: 700; color: #1F2D3D; margin-bottom: 4px;">Label « Expert Vérifié » &amp; nombre de places limité par secteur</div>
                                                    <div style="font-size: 13px; line-height: 1.55; color: #64748B;">
                                                        Vérification humaine de votre structure (assurances, immatriculation, qualifications fluides) sur <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=avantage_expert_verifie&amp;to=labels" target="_blank" style="color: #1F2D3D; font-weight: 700; text-decoration: underline;">notre charte Expert Vérifié</a> pour rassurer vos clients et défendre vos marges.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Avantage 3 : 120 articles SEO + FR / CH / BE / DuctedExpert -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;">
                                <tr>
                                    <td style="padding: 15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top: 5px;"><div style="width: 9px; height: 9px; border-radius: 50%; background-color: #D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size: 14px; font-weight: 700; color: #1F2D3D; margin-bottom: 4px;">Jusqu'à 120 articles optimisés SEO &amp; rayonnement FR / CH / BE</div>
                                                    <div style="font-size: 13px; line-height: 1.55; color: #64748B;">
                                                        Positionnez votre entreprise sur Google localement et nationalement (<img src="https://flagcdn.com/w20/fr.png" alt="FR" width="14" style="display:inline-block;vertical-align:middle;" /> France, <img src="https://flagcdn.com/w20/ch.png" alt="CH" width="14" style="display:inline-block;vertical-align:middle;" /> Suisse, <img src="https://flagcdn.com/w20/be.png" alt="BE" width="14" style="display:inline-block;vertical-align:middle;" /> Belgique, <img src="https://flagcdn.com/w20/ca.png" alt="CA" width="14" style="display:inline-block;vertical-align:middle;" /> Canada) et à l'international sur <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=lien_ductedexpert&amp;to=ductedexpert" target="_blank" style="color: #1F2D3D; font-weight: 700; text-decoration: underline;">DuctedExpert.com</a>.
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
                         BLOC 5 (BAS DU MAIL) : PRISE DE RDV / DEMANDE DE DÉMO (GAINABLE.FR/DEMO) + INSCRIPTION
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color: #1F2D3D; padding: 36px 36px; color: #FFFFFF;">
                            <div style="text-align: center; margin-bottom: 10px;">
                                <span style="display: inline-block; background-color: rgba(213, 155, 43, 0.2); color: #D59B2B; font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; padding: 5px 14px; border-radius: 999px;">
                                    PRISE DE RDV EN LIGNE • DÉMONSTRATION 15 MINUTES
                                </span>
                            </div>

                            <h3 style="margin: 0 0 12px 0; font-family: 'Montserrat', Arial, sans-serif; font-size: 20px; font-weight: 700; color: #FFFFFF; text-align: center; line-height: 1.35;">
                                Demandez votre <span style="color: #D59B2B;">démonstration personnalisée</span> ou rejoignez le réseau :
                            </h3>

                            <p style="margin: 0 auto 22px auto; max-width: 500px; font-size: 13.5px; line-height: 1.6; color: #CBD5E1; text-align: center;">
                                Choisissez un créneau de 15 minutes sur <strong>Gainable.fr/demo</strong> pour vérifier la disponibilité de votre secteur et découvrir concrètement comment attirer plus de chantiers Gainable, VRV et Climatisation.
                            </p>

                            <!-- Étapes rapides -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 14px;">
                                <tr>
                                    <td width="40" valign="top"><div style="width: 28px; height: 28px; line-height: 28px; border-radius: 50%; background-color: #D59B2B; color: #1F2D3D; text-align: center; font-weight: 800; font-size: 13px;">1</div></td>
                                    <td valign="top" style="font-size: 13.5px; color: #E2E8F0; line-height: 1.55;">
                                        <strong>Prise de RDV / Demande de démo :</strong> réservez votre créneau en direct sur <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=step_demo_url&amp;to=demo" target="_blank" style="color: #D59B2B; font-weight: 700; text-decoration: underline;">https://www.gainable.fr/demo</a>
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 24px;">
                                <tr>
                                    <td width="40" valign="top"><div style="width: 28px; height: 28px; line-height: 28px; border-radius: 50%; background-color: #D59B2B; color: #1F2D3D; text-align: center; font-weight: 800; font-size: 13px;">2</div></td>
                                    <td valign="top" style="font-size: 13.5px; color: #E2E8F0; line-height: 1.55;">
                                        <strong>Inscription directe ou question :</strong> sur <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=step_inscription_url&amp;to=inscription" target="_blank" style="color: #FFFFFF; font-weight: 700; text-decoration: underline;">https://www.gainable.fr/inscription</a> ou par email à <a href="mailto:contact@gainable.fr?subject=Demande%20D%C3%A9mo%20%2F%20Adh%C3%A9sion%20Entreprise%20CVC%20-%20Gainable.fr" style="color: #D59B2B; font-weight: 700; text-decoration: underline;">contact@gainable.fr</a>.
                                    </td>
                                </tr>
                            </table>

                            <!-- Double CTA Bas : Démo + Inscription -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-bottom: 12px;">
                                        <!--[if mso]>
                                        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="https://www.gainable.fr/api/track-click?c=${c.code}&btn=cta_bas_demo&to=${c.ctaBottomPrimaryTarget}" style="height:52px;v-text-anchor:middle;width:440px;" arcsize="50%" stroke="f" fillcolor="#D59B2B">
                                            <w:anchorlock/>
                                            <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${c.ctaBottomPrimary}</center>
                                        </v:roundrect>
                                        <![endif]-->
                                        <!--[if !mso]><!-- -->
                                        <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=cta_bas_demo&amp;to=${c.ctaBottomPrimaryTarget}" target="_blank" class="pill-btn" style="display: inline-block; background-color: #D59B2B; color: #FFFFFF; font-family: 'Montserrat', Arial, sans-serif; font-size: 14.5px; font-weight: 700; text-decoration: none; padding: 16px 34px; border-radius: 999px; box-shadow: 0 8px 22px rgba(213, 155, 43, 0.35);">
                                            ${c.ctaBottomPrimary}
                                        </a>
                                        <!--<![endif]-->
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center">
                                        <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=cta_bas_inscription&amp;to=${c.ctaBottomSecondaryTarget}" target="_blank" class="pill-btn" style="display: inline-block; background-color: #FFFFFF; color: #1F2D3D; font-family: 'Montserrat', Arial, sans-serif; font-size: 12.5px; font-weight: 700; text-decoration: none; padding: 11px 26px; border-radius: 999px;">
                                            ${c.ctaBottomSecondary}
                                        </a>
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
                            <p style="margin: 0 0 6px 0; font-size: 14px; font-weight: 700; color: #FFFFFF;">Gainable.fr &bull; France, Suisse &amp; Belgique &bull; DuctedExpert.com</p>
                            <p style="margin: 0 0 12px 0;">
                                <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=footer_pourquoi&amp;to=pourquoi" target="_blank" style="color: #D59B2B; text-decoration: none; font-weight: 700;">Pourquoi Gainable.fr</a>
                                &nbsp;&bull;&nbsp;
                                <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=footer_demo&amp;to=demo" target="_blank" style="color: #D59B2B; text-decoration: none; font-weight: 700;">www.gainable.fr/demo</a>
                                &nbsp;&bull;&nbsp;
                                <a href="https://www.gainable.fr/api/track-click?c=${c.code}&amp;btn=footer_inscription&amp;to=inscription" target="_blank" style="color: #D59B2B; text-decoration: none; font-weight: 700;">www.gainable.fr/inscription</a>
                                &nbsp;&bull;&nbsp;
                                <a href="mailto:contact@gainable.fr" style="color: #D59B2B; text-decoration: none; font-weight: 700;">contact@gainable.fr</a>
                            </p>
                            <div style="border-top: 1px solid #293849; padding-top: 12px; margin-top: 8px; font-size: 11px; color: #94A3B8;">
                                Communication professionnelle adressée aux entreprises de climatisation, génie climatique et CVC (France, Suisse, Belgique).<br />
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
    const html = renderEmailHtml(c);
    fs.writeFileSync(path.join(OUT_DIR, c.file), html, "utf8");
    fs.writeFileSync(path.join(PUB_DIR, c.pubFile), html, "utf8");
    console.log(`Generated ${c.file} -> /emails-cvc/${c.pubFile}`);
}
