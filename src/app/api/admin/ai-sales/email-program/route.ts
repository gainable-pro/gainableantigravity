import { NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { ensureAiSalesSeeded, resolveStrictBrandIdentity } from "@/lib/ai-sales/market-playbooks";
import { buildProMarketingEmailHtml } from "@/lib/ai-sales/pro-html-email-template";

export const dynamic = "force-dynamic";

function renderCharterEmailHtml(params: {
    countryCode: string;
    lang: string;
    bodyText: string;
    useShort30s: boolean;
    srcTag: string;
    heroBadgeOverride?: string;
    heroTitleLine1Override?: string;
    heroTitleLine2Override?: string;
}): { html: string; landingUrl: string; trackedUrl: string; brandName: string } {
    const id = resolveStrictBrandIdentity(params.countryCode, params.lang);
    const landingUrl = params.useShort30s ? id.shortVideoSiteUrl : id.fullVideoSiteUrl;
    const trackedUrl = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(params.srcTag)}&dest=${encodeURIComponent(landingUrl)}`;
    const unsubscribeUrl = "https://www.gainable.fr/api/desinscription?email={EMAIL}";

    const rendered = buildProMarketingEmailHtml({
        countryCode: params.countryCode,
        lang: params.lang,
        bodyText: params.bodyText,
        useShort30s: params.useShort30s,
        videoTrackingUrl: trackedUrl,
        unsubscribeUrl,
        heroBadgeOverride: params.heroBadgeOverride,
        heroTitleLine1Override: params.heroTitleLine1Override,
        heroTitleLine2Override: params.heroTitleLine2Override,
    });

    return { html: rendered.html, landingUrl, trackedUrl, brandName: id.brandName };
}

export interface RawProgramEntry {
    id: string;
    countryCode: string;
    flag: string;
    lang: string;
    languageLabel: string;
    waveKey: "dec_w3" | "dec_w4" | "jan" | "feb";
    scheduledDate: string;
    phaseBadge: string;
    recipientPoolCount: number;
    defaultVideo: "short" | "presentation";
    heroBadge: string;
    heroLine1: string;
    heroLine2: string;
    subject: string;
    body: string;
    frenchMirror: string | null;
}

/**
 * 32-Email Full Multilingual Program (4 waves × 8 markets = 32 Pro 5-Block HTML Emails):
 * - Wave 1 (dec_w3): Avant-dernière semaine de Décembre -> Mardi 22 & Mercredi 23 Décembre 2026 (Spécial Bonnes Fêtes + Short 30s)
 * - Wave 2 (dec_w4): Dernière semaine de Décembre (entre Noël et Nouvel An) -> Mardi 29 & Mercredi 30 Décembre 2026 (Bilan calme CVC, unicité & cap 2027 + Présentation 1 min)
 * - Wave 3 (jan): Janvier -> Mardi 05 & Mardi 19 Janvier 2027 (Nouvelle année, nouvelle stratégie : Smartphone, Google, Réseaux & Agents IA + Short 30s)
 * - Wave 4 (feb): Février -> Mardi 02 & Mardi 16 Février 2027 (Verrouiller son secteur à 0% commission avant le printemps + Présentation 1 min)
 */
const RAW_PROGRAM: RawProgramEntry[] = [
    // =========================================================================
    // 1. FRANCE — GAINABLE.FR (Français • 9 614 entreprises CVC vérifiées)
    // =========================================================================
    {
        id: "fr_dec_22",
        countryCode: "FR",
        flag: "🇫🇷",
        lang: "fr",
        languageLabel: "Français (Gainable.fr)",
        waveKey: "dec_w3",
        scheduledDate: "Mardi 22 & Mercredi 23 Décembre 2026 • 08h45",
        phaseBadge: "Avant-dernière sem. Décembre — Bonnes Fêtes CVC",
        recipientPoolCount: 9614,
        defaultVideo: "short",
        heroBadge: "GAINABLE.FR • BONNES FÊTES DE FIN D'ANNÉE & CHANTIERS CVC",
        heroLine1: "BONNES FÊTES DE FIN D'ANNÉE",
        heroLine2: "& PLEIN DE BEAUX CHANTIERS EN 2027",
        subject: "Bonnes fêtes à l'équipe {{Nom_Societe}} & vos chantiers sur {{Ville}}",
        body: `Bonjour,\n\nÀ quelques jours de Noël, toute notre équipe tenait à vous souhaiter d'excellentes fêtes de fin d'année ainsi qu'une très belle suite remplie de chantiers rentables en climatisation gainable, VRV/DRV, multi-split et PAC sur {{Ville}}.\n\nCette avant-dernière semaine de décembre est souvent un moment un peu plus calme côté pose, idéal pour prendre 30 secondes de recul. Aujourd'hui, particuliers, architectes et pros cherchent tout sur leur téléphone : Google, Facebook, Instagram, LinkedIn et désormais les agents IA. Il faut être visible partout, et nous sommes là pour vous conseiller.\n\nSur Gainable.fr, {{Nom_Societe}} devient la référence vérifiée sur {{Ville}} avec 0 % de commission sur vos devis.\n\nJe vous laisse découvrir notre format court de 30 secondes ci-dessous — très belles fêtes à toute votre équipe !\n\nL'équipe Conseil Gainable.fr`,
        frenchMirror: null,
    },
    {
        id: "fr_dec_29",
        countryCode: "FR",
        flag: "🇫🇷",
        lang: "fr",
        languageLabel: "Français (Gainable.fr)",
        waveKey: "dec_w4",
        scheduledDate: "Mardi 29 & Mercredi 30 Décembre 2026 • 09h15",
        phaseBadge: "Dernière sem. Décembre (Entre Noël & An) — Cap 2027",
        recipientPoolCount: 9614,
        defaultVideo: "presentation",
        heroBadge: "TRÊVE DE FIN D'ANNÉE • PRÉPARER 2027 AU CALME",
        heroLine1: "VOTRE SAVOIR-FAIRE EST UNIQUE",
        heroLine2: "PRÉPAREZ VOTRE NOUVELLE STRATÉGIE 2027",
        subject: "Entre Noël et le Nouvel An : 1 minute pour préparer vos chantiers 2027 sur {{Ville}}",
        body: `Bonjour,\n\nJ'espère que vous passez de très belles fêtes de fin d'année !\n\nLa dernière semaine de décembre, entre Noël et le Jour de l'An, est souvent la seule semaine de l'année où un dirigeant CVC a enfin l'esprit au calme pour penser à la suite. Votre savoir-faire terrain en gainable, split, VRV et PAC chez {{Nom_Societe}} est unique : personne d'autre ne le mettra en valeur à votre place, le vrai changement vient de vous.\n\nPour éviter les baisses d'activité et ne plus jamais partager un client avec 5 concurrents, notre équipe Conseil vous accompagne pour faire de {{Nom_Societe}} LA référence n°1 sur Google, les réseaux et les IA autour de {{Ville}}, à 0 % de commission.\n\nProfitez de cette semaine calme pour regarder notre présentation d'1 minute et réserver votre secteur pour 2027 !\n\nMeilleurs vœux d'avance et plein de beaux chantiers,\nL'équipe Conseil Gainable.fr`,
        frenchMirror: null,
    },
    {
        id: "fr_jan_2027",
        countryCode: "FR",
        flag: "🇫🇷",
        lang: "fr",
        languageLabel: "Français (Gainable.fr)",
        waveKey: "jan",
        scheduledDate: "Mardi 05 & Mardi 19 Janvier 2027 • 08h45",
        phaseBadge: "Janvier 2027 — Nouvelle Année, Mobile & Agents IA",
        recipientPoolCount: 9614,
        defaultVideo: "short",
        heroBadge: "NOUVELLE ANNÉE 2027 • GOOGLE, RÉSEAUX & AGENTS IA",
        heroLine1: "NOUVELLE ANNÉE, NOUVELLE STRATÉGIE",
        heroLine2: "SOYEZ VISIBLE PARTOUT SUR SMARTPHONE",
        subject: "Bonne année {{Nom_Societe}} ! Qui sort en n°1 en clim & gainable sur {{Ville}} ?",
        body: `Bonjour et tous nos meilleurs vœux de santé, de réussite et de beaux chantiers pour cette nouvelle année !\n\nNouvelle année, nouvelle stratégie : aujourd'hui, qu'il s'agisse d'un gainable Airzone, d'un multi-split ou d'un lot tertiaire VRV, vos futurs clients dégainent leur téléphone sur Google, Facebook, Instagram, LinkedIn et demandent même aux agents IA qui contacter sur {{Ville}}.\n\nQuand on est sur les chantiers, impossible d'être partout tout seul. Nous sommes là pour vous conseiller et propulser {{Nom_Societe}} avec jusqu'à 120 articles SEO locaux et 0 % de commission sur vos travaux.\n\nProfite-t-on du calme de janvier pour faire un point de 10 minutes sur le secteur de {{Ville}} ?\n\nL'équipe Conseil Gainable.fr`,
        frenchMirror: null,
    },
    {
        id: "fr_fev_2027",
        countryCode: "FR",
        flag: "🇫🇷",
        lang: "fr",
        languageLabel: "Français (Gainable.fr)",
        waveKey: "feb",
        scheduledDate: "Mardi 02 & Mardi 16 Février 2027 • 08h45",
        phaseBadge: "Février 2027 — Verrouiller sa ville avant le Printemps",
        recipientPoolCount: 9614,
        defaultVideo: "presentation",
        heroBadge: "DERNIÈRE LIGNE DROITE HIVER • AVANT LE PRINTEMPS CVC",
        heroLine1: "FINI LES BAISSES D'ACTIVITÉ",
        heroLine2: "BLOQUEZ VOTRE SECTEUR AVANT MARS",
        subject: "Anticiper vos devis gainable, VRV & PAC du printemps sur {{Ville}}",
        body: `Bonjour,\n\nFévrier est le dernier mois calme en génie climatique avant le retour des premières demandes de climatisation gainable, splits et PAC du printemps.\n\nLes entreprises CVC qui signent les plus beaux chantiers en direct (avec leurs coordonnées en clair et 0 % de commission) sont celles qui ont verrouillé leur présence Google et IA dès février. Votre savoir-faire sur {{Ville}} mérite d'être en tête.\n\nSouhaitez-vous vérifier la disponibilité de {{Ville}} pour {{Nom_Societe}} avant la reprise de mars ?\n\nL'équipe Conseil Gainable.fr`,
        frenchMirror: null,
    },

    // =========================================================================
    // 2. SUISSE — GAINABLE.CH (Français • 844 entreprises CVC vérifiées)
    // =========================================================================
    {
        id: "ch_dec_22",
        countryCode: "CH",
        flag: "🇨🇭",
        lang: "fr",
        languageLabel: "Français Suisse (Gainable.ch)",
        waveKey: "dec_w3",
        scheduledDate: "Mardi 22 & Mercredi 23 Décembre 2026 • 09h00",
        phaseBadge: "Avant-dernière sem. Décembre — Belles Fêtes Suisse",
        recipientPoolCount: 844,
        defaultVideo: "short",
        heroBadge: "GAINABLE.CH • BELLES FÊTES & RÉSEAU SUISSE CVC",
        heroLine1: "BELLES FÊTES DE FIN D'ANNÉE",
        heroLine2: "& BEAUX PROJETS CVC EN SUISSE",
        subject: "Belles fêtes à l'équipe {{Nom_Societe}} & vos projets CVC sur {{Ville}}",
        body: `Bonjour,\n\nÀ l'approche de Noël, toute l'équipe de Gainable.ch vous souhaite de très belles fêtes de fin d'année ainsi qu'une nouvelle année riche en beaux projets de climatisation gainable, systèmes VRV et pompes à chaleur sur {{Ville}}.\n\nCes semaines d'hiver plus calmes offrent le moment idéal pour découvrir en 30 secondes comment les propriétaires, régies et architectes suisses recherchent aujourd'hui leur installateur sur smartphone (Google, LinkedIn, réseaux sociaux et agents IA).\n\nNous sommes là pour vous conseiller afin de positionner {{Nom_Societe}} comme la référence vérifiée de votre canton, avec 0 % de commission sur vos soumissions.\n\nTrès belles fêtes de fin d'année,\nL'équipe Conseil Gainable.ch`,
        frenchMirror: null,
    },
    {
        id: "ch_dec_29",
        countryCode: "CH",
        flag: "🇨🇭",
        lang: "fr",
        languageLabel: "Français Suisse (Gainable.ch)",
        waveKey: "dec_w4",
        scheduledDate: "Mardi 29 & Mercredi 30 Décembre 2026 • 09h30",
        phaseBadge: "Dernière sem. Décembre (Entre Noël & An) — Cap 2027 CH",
        recipientPoolCount: 844,
        defaultVideo: "presentation",
        heroBadge: "GAINABLE.CH • PRÉPARER 2027 SANS INTERMÉDIAIRE",
        heroLine1: "EXIGENCE & SAVOIR-FAIRE SUISSE",
        heroLine2: "PRENEZ UNE LONGUEUR D'AVANCE POUR 2027",
        subject: "Préparer 2027 au calme : devenir la référence CVC sur {{Ville}} — Gainable.ch",
        body: `Bonjour,\n\nEntre Noël et Nouvel An, le rythme des chantiers ralentit enfin et laisse quelques minutes pour préparer la stratégie de la nouvelle année.\n\nLa qualité d'exécution de {{Nom_Societe}} est unique, et le choix d'accélérer votre visibilité directe ne dépend que de vous. Sur Gainable.ch, vos coordonnées sont affichées en clair (0 % de commission, aucune revente de contact) et votre entreprise rayonne sur Google et les moteurs IA dans votre canton.\n\nDécouvrez notre présentation complète d'1 minute ci-dessous pour positionner {{Nom_Societe}} dès ce début d'année sur {{Ville}}.\n\nMeilleurs vœux pour 2027,\nL'équipe Conseil Gainable.ch`,
        frenchMirror: null,
    },
    {
        id: "ch_jan_2027",
        countryCode: "CH",
        flag: "🇨🇭",
        lang: "fr",
        languageLabel: "Français Suisse (Gainable.ch)",
        waveKey: "jan",
        scheduledDate: "Mardi 05 & Mardi 19 Janvier 2027 • 09h00",
        phaseBadge: "Janvier 2027 — Nouvelle Stratégie Mobile & IA Suisse",
        recipientPoolCount: 844,
        defaultVideo: "short",
        heroBadge: "NOUVELLE ANNÉE 2027 • VISIBILITÉ GOOGLE & IA EN SUISSE",
        heroLine1: "NOUVELLE ANNÉE, NOUVELLE STRATÉGIE",
        heroLine2: "DEVENEZ LA RÉFÉRENCE CVC DE VOTRE CANTON",
        subject: "Bonne année 2027 : visibilité directe CVC & PAC sur {{Ville}} (Gainable.ch)",
        body: `Bonjour et meilleurs vœux de succès et de beaux chantiers pour 2027 !\n\nEn Suisse romande, propriétaires de villas, architectes et gérances passent désormais par leur téléphone — Google, réseaux professionnels et agents IA — avant de solliciter une soumission en gainable, VRV ou pompe à chaleur.\n\nNotre équipe Conseil s'occupe de déployer votre visibilité locale (jusqu'à 120 articles SEO dédiés) avec 0 % de commission sur vos travaux.\n\nProfitons-nous du calme de janvier pour faire le point en 10 minutes sur le secteur de {{Ville}} ?\n\nL'équipe Conseil Gainable.ch`,
        frenchMirror: null,
    },
    {
        id: "ch_fev_2027",
        countryCode: "CH",
        flag: "🇨🇭",
        lang: "fr",
        languageLabel: "Français Suisse (Gainable.ch)",
        waveKey: "feb",
        scheduledDate: "Mardi 02 & Mardi 16 Février 2027 • 09h00",
        phaseBadge: "Février 2027 — Sécuriser son canton avant le Printemps",
        recipientPoolCount: 844,
        defaultVideo: "presentation",
        heroBadge: "GAINABLE.CH • ANTICIPER LES SOUMISSIONS DU PRINTEMPS",
        heroLine1: "RÉSERVEZ VOTRE SECTEUR EN SUISSE",
        heroLine2: "SOUMISSIONS DIRECTES • 0 % COMMISSION",
        subject: "Sécuriser vos projets climatisation & PAC du printemps sur {{Ville}}",
        body: `Bonjour,\n\nFévrier est le moment clé pour verrouiller votre visibilité avant la reprise des projets de climatisation gainable, splits et PAC du printemps.\n\nSur Gainable.ch, le nombre d'experts vérifiés par secteur est volontairement maîtrisé afin de garantir des demandes directes et qualitatives.\n\nSouhaitez-vous réserver votre positionnement sur {{Ville}} pour {{Nom_Societe}} avant mars ?\n\nL'équipe Conseil Gainable.ch`,
        frenchMirror: null,
    },

    // =========================================================================
    // 3. BELGIQUE — GAINABLE.BE (Français • 333 entreprises HVAC vérifiées)
    // =========================================================================
    {
        id: "be_dec_22",
        countryCode: "BE",
        flag: "🇧🇪",
        lang: "fr",
        languageLabel: "Français Belgique (Gainable.be)",
        waveKey: "dec_w3",
        scheduledDate: "Mardi 22 & Mercredi 23 Décembre 2026 • 09h00",
        phaseBadge: "Avant-dernière sem. Décembre — Bonnes Fêtes Belgique",
        recipientPoolCount: 333,
        defaultVideo: "short",
        heroBadge: "GAINABLE.BE • BONNES FÊTES & CHANTIERS HVAC BELGIQUE",
        heroLine1: "BONNES FÊTES DE FIN D'ANNÉE",
        heroLine2: "& PLEIN DE CHANTIERS HVAC EN 2027",
        subject: "Bonnes fêtes à l'équipe {{Nom_Societe}} & vos chantiers HVAC sur {{Ville}}",
        body: `Bonjour,\n\nAvant Noël, toute notre équipe vous souhaite d'excellentes fêtes de fin d'année ainsi qu'une année 2027 remplie de beaux chantiers en climatisation gainable, systèmes VRV, multi-splits et pompes à chaleur sur {{Ville}} !\n\nDurant ces semaines d'hiver plus calmes en HVAC, prenez 30 secondes pour découvrir comment Gainable.be place votre entreprise là où particuliers et professionnels belges cherchent aujourd'hui sur leur smartphone : Google, Facebook, Instagram, LinkedIn et les agents IA.\n\n0 % de commission, coordonnées en clair et accompagnement Conseil dédié.\n\nTrès belles fêtes à toute votre équipe,\nL'équipe Conseil Gainable.be`,
        frenchMirror: null,
    },
    {
        id: "be_dec_29",
        countryCode: "BE",
        flag: "🇧🇪",
        lang: "fr",
        languageLabel: "Français Belgique (Gainable.be)",
        waveKey: "dec_w4",
        scheduledDate: "Mardi 29 & Mercredi 30 Décembre 2026 • 09h30",
        phaseBadge: "Dernière sem. Décembre (Entre Noël & An) — Cap 2027 BE",
        recipientPoolCount: 333,
        defaultVideo: "presentation",
        heroBadge: "GAINABLE.BE • PRÉPARER 2027 SANS COMMISSION",
        heroLine1: "VOTRE EXPERTISE HVAC EST UNIQUE",
        heroLine2: "DEVENEZ LA RÉFÉRENCE LOCALE EN BELGIQUE",
        subject: "Entre Noël et Nouvel An : votre stratégie HVAC 2027 sur {{Ville}} (Gainable.be)",
        body: `Bonjour,\n\nLa dernière semaine de décembre offre enfin un moment plus calme pour préparer la nouvelle année sans courir entre deux dépannages.\n\nVotre savoir-faire terrain chez {{Nom_Societe}} est unique, et le vrai changement part de vous : nouvelle année, nouvelle stratégie. Sur Gainable.be, fini les plateformes qui revendent le même devis à 5 concurrents : les clients de {{Ville}} vous contactent en direct à 0 % de commission.\n\nRegardez notre présentation d'1 minute ci-dessous pour positionner {{Nom_Societe}} dès janvier sur {{Ville}} !\n\nMeilleurs vœux d'avance,\nL'équipe Conseil Gainable.be`,
        frenchMirror: null,
    },
    {
        id: "be_jan_2027",
        countryCode: "BE",
        flag: "🇧🇪",
        lang: "fr",
        languageLabel: "Français Belgique (Gainable.be)",
        waveKey: "jan",
        scheduledDate: "Mardi 05 & Mardi 19 Janvier 2027 • 09h00",
        phaseBadge: "Janvier 2027 — Smartphone, Google & Agents IA Belgique",
        recipientPoolCount: 333,
        defaultVideo: "short",
        heroBadge: "NOUVELLE ANNÉE 2027 • GOOGLE, RÉSEAUX & IA EN BELGIQUE",
        heroLine1: "NOUVELLE ANNÉE, NOUVELLE STRATÉGIE",
        heroLine2: "SOYEZ N°1 EN CLIM & PAC SUR VOTRE ZONE",
        subject: "Bonne année 2027 : qui sort en tête en HVAC & clim sur {{Ville}} ?",
        body: `Bonjour et meilleurs vœux de réussite et de beaux chantiers pour cette nouvelle année 2027 !\n\nEn Belgique, particuliers, architectes et entreprises cherchent désormais leur installateur HVAC directement sur smartphone via Google, les réseaux sociaux et les agents IA.\n\nNous sommes là pour vous conseiller et propulser {{Nom_Societe}} en référence vérifiée sur {{Ville}} avec jusqu'à 120 articles SEO locaux et 0 % de commission.\n\nÉchange-t-on 10 minutes cette semaine pour bloquer votre zone autour de {{Ville}} ?\n\nL'équipe Conseil Gainable.be`,
        frenchMirror: null,
    },
    {
        id: "be_fev_2027",
        countryCode: "BE",
        flag: "🇧🇪",
        lang: "fr",
        languageLabel: "Français Belgique (Gainable.be)",
        waveKey: "feb",
        scheduledDate: "Mardi 02 & Mardi 16 Février 2027 • 09h00",
        phaseBadge: "Février 2027 — Verrouiller sa province avant le Printemps",
        recipientPoolCount: 333,
        defaultVideo: "presentation",
        heroBadge: "GAINABLE.BE • ANTICIPER LA REPRISE DU PRINTEMPS",
        heroLine1: "ANTICIPER LES DEVIS DU PRINTEMPS",
        heroLine2: "GAINABLE, VRV & PAC À 0 % COMMISSION",
        subject: "Sécuriser vos chantiers clim & PAC du printemps sur {{Ville}} — Gainable.be",
        body: `Bonjour,\n\nFévrier est la dernière fenêtre calme avant le redémarrage des demandes en climatisation gainable, multi-splits et pompes à chaleur en Belgique.\n\nPositionnez {{Nom_Societe}} dès maintenant sur Gainable.be pour recevoir vos demandes en exclusivité directe sur {{Ville}}, sans aucune commission.\n\nSouhaitez-vous vérifier la disponibilité de votre secteur cette semaine ?\n\nL'équipe Conseil Gainable.be`,
        frenchMirror: null,
    },

    // =========================================================================
    // 4. ALLEMAGNE — DUCTEDEXPERT.COM/DE (Deutsch • 2 329 Fachbetriebe)
    // =========================================================================
    {
        id: "de_dec_22",
        countryCode: "DE",
        flag: "🇩🇪",
        lang: "de",
        languageLabel: "Deutsch (DuctedExpert.com/de)",
        waveKey: "dec_w3",
        scheduledDate: "Mardi 22 & Mercredi 23 Décembre 2026 • 09h00",
        phaseBadge: "Avant-dernière sem. Décembre — Frohe Festtage (DE)",
        recipientPoolCount: 2329,
        defaultVideo: "short",
        heroBadge: "DUCTEDEXPERT.COM • FROHE WEIHNACHTEN & STARKE PROJEKTE 2027",
        heroLine1: "FROHE FESTTAGE FÜR IHR TEAM",
        heroLine2: "& VOLLE AUFTRAGSBÜCHER IM NEUEN JAHR",
        subject: "Frohe Weihnachten für das Team von {{Nom_Societe}} & erfolgreiche Projekte 2027",
        body: `Sehr geehrte Damen und Herren,\n\nkurz vor Weihnachten wünschen wir Ihnen und dem gesamten Team von {{Nom_Societe}} frohe, erholsame Festtage und ein erfolgreiches neues Jahr voller spannender Aufträge für Kanal-Klimaanlagen, VRF/VRV-Systeme, Multi-Split und Wärmepumpen in {{Ville}}!\n\nDie ruhigeren Tage vor dem Jahreswechsel bieten die perfekte Gelegenheit für einen kurzen 30-Sekunden-Blick über den Tellerrand: Heute suchen Privat- und Gewerbekunden überall auf dem Smartphone — bei Google, Facebook, Instagram, LinkedIn und über KI-Assistenten. Wir beraten und unterstützen Sie dabei, überall dort sichtbar zu sein.\n\nAuf DuctedExpert.com wird {{Nom_Societe}} zur geprüften Nr. 1 in {{Ville}} — mit 0 % Provision und 100 % direkten Kundenanfragen.\n\nHerzliche Weihnachtsgrüße\nIhr Beratungsteam von DuctedExpert.com`,
        frenchMirror:
            "[Semaine 22-23 Décembre — Allemand] Joyeux Noël à l'équipe {{Nom_Societe}} & beaux chantiers 2027 (Kanal-Klimaanlagen, VRF/VRV, Multi-Split, Wärmepumpen). Profiter de l'accalmie avant Noël pour voir la vidéo 30s : visibilité Smartphone, Google, réseaux et IA à 0 % de commission sur DuctedExpert.com/de.",
    },
    {
        id: "de_dec_29",
        countryCode: "DE",
        flag: "🇩🇪",
        lang: "de",
        languageLabel: "Deutsch (DuctedExpert.com/de)",
        waveKey: "dec_w4",
        scheduledDate: "Mardi 29 & Mercredi 30 Décembre 2026 • 09h30",
        phaseBadge: "Dernière sem. Décembre (Entre Noël & An) — Strategie 2027 (DE)",
        recipientPoolCount: 2329,
        defaultVideo: "presentation",
        heroBadge: "JAHRESWECHSEL 2026/2027 • NEUE STRATEGIE OHNE PROVISION",
        heroLine1: "IHR HANDWERK IST EINZIGARTIG",
        heroLine2: "DIE RICHTIGE WEICHENSTELLUNG FÜR 2027",
        subject: "Zwischen den Jahren: Neue Klima- & Wärmepumpen-Strategie 2027 in {{Ville}}",
        body: `Sehr geehrte Damen und Herren,\n\ndie ruhige Woche zwischen Weihnachten und Neujahr ist oft der einzige Moment im Jahr, in dem man fernab vom Baustellenstress in Ruhe das kommende Jahr planen kann.\n\nDie Fachkompetenz von {{Nom_Societe}} ist einzigartig — und echter Wandel beginnt immer mit einer eigenen neuen Strategie. Statt überteuerte Leads mit 5 Wettbewerbern zu teilen, positioniert DuctedExpert.com Ihren Betrieb direkt auf Google und in KI-Suchsystemen für {{Ville}}, komplett ohne Provision.\n\nNutzen Sie die ruhigen Tage für unsere 1-Minuten-Präsentation auf Deutsch und sichern Sie sich Ihren Standort für 2027 direkt online.\n\nGuten Rutsch und viel Erfolg im neuen Jahr!\nIhr Beratungsteam von DuctedExpert.com`,
        frenchMirror:
            "[Semaine 29-30 Décembre — Allemand] Entre Noël et le Nouvel An : seul moment calme loin du stress chantier pour planifier 2027. Votre savoir-faire est unique, le changement part de votre propre stratégie. Vidéo 1 min en allemand + inscription directe en ligne sans commission sur DuctedExpert.com/de.",
    },
    {
        id: "de_jan_2027",
        countryCode: "DE",
        flag: "🇩🇪",
        lang: "de",
        languageLabel: "Deutsch (DuctedExpert.com/de)",
        waveKey: "jan",
        scheduledDate: "Mardi 05 & Mardi 19 Janvier 2027 • 09h00",
        phaseBadge: "Janvier 2027 — Smartphone, Google & KI-Suche (DE)",
        recipientPoolCount: 2329,
        defaultVideo: "short",
        heroBadge: "NEUES JAHR 2027 • GOOGLE, SOCIAL MEDIA & KI-SICHTBARKEIT",
        heroLine1: "NEUES JAHR, NEUE STRATEGIE",
        heroLine2: "ÜBERALL SICHTBAR AUF DEM SMARTPHONE",
        subject: "Frohes neues Jahr! Wer wird 2027 als Nr. 1 für Klimatechnik in {{Ville}} gefunden?",
        body: `Sehr geehrte Damen und Herren,\n\nwir wünschen Ihnen ein gesundes und auftragsreiches neues Jahr 2027!\n\nBauherren, Architekten und Unternehmen suchen Fachbetriebe für Kanal-Klimaanlagen, VRF-Systeme und Wärmepumpen heute mobil auf Google, LinkedIn, Instagram und immer häufiger über KI-Assistenten. Unser Team sorgt mit bis zu 120 lokalen SEO-Fachartikeln dafür, dass {{Nom_Societe}} in {{Ville}} ganz oben steht — bei 0 % Provision.\n\nSehen Sie sich unser 30-Sekunden-Kurzvideo an und tragen Sie Ihren Fachbetrieb für {{Ville}} ein.\n\nMit freundlichen Grüßen\nIhr Beratungsteam von DuctedExpert.com`,
        frenchMirror:
            "[Janvier 2027 — Allemand] Bonne année 2027 ! Être trouvé n°1 sur mobile (Google, LinkedIn, Insta & assistants IA) avec jusqu'à 120 articles SEO locaux et 0 % de commission sur DuctedExpert.com/de.",
    },
    {
        id: "de_fev_2027",
        countryCode: "DE",
        flag: "🇩🇪",
        lang: "de",
        languageLabel: "Deutsch (DuctedExpert.com/de)",
        waveKey: "feb",
        scheduledDate: "Mardi 02 & Mardi 16 Février 2027 • 09h00",
        phaseBadge: "Février 2027 — Gebiet sichern vor dem Frühjahr (DE)",
        recipientPoolCount: 2329,
        defaultVideo: "presentation",
        heroBadge: "FRÜHJAHRS-VORBEREITUNG • DIREKTANFRAGEN OHNE PROVISION",
        heroLine1: "KEINE FLUT AN BILLIG-LEADS MEHR",
        heroLine2: "STANDORT VOR DEM FRÜHJAHR SICHERN",
        subject: "Vor dem Frühjahrsgeschäft: Direkte Klima- & Wärmepumpen-Anfragen in {{Ville}}",
        body: `Sehr geehrte Damen und Herren,\n\nder Februar ist das ideale Zeitfenster, bevor im Frühjahr die Nachfrage nach Klimaanlagen, Multi-Split- und VRF-Systemen wieder stark anzieht.\n\nSichern Sie {{Nom_Societe}} jetzt den Status als geprüfter Referenzbetrieb in {{Ville}} auf DuctedExpert.com — mit offen sichtbaren Kontaktdaten und 0 % Provision.\n\nAlle Details sehen Sie in unserer 1-Minuten-Präsentation auf Deutsch.\n\nMit freundlichen Grüßen\nIhr Beratungsteam von DuctedExpert.com`,
        frenchMirror:
            "[Février 2027 — Allemand] Dernier mois calme avant la reprise du printemps : sécuriser le statut d'entreprise vérifiée à {{Ville}} avec coordonnées en clair et 0 % de commission sur DuctedExpert.com/de.",
    },

    // =========================================================================
    // 5. FINLANDE — DUCTEDEXPERT.COM/FI (Suomi • 294 LVI-yritystä)
    // =========================================================================
    {
        id: "fi_dec_22",
        countryCode: "FI",
        flag: "🇫🇮",
        lang: "fi",
        languageLabel: "Suomi / Finnois (DuctedExpert.com/fi)",
        waveKey: "dec_w3",
        scheduledDate: "Mardi 22 & Mercredi 23 Décembre 2026 • 09h00",
        phaseBadge: "Avant-dernière sem. Décembre — Hyvää Joulua (FI)",
        recipientPoolCount: 294,
        defaultVideo: "short",
        heroBadge: "DUCTEDEXPERT.COM • HYVÄÄ JOULUA & KANNATTAVIA LVI-URAKOITA",
        heroLine1: "HYVÄÄ JOULUNAIKAA TIIMILLENNE",
        heroLine2: "& TÄYSIÄ TILAUSKIRJOJA VUODELLE 2027",
        subject: "Hyvää joulunaikaa {{Nom_Societe}} -tiimille & menestystä vuodelle 2027",
        body: `Hei,\n\nJoulun alla haluamme toivottaa koko {{Nom_Societe}} -tiimille rauhallista joulunaikaa sekä menestyksekästä uutta vuotta täynnä kannattavia kanavoidun ilmastoinnin, VRF-, multi-split-, ILP- ja VILP-urakoita alueella {{Ville}}!\n\nJoulukuun rauhallisemmat viikot ovat hyvä hetki katsoa 30 sekunnissa, miten asiakkaat etsivät nyt tekijää puhelimella — Googlessa, Facebookissa, Instagramissa, LinkedInissä ja tekoälyhauissa. Olemme täällä neuvomassa ja hoitamassa näkyvyyden puolestanne 0 % komissiolla.\n\nLämpimin jouluterveisin,\nDuctedExpert.com Neuvontatiimi`,
        frenchMirror:
            "[Semaine 22-23 Décembre — Finnois] Joyeux Noël à l'équipe {{Nom_Societe}} & beaux chantiers 2027 (clim gainable, VRF, multi-split, ILP/VILP). Découvrir en 30s la visibilité mobile, Google, réseaux et IA à 0 % de commission sur DuctedExpert.com/fi.",
    },
    {
        id: "fi_dec_29",
        countryCode: "FI",
        flag: "🇩🇰".replace("🇩🇰", "🇫🇮"),
        lang: "fi",
        languageLabel: "Suomi / Finnois (DuctedExpert.com/fi)",
        waveKey: "dec_w4",
        scheduledDate: "Mardi 29 & Mercredi 30 Décembre 2026 • 09h30",
        phaseBadge: "Dernière sem. Décembre (Välipäivät) — Strategia 2027 (FI)",
        recipientPoolCount: 294,
        defaultVideo: "presentation",
        heroBadge: "VUODENVAIHDE 2026/2027 • UUSI LVI-KASVUSTRATEGIA",
        heroLine1: "AMMATTITAITONNE ON AINUTLAATUISTA",
        heroLine2: "RAKENNA VUODEN 2027 KÄRKIPAIKKA NYT",
        subject: "Välipäivien rauhallinen hetki: uusi LVI-strategia vuodelle 2027 alueella {{Ville}}",
        body: `Hei,\n\nJoulun ja uudenvuoden välipäivät ovat usein vuoden ainoa rauhallinen hetki suunnitella tulevaa vuotta ilman työmaakiireitä.\n\nTeidän osaamisenne yrityksessä {{Nom_Societe}} on ainutlaatuista, ja todellinen muutos lähtee omasta uudesta strategiasta. DuctedExpert.com nostaa yrityksenne alueen {{Ville}} tarkastetuksi ykkösreferenssiksi Googlessa ja tekoälyhauissa — täysin 0 % komissiolla ja ilman jaettuja liidejä.\n\nKatso 1 minuutin suomenkielinen esittelyvideo ja varaa alueesi vuodelle 2027 verkossa.\n\nHyvää uutta vuotta 2027!\nDuctedExpert.com Neuvontatiimi`,
        frenchMirror:
            "[Semaine 29-30 Décembre — Finnois] Les jours calmes entre Noël et le Nouvel An ('välipäivät') : seul moment sans urgence chantier pour bâtir sa stratégie 2027. Vidéo 1 min en finnois + réservation en ligne à 0 % de commission sur DuctedExpert.com/fi.",
    },
    {
        id: "fi_jan_2027",
        countryCode: "FI",
        flag: "🇫🇮",
        lang: "fi",
        languageLabel: "Suomi / Finnois (DuctedExpert.com/fi)",
        waveKey: "jan",
        scheduledDate: "Mardi 05 & Mardi 19 Janvier 2027 • 09h00",
        phaseBadge: "Janvier 2027 — Puhelin, Google & Tekoäly (FI)",
        recipientPoolCount: 294,
        defaultVideo: "short",
        heroBadge: "UUSI VUOSI 2027 • GOOGLE-, SOME- & TEKOÄLYNÄKYVYYS",
        heroLine1: "UUSI VUOSI, UUSI STRATEGIA",
        heroLine2: "NÄY KAIKKIALLA PUHELIMESSA ILMAN KOMISSIOTA",
        subject: "Hyvää uutta vuotta! Kuka löytyy ykkösenä LVI- ja ILP-hauissa alueella {{Ville}}?",
        body: `Hei ja menestyksekästä uutta vuotta 2027!\n\nKotitaloudet, isännöitsijät ja yritykset etsivät ilmastointi- ja lämpöpumppuammattilaisen nykyään suoraan puhelimella Googlessa, somessa ja tekoälyhauissa.\n\nJulkaisemme puolestanne jopa 120 paikallista SEO-artikkelia, jotta {{Nom_Societe}} nousee alueen {{Ville}} ykköseksi — 0 % komissiolla.\n\nKatso 30 sekunnin video ja liity mukaan suoraan verkossa.\n\nYstävällisin terveisin,\nDuctedExpert.com Neuvontatiimi`,
        frenchMirror:
            "[Janvier 2027 — Finnois] Bonne année 2027 ! Sortir n°1 sur téléphone (Google, réseaux et IA) avec jusqu'à 120 articles SEO locaux et 0 % de commission sur DuctedExpert.com/fi.",
    },
    {
        id: "fi_fev_2027",
        countryCode: "FI",
        flag: "🇫🇮",
        lang: "fi",
        languageLabel: "Suomi / Finnois (DuctedExpert.com/fi)",
        waveKey: "feb",
        scheduledDate: "Mardi 02 & Mardi 16 Février 2027 • 09h00",
        phaseBadge: "Février 2027 — Ennen kevätsesonkia (FI)",
        recipientPoolCount: 294,
        defaultVideo: "presentation",
        heroBadge: "HELMIKUU 2027 • VARMISTA ALUEESI ENNEN KEVÄTTÄ",
        heroLine1: "SUORAT TARJOUSPYYNNÖT KEVÄÄKSI",
        heroLine2: "0 % KOMISSIO • EI JAETTUJA LIIDEJÄ",
        subject: "Ennen kevään ILP- ja ilmastointisesonkia: varmista {{Ville}} yritykselle {{Nom_Societe}}",
        body: `Hei,\n\nHelmikuu on viimeinen rauhallinen hetki varmistaa näkyvyys ennen kuin kevään ilmalämpöpumppu- ja ilmastointikysyntä käynnistyy täydellä teholla.\n\nVarmista {{Nom_Societe}} -yritykselle vahva asema alueella {{Ville}} suoraan DuctedExpert.com/fi -sivustolla ilman välityspalkkioita.\n\nYstävällisin terveisin,\nDuctedExpert.com Neuvontatiimi`,
        frenchMirror:
            "[Février 2027 — Finnois] Dernier mois calme avant la saison de printemps ILP & climatisation : verrouiller {{Ville}} sans commission sur DuctedExpert.com/fi.",
    },

    // =========================================================================
    // 6. ESPAGNE — DUCTEDEXPERT.COM/ES (Español • 831 empresas instaladoras)
    // =========================================================================
    {
        id: "es_dec_22",
        countryCode: "ES",
        flag: "🇪🇸",
        lang: "es",
        languageLabel: "Español (DuctedExpert.com/es)",
        waveKey: "dec_w3",
        scheduledDate: "Mardi 22 & Mercredi 23 Décembre 2026 • 10h00",
        phaseBadge: "Avant-dernière sem. Décembre — Felices Fiestas (ES)",
        recipientPoolCount: 831,
        defaultVideo: "short",
        heroBadge: "DUCTEDEXPERT.COM • FELIZ NAVIDAD Y GRANDES OBRAS HVAC 2027",
        heroLine1: "FELICES FIESTAS A TODO SU EQUIPO",
        heroLine2: "Y UN 2027 LLENO DE OBRAS RENTABLES",
        subject: "Felices fiestas al equipo de {{Nom_Societe}} y grandes obras en {{Ville}}",
        body: `Hola,\n\nA pocos días de Navidad, todo nuestro equipo os desea unas muy felices fiestas y un nuevo año lleno de excelentes instalaciones de climatización por conductos, sistemas VRV/VRF, multi-split y aerotermia en {{Ville}}.\n\nEstas semanas más tranquilas de diciembre son ideales para ver en 30 segundos cómo particulares, arquitectos y empresas buscan hoy instalador desde el móvil — en Google, Facebook, Instagram, LinkedIn y agentes de IA. Estamos aquí para asesoraros con 0 % de comisión sobre vuestras obras.\n\n¡Muy felices fiestas!\nEquipo Asesor de DuctedExpert.com`,
        frenchMirror:
            "[Semaine 22-23 Décembre — Espagnol] Joyeuses fêtes à l'équipe {{Nom_Societe}} et belles installations 2027 (conductos, VRV/VRF, multi-split, aerotermia). Vidéo 30s en espagnol + 0 % de commission sur DuctedExpert.com/es.",
    },
    {
        id: "es_dec_29",
        countryCode: "ES",
        flag: "🇪🇸",
        lang: "es",
        languageLabel: "Español (DuctedExpert.com/es)",
        waveKey: "dec_w4",
        scheduledDate: "Mardi 29 & Mercredi 30 Décembre 2026 • 10h00",
        phaseBadge: "Dernière sem. Décembre (Fin de Año) — Estrategia 2027 (ES)",
        recipientPoolCount: 831,
        defaultVideo: "presentation",
        heroBadge: "FIN DE AÑO • NUEVA ESTRATEGIA SIN COMISIONES PARA 2027",
        heroLine1: "VUESTRO OFICIO ES ÚNICO",
        heroLine2: "EL CAMBIO EMPIEZA POR VUESTRA ESTRATEGIA",
        subject: "Antes de cerrar el año: 1 minuto para preparar vuestras obras 2027 en {{Ville}}",
        body: `Hola,\n\nLa última semana de diciembre, entre Navidad y Año Nuevo, es de los pocos momentos tranquilos del año para planificar sin las prisas de la obra.\n\nLa experiencia técnica de {{Nom_Societe}} es única y el verdadero cambio empieza por vosotros mismos: nuevo año, nueva estrategia. En DuctedExpert.com posicionamos vuestra empresa como referente verificado en {{Ville}} en Google y buscadores IA, con 0 % de comisión y sin compartir el cliente con 5 competidores.\n\nDescubrid nuestra presentación de 1 minuto en español y dad de alta vuestra empresa para 2027.\n\n¡Feliz entrada de año y muchos proyectos!\nEquipo Asesor de DuctedExpert.com`,
        frenchMirror:
            "[Semaine 29-30 Décembre — Espagnol] Dernière semaine de décembre entre Noël et Nouvel An : préparer 2027 au calme. Votre métier est unique, le changement part de vous. Vidéo 1 min en espagnol + inscription en ligne à 0 % de commission sur DuctedExpert.com/es.",
    },
    {
        id: "es_jan_2027",
        countryCode: "ES",
        flag: "🇪🇸",
        lang: "es",
        languageLabel: "Español (DuctedExpert.com/es)",
        waveKey: "jan",
        scheduledDate: "Mardi 05 & Mardi 19 Janvier 2027 • 10h00",
        phaseBadge: "Janvier 2027 — Móvil, Google, Redes e IA (ES)",
        recipientPoolCount: 831,
        defaultVideo: "short",
        heroBadge: "NUEVO AÑO 2027 • VISIBILIDAD EN GOOGLE, REDES Y AGENTES IA",
        heroLine1: "NUEVO AÑO, NUEVA ESTRATEGIA",
        heroLine2: "VISIBLES EN TODAS PARTES DESDE EL MÓVIL",
        subject: "¡Feliz 2027! ¿Quién aparece primero en climatización y conductos en {{Ville}}?",
        body: `Hola y feliz año 2027 lleno de salud y buenos proyectos,\n\nHoy cualquier presupuesto de conductos, VRV, split o aerotermia empieza en la pantalla de un móvil: Google, Instagram, Facebook, LinkedIn y ahora los asistentes de Inteligencia Artificial.\n\nImpulsamos a {{Nom_Societe}} con hasta 120 artículos SEO locales en {{Ville}} y contacto 100 % directo con 0 % de comisión.\n\nVed el vídeo corto de 30 segundos y asegurad vuestra zona antes de primavera.\n\nUn cordial saludo,\nEquipo Asesor de DuctedExpert.com`,
        frenchMirror:
            "[Janvier 2027 — Espagnol] Bonne année 2027 ! Sortir n°1 sur mobile (Google, réseaux et IA) avec jusqu'à 120 articles SEO locaux et 0 % de commission sur DuctedExpert.com/es.",
    },
    {
        id: "es_fev_2027",
        countryCode: "ES",
        flag: "🇪🇸",
        lang: "es",
        languageLabel: "Español (DuctedExpert.com/es)",
        waveKey: "feb",
        scheduledDate: "Mardi 02 & Mardi 16 Février 2027 • 10h00",
        phaseBadge: "Février 2027 — Asegurar zona antes de Primavera (ES)",
        recipientPoolCount: 831,
        defaultVideo: "presentation",
        heroBadge: "FEBRERO 2027 • ANTICIPAR LA CAMPAÑA DE CLIMATIZACIÓN",
        heroLine1: "NO ESPERÉIS AL PICO DE CALOR",
        heroLine2: "ASEGURAD VUESTRA CIUDAD A 0 % COMISIÓN",
        subject: "Anticipar las obras de conductos y aerotermia de primavera en {{Ville}}",
        body: `Hola,\n\nFebrero es el último mes tranquilo antes de que arranquen con fuerza los presupuestos de climatización por conductos, splits y aerotermia de primavera.\n\nQuienes cierran las mejores obras directas sin bajar márgenes son quienes posicionan su empresa en Google e IA en febrero. Registrad {{Nom_Societe}} directamente online en DuctedExpert.com/es.\n\nUn cordial saludo,\nEquipo Asesor de DuctedExpert.com`,
        frenchMirror:
            "[Février 2027 — Espagnol] Dernier mois calme avant la campagne de printemps : verrouiller {{Ville}} en ligne à 0 % de commission sur DuctedExpert.com/es.",
    },

    // =========================================================================
    // 7. ANGLAIS (UK / USA / CANADA) — DUCTEDEXPERT.COM/EN (5 706 contractors)
    // =========================================================================
    {
        id: "en_dec_22",
        countryCode: "GB",
        flag: "🇬🇧",
        lang: "en",
        languageLabel: "English — UK / USA / Canada (DuctedExpert.com/en)",
        waveKey: "dec_w3",
        scheduledDate: "Mardi 22 & Mercredi 23 Décembre 2026 • 09h30",
        phaseBadge: "Avant-dernière sem. Décembre — Happy Holidays (EN)",
        recipientPoolCount: 5706,
        defaultVideo: "short",
        heroBadge: "DUCTEDEXPERT.COM • HAPPY HOLIDAYS & PROFITABLE HVAC PROJECTS",
        heroLine1: "HAPPY HOLIDAYS TO YOUR ENTIRE TEAM",
        heroLine2: "& HIGH-MARGIN HVAC JOBS IN 2027",
        subject: "Happy Holidays to the {{Nom_Societe}} team & a strong 2027 in {{Ville}}",
        body: `Hi there,\n\nJust ahead of Christmas, our entire team wanted to wish everyone at {{Nom_Societe}} happy holidays and a prosperous New Year packed with high-margin concealed ducted AC, VRF/VRV, multi-split, and heat pump installations in {{Ville}}!\n\nThese quieter late-December days are a great moment to take a 30-second look at how homeowners, architects, and facility managers now find contractors on their phones — across Google, Facebook, Instagram, LinkedIn, and AI search assistants. We handle that visibility for you at 0% commission.\n\nWarm holiday wishes,\nThe DuctedExpert.com Advisory Team`,
        frenchMirror:
            "[Semaine 22-23 Décembre — Anglais UK/US/CA] Joyeuses fêtes à l'équipe {{Nom_Societe}} & chantiers rentables 2027 (clim gainable, VRF/VRV, multi-split, PAC). Vidéo 30s en anglais + visibilité mobile/Google/IA à 0 % de commission sur DuctedExpert.com/en.",
    },
    {
        id: "en_dec_29",
        countryCode: "GB",
        flag: "🇬🇧",
        lang: "en",
        languageLabel: "English — UK / USA / Canada (DuctedExpert.com/en)",
        waveKey: "dec_w4",
        scheduledDate: "Mardi 29 & Mercredi 30 Décembre 2026 • 09h30",
        phaseBadge: "Dernière sem. Décembre (Between Xmas & NY) — 2027 Plan (EN)",
        recipientPoolCount: 5706,
        defaultVideo: "presentation",
        heroBadge: "YEAR-END WINDOW • NEW 2027 STRATEGY WITH 0% COMMISSION",
        heroLine1: "YOUR CRAFTSMANSHIP IS UNIQUE",
        heroLine2: "REAL CHANGE STARTS WITH YOUR 2027 STRATEGY",
        subject: "Between Christmas & New Year: 1 minute to plan 2027 HVAC growth in {{Ville}}",
        body: `Hi there,\n\nThe quiet week between Christmas and New Year's Day is often the only time all year an HVAC business owner gets a breather to think strategically about the year ahead.\n\nWhat makes {{Nom_Societe}} stand out in the field is unique — and real growth comes from your own strategy, not from buying shared leads sold to 5 competitors. DuctedExpert.com positions your company as the go-to verified HVAC expert in {{Ville}} across Google and AI engines with 0% commission.\n\nWatch our 1-minute presentation below and lock in your territory online for 2027!\n\nHappy New Year in advance,\nThe DuctedExpert.com Advisory Team`,
        frenchMirror:
            "[Semaine 29-30 Décembre — Anglais UK/US/CA] Semaine calme entre Noël et le Nouvel An : 1 minute pour préparer la stratégie 2027 sans leads partagés et à 0 % de commission sur DuctedExpert.com/en.",
    },
    {
        id: "en_jan_2027",
        countryCode: "GB",
        flag: "🇬🇧",
        lang: "en",
        languageLabel: "English — UK / USA / Canada (DuctedExpert.com/en)",
        waveKey: "jan",
        scheduledDate: "Mardi 05 & Mardi 19 Janvier 2027 • 09h30",
        phaseBadge: "Janvier 2027 — Mobile, Socials & AI Search (EN)",
        recipientPoolCount: 5706,
        defaultVideo: "short",
        heroBadge: "NEW YEAR 2027 • GOOGLE, SOCIAL MEDIA & AI ASSISTANTS",
        heroLine1: "NEW YEAR, NEW HVAC STRATEGY",
        heroLine2: "BE FOUND EVERYWHERE ON MOBILE",
        subject: "Happy New Year! Who ranks #1 for Ducted AC & VRF in {{Ville}}?",
        body: `Happy New Year to you and the team at {{Nom_Societe}}!\n\nIn 2027, residential and commercial HVAC enquiries start on a smartphone — across Google, Facebook, Instagram, LinkedIn, and AI assistants recommending top local contractors.\n\nWe publish up to 120 geo-targeted SEO articles around your services in {{Ville}} with unmasked contact details and 0% commission.\n\nWatch the 30-second short below and register your firm online ahead of spring.\n\nBest regards,\nThe DuctedExpert.com Advisory Team`,
        frenchMirror:
            "[Janvier 2027 — Anglais UK/US/CA] Bonne année 2027 ! Sortir n°1 sur smartphone (Google, réseaux et IA) avec jusqu'à 120 articles SEO locaux et 0 % de commission sur DuctedExpert.com/en.",
    },
    {
        id: "en_fev_2027",
        countryCode: "GB",
        flag: "🇬🇧",
        lang: "en",
        languageLabel: "English — UK / USA / Canada (DuctedExpert.com/en)",
        waveKey: "feb",
        scheduledDate: "Mardi 02 & Mardi 16 Février 2027 • 09h30",
        phaseBadge: "Février 2027 — Lock In Your Area Before Spring (EN)",
        recipientPoolCount: 5706,
        defaultVideo: "presentation",
        heroBadge: "FEBRUARY WINDOW • BEAT THE SPRING HVAC RUSH",
        heroLine1: "STOP RIDING SEASONAL SLOWDOWNS",
        heroLine2: "SECURE DIRECT ENQUIRIES AT 0% COMMISSION",
        subject: "Ahead of the spring HVAC rush: lock in {{Ville}} for {{Nom_Societe}}",
        body: `Hi there,\n\nFebruary is the final calm window before spring air conditioning, VRF, and heat pump enquiries pick right back up.\n\nContractors who win the best direct projects without margin-killing lead fees secure their Google and AI visibility in February. Watch the 1-minute overview and register {{Nom_Societe}} for {{Ville}} online today.\n\nWarm regards,\nThe DuctedExpert.com Advisory Team`,
        frenchMirror:
            "[Février 2027 — Anglais UK/US/CA] Dernier créneau calme avant le rush de printemps : sécuriser les demandes directes à 0 % de commission sur DuctedExpert.com/en.",
    },

    // =========================================================================
    // 8. ITALIE — DUCTEDEXPERT.COM/IT (Italiano • 2 412 imprese HVAC)
    // =========================================================================
    {
        id: "it_dec_22",
        countryCode: "IT",
        flag: "🇮🇹",
        lang: "it",
        languageLabel: "Italiano (DuctedExpert.com/it)",
        waveKey: "dec_w3",
        scheduledDate: "Mardi 22 & Mercredi 23 Décembre 2026 • 09h30",
        phaseBadge: "Avant-dernière sem. Décembre — Buone Feste (IT)",
        recipientPoolCount: 2412,
        defaultVideo: "short",
        heroBadge: "DUCTEDEXPERT.COM • BUON NATALE E NUOVI CANTIERI HVAC 2027",
        heroLine1: "BUONE FESTE A TUTTO IL VOSTRO TEAM",
        heroLine2: "E UN 2027 RICCO DI OTTIMI CANTIERI",
        subject: "Buone feste al team di {{Nom_Societe}} e ottimi cantieri HVAC a {{Ville}}",
        body: `Buongiorno,\n\na pochi giorni dal Natale, tutto il nostro team augura a Lei e ai collaboratori di {{Nom_Societe}} buone feste e un nuovo anno ricco di ottimi cantieri in climatizzazione canalizzata, sistemi VRV/VRF, multi-split e pompe di calore a {{Ville}}!\n\nQueste settimane invernali più calme sono il momento ideale per scoprire in 30 secondi come privati, architetti e aziende cercano oggi il proprio installatore dallo smartphone — su Google, Facebook, Instagram, LinkedIn e tramite gli agenti IA. Siamo al Vostro fianco con lo 0% di commissioni.\n\nTanti auguri di buone feste,\nIl Team Consulenza DuctedExpert.com`,
        frenchMirror:
            "[Semaine 22-23 Décembre — Italien] Joyeuses fêtes à l'équipe {{Nom_Societe}} & beaux chantiers 2027 (canalizzata, VRV/VRF, multi-split, pompe di calore). Vidéo 30s en italien + 0 % de commission sur DuctedExpert.com/it.",
    },
    {
        id: "it_dec_29",
        countryCode: "IT",
        flag: "🇮🇹",
        lang: "it",
        languageLabel: "Italiano (DuctedExpert.com/it)",
        waveKey: "dec_w4",
        scheduledDate: "Mardi 29 & Mercredi 30 Décembre 2026 • 09h30",
        phaseBadge: "Dernière sem. Décembre (Fine Anno) — Strategia 2027 (IT)",
        recipientPoolCount: 2412,
        defaultVideo: "presentation",
        heroBadge: "FINE ANNO • NUOVA STRATEGIA 2027 SENZA COMMISSIONI",
        heroLine1: "LA VOSTRA COMPETENZA È UNICA",
        heroLine2: "PREPARATE ORA IL POSIZIONAMENTO 2027",
        subject: "Tra Natale e Capodanno: 1 minuto per impostare il 2027 a {{Ville}}",
        body: `Buongiorno,\n\nla settimana tra Natale e Capodanno è spesso l'unico momento tranquillo dell'anno per pianificare con calma i prossimi mesi lontano dalle urgenze di cantiere.\n\nLa competenza tecnica di {{Nom_Societe}} è unica e il vero cambiamento parte da una nuova strategia: su DuctedExpert.com diventate il riferimento verificato a {{Ville}} su Google e motori IA con 0% di commissioni e contatti 100% diretti, senza aste tra 5 concorrenti.\n\nGuardate la presentazione di 1 minuto in italiano qui sotto e registrate la Vostra impresa online per il 2027.\n\nAuguri di buon anno!\nIl Team Consulenza DuctedExpert.com`,
        frenchMirror:
            "[Semaine 29-30 Décembre — Italien] Semaine calme entre Noël et le Jour de l'An : 1 minute pour préparer le positionnement 2027 sans concurrence sauvage et à 0 % de commission sur DuctedExpert.com/it.",
    },
    {
        id: "it_jan_2027",
        countryCode: "IT",
        flag: "🇮🇹",
        lang: "it",
        languageLabel: "Italiano (DuctedExpert.com/it)",
        waveKey: "jan",
        scheduledDate: "Mardi 05 & Mardi 19 Janvier 2027 • 09h30",
        phaseBadge: "Janvier 2027 — Smartphone, Google & IA (IT)",
        recipientPoolCount: 2412,
        defaultVideo: "short",
        heroBadge: "NUOVO ANNO 2027 • VISIBILITÀ GOOGLE, SOCIAL E AGENTI IA",
        heroLine1: "NUOVO ANNO, NUOVA STRATEGIA",
        heroLine2: "VISIBILI OVUNQUE SULLO SMARTPHONE",
        subject: "Buon 2027! Chi esce per primo nella climatizzazione a {{Ville}}?",
        body: `Buongiorno e buon anno 2027 ricco di soddisfazioni e cantieri!\n\nOggi ogni richiesta per impianti canalizzati, VRV, multi-split e pompe di calore parte dallo smartphone: Google, Facebook, Instagram, LinkedIn e assistenti IA.\n\nPubblichiamo fino a 120 articoli SEO locali dedicati a {{Nom_Societe}} su {{Ville}}, sempre con recapiti in chiaro e 0% di commissioni.\n\nGuardate il video breve di 30 secondi e iscrivete la Vostra azienda online.\n\nCordiali saluti,\nIl Team Consulenza DuctedExpert.com`,
        frenchMirror:
            "[Janvier 2027 — Italien] Bonne année 2027 ! Sortir n°1 sur smartphone (Google, réseaux et IA) avec jusqu'à 120 articles SEO locaux et 0 % de commission sur DuctedExpert.com/it.",
    },
    {
        id: "it_fev_2027",
        countryCode: "IT",
        flag: "🇮🇹",
        lang: "it",
        languageLabel: "Italiano (DuctedExpert.com/it)",
        waveKey: "feb",
        scheduledDate: "Mardi 02 & Mardi 16 Février 2027 • 09h30",
        phaseBadge: "Février 2027 — Bloccare la zona prima di Primavera (IT)",
        recipientPoolCount: 2412,
        defaultVideo: "presentation",
        heroBadge: "FEBBRAIO 2027 • ANTICIPARE LA STAGIONE PRIMAVERILE",
        heroLine1: "BASTA CALI DI LAVORO STAGIONALI",
        heroLine2: "BLOCCATE LA VOSTRA CITTÀ A 0% COMMISSIONI",
        subject: "Prima della primavera: assicurare i preventivi canalizzato e VRV a {{Ville}}",
        body: `Buongiorno,\n\nfebbraio è l'ultimo mese tranquillo prima che ripartano le richieste primaverili di climatizzazione canalizzata, split e pompe di calore.\n\nPosizionate ora {{Nom_Societe}} come Esperto Verificato a {{Ville}} su DuctedExpert.com/it per ricevere richieste dirette ed esclusive prima di marzo.\n\nCordiali saluti,\nIl Team Consulenza DuctedExpert.com`,
        frenchMirror:
            "[Février 2027 — Italien] Dernier mois calme avant la reprise du printemps : bloquer {{Ville}} en ligne à 0 % de commission sur DuctedExpert.com/it.",
    },
];

export async function GET() {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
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
                take: 60,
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
        ]);

        const clicksBySrc: Record<string, number> = {};
        for (const r of clickLogRuns) {
            const k = r.brandSlug || "autre";
            clicksBySrc[k] = (clicksBySrc[k] || 0) + 1;
        }

        const sampleCityByCountry: Record<string, string> = {
            FR: "Lyon",
            CH: "Lausanne",
            BE: "Liège",
            DE: "München",
            FI: "Helsinki",
            ES: "Madrid",
            GB: "Manchester",
            IT: "Milano",
        };

        const sampleCompanyByCountry: Record<string, string> = {
            FR: "Clim & Confort Pro",
            CH: "Léman Climatisation SA",
            BE: "Wallonie HVAC Sprl",
            DE: "Bavaria Klimatechnik GmbH",
            FI: "Nordic LVI & Lämpö Oy",
            ES: "ClimaConductos Ibérica SL",
            GB: "Premier Ducted HVAC Ltd",
            IT: "TermoClima Milano Srl",
        };

        const templates = RAW_PROGRAM.map((tpl) => {
            const sampleCity = sampleCityByCountry[tpl.countryCode] || "Lyon";
            const sampleComp = sampleCompanyByCountry[tpl.countryCode] || "HVAC Pro";
            const sampleBody = tpl.body
                .replace(/\{\{Nom_Societe\}\}/g, sampleComp)
                .replace(/\{\{Ville\}\}/g, sampleCity);
            const sampleSubject = tpl.subject
                .replace(/\{\{Nom_Societe\}\}/g, sampleComp)
                .replace(/\{\{Ville\}\}/g, sampleCity);

            const shortRender = renderCharterEmailHtml({
                countryCode: tpl.countryCode,
                lang: tpl.lang,
                bodyText: sampleBody,
                useShort30s: true,
                srcTag: `${tpl.id}_short`,
                heroBadgeOverride: tpl.heroBadge,
                heroTitleLine1Override: tpl.heroLine1,
                heroTitleLine2Override: tpl.heroLine2,
            });
            const fullRender = renderCharterEmailHtml({
                countryCode: tpl.countryCode,
                lang: tpl.lang,
                bodyText: sampleBody,
                useShort30s: false,
                srcTag: `${tpl.id}_1min`,
                heroBadgeOverride: tpl.heroBadge,
                heroTitleLine1Override: tpl.heroLine1,
                heroTitleLine2Override: tpl.heroLine2,
            });

            const templateClicks =
                (clicksBySrc[`${tpl.id}_short`] || 0) + (clicksBySrc[`${tpl.id}_1min`] || 0);

            return {
                ...tpl,
                sampleSubject,
                brandName: shortRender.brandName,
                htmlShort30s: shortRender.html,
                htmlFull1m: fullRender.html,
                landingShortUrl: shortRender.landingUrl,
                landingFullUrl: fullRender.landingUrl,
                trackedShortUrl: shortRender.trackedUrl,
                trackedFullUrl: fullRender.trackedUrl,
                clicksCount: templateClicks,
            };
        });

        const totalCompanyClicks = companyClickSumAgg._sum.videoClickCount || 0;
        const totalClicksCombined = Math.max(clickRunsCountAll, totalCompanyClicks);
        const sentOnly = draftsList.filter((d) => d.humanStatus === "SENT");

        return NextResponse.json({
            templates,
            analytics: {
                totalClicks: totalClicksCombined,
                clicksToday: clickRunsTodayCount,
                hotCompaniesCount: hotCompanies.length,
                sentEmailsCount: sentOnly.length,
                draftsPreparedCount: draftsList.length,
                ctrPercent:
                    sentOnly.length > 0
                        ? Number(((hotCompanies.length / sentOnly.length) * 100).toFixed(1))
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
