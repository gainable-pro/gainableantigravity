import { resolveStrictBrandIdentity } from "./market-playbooks";

export interface ProMarketingEmailOptions {
    countryCode: string;
    lang?: string;
    bodyText: string;
    useShort30s: boolean;
    videoTrackingUrl: string;
    unsubscribeUrl: string;
    heroBadgeOverride?: string;
    heroTitleLine1Override?: string;
    heroTitleLine2Override?: string;
    heroSubtitleOverride?: string;
    sectionTitleOverride?: string;
}

interface LocalizedLayoutCopy {
    onlineMirrorPrefix: string;
    onlineMirrorLink: string;
    preheader: (brand: string) => string;
    defaultHeroBadge: (brand: string) => string;
    defaultHeroLine1: string;
    defaultHeroLine2: (brand: string) => string;
    defaultHeroSubtitle: (brand: string, isShort: boolean) => string;
    videoBannerLabel: (brand: string, isShort: boolean) => string;
    secondaryTopCta: (brand: string) => string;
    defaultSectionTitleHtml: (brand: string) => string;
    specialtyPills: [string, string, string, string];
    goldQuote: (brand: string) => string;
    duoLeftTitle: string;
    duoLeftDesc: string;
    duoRightTitle: string;
    duoRightDesc: string;
    benefitsHeadingHtml: (brand: string) => string;
    benefit1Title: string;
    benefit1DescHtml: (brand: string) => string;
    benefit2Title: string;
    benefit2DescHtml: string;
    benefit3Title: string;
    benefit3DescHtml: string;
    benefit4Title: string;
    benefit4DescHtml: string;
    bottomBadge: string;
    bottomHeadingHtml: string;
    bottomLead: (brand: string) => string;
    step1Html: (brand: string, videoUrl: string) => string;
    step2Html: (contactEmail: string, siteUrl: string) => string;
    bottomSecondaryCta: string;
    legalNotice: (brand: string) => string;
    gdprPrefix: string;
    demoPath: string;
    registerPath: string;
}

const LAYOUT_I18N: Record<string, LocalizedLayoutCopy> = {
    fr: {
        onlineMirrorPrefix: "Si cet email ne s'affiche pas correctement,",
        onlineMirrorLink: "consultez la présentation en ligne",
        preheader: (brand) =>
            `Bonnes fêtes & nouvelle stratégie CVC : visibilité Google, réseaux & IA, devis Gainable, VRV & Split en direct avec 0 % de commission sur ${brand}.`,
        defaultHeroBadge: (brand) => `${brand.toUpperCase()} • NOUVELLE STRATÉGIE CVC & ZÉRO COMMISSION`,
        defaultHeroLine1: "VOTRE SAVOIR-FAIRE EST UNIQUE",
        defaultHeroLine2: () => "DEVENEZ LA RÉFÉRENCE CVC LOCALE",
        defaultHeroSubtitle: (brand, isShort) =>
            `Fini les plateformes qui revendent le même devis à 5 concurrents. Découvrez en ${isShort ? "30 secondes" : "1 minute"} comment ${brand} place votre entreprise en tête sur Google, les réseaux et les agents IA.`,
        videoBannerLabel: (brand, isShort) =>
            isShort
                ? `▶ CLIQUEZ POUR VOIR LE FORMAT COURT (30 SEC) SUR ${brand.toUpperCase()}`
                : `▶ CLIQUEZ POUR REGARDER LA PRÉSENTATION (1 MIN) SUR ${brand.toUpperCase()}`,
        secondaryTopCta: (brand) => `Découvrir l'accompagnement conseil sur ${brand} →`,
        defaultSectionTitleHtml: () =>
            `Devis <span style="color:#D59B2B;">Gainable, VRV &amp; Multi-Split</span> : nouvelle année, nouvelle stratégie`,
        specialtyPills: [
            "✓ Climatisation Gainable",
            "✓ Systèmes VRV / DRV",
            "✓ Monosplit & Multisplit",
            "✓ PAC Air-Air & Air-Eau",
        ],
        goldQuote: () =>
            "« Zéro commission sur vos devis • Aucun cryptage de vos coordonnées • Aucune revente de contacts à 5 concurrents : 100 % d'exclusivité B2B & B2C. »",
        duoLeftTitle: "Chantiers Résidentiels & Tertiaires",
        duoLeftDesc:
            "Captez en direct les projets à forte valeur ajoutée : gainable sous combles, régulation Airzone, VRV/DRV, splits et pompes à chaleur.",
        duoRightTitle: "Omniprésence Mobile, Google & Agents IA",
        duoRightDesc:
            "Particuliers, architectes et pros cherchent tout sur leur téléphone : soyez visible sur Google, Facebook, Instagram, LinkedIn et les IA.",
        benefitsHeadingHtml: (brand) =>
            `Pourquoi les pros du génie climatique choisissent <span style="color:#D59B2B;">${brand}</span> :`,
        benefit1Title: "0 % de commission, coordonnées en clair & exclusivité totale",
        benefit1DescHtml: (brand) =>
            `<strong>Aucune commission</strong> sur vos travaux, <strong>aucun masquage de votre téléphone ou email</strong> et <strong>aucune revente de leads</strong> : le client choisit votre entreprise et vous appelle en direct sur <strong>${brand}</strong>.`,
        benefit2Title: "Label « Expert Vérifié » & places limitées sur votre secteur",
        benefit2DescHtml:
            "Valorisez vos assurances, vos qualifications fluides frigorigènes et votre sérieux terrain pour ne plus être comparé à des structures non conformes.",
        benefit3Title: "Jusqu'à 120 articles SEO & visibilité sur les moteurs IA",
        benefit3DescHtml:
            "Nous publions du contenu métier ciblé autour de vos spécialités (gainable, VRV, split, PAC) et de vos villes pour sortir en tête sur Google, ChatGPT et Perplexity.",
        benefit4Title: "Une équipe Conseil dédiée pendant vos mois plus calmes",
        benefit4DescHtml:
            "Décembre à fin février est le moment idéal pour préparer le printemps : nous vous conseillons de A à Z sans vous faire perdre de temps sur vos chantiers.",
        bottomBadge: "ÉCHANGE CONSEIL • DIAGNOSTIC VISIBILITÉ 15 MINUTES",
        bottomHeadingHtml:
            `Préparez vos chantiers avec <span style="color:#D59B2B;">notre équipe Conseil</span> :`,
        bottomLead: (brand) =>
            `Profitez de cette période plus calme pour visionner la vidéo sur ${brand} et vérifier la disponibilité de votre ville avant la reprise du printemps.`,
        step1Html: (brand, videoUrl) =>
            `<strong>1. Voir la vidéo &amp; la plateforme :</strong> découvrez le fonctionnement concret en direct sur <a href="${videoUrl}" target="_blank" style="color:#D59B2B;font-weight:700;text-decoration:underline;">${brand}</a>`,
        step2Html: (contactEmail, siteUrl) =>
            `<strong>2. Échanger 5 à 15 min avec un conseiller :</strong> réservez un créneau sur <a href="${siteUrl}/demo" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">${siteUrl.replace("https://", "")}/demo</a> ou répondez simplement à <a href="mailto:${contactEmail}" style="color:#D59B2B;font-weight:700;text-decoration:underline;">${contactEmail}</a>.`,
        bottomSecondaryCta: "Réserver un point conseil gratuit (15 min) →",
        legalNotice: (brand) =>
            `Communication professionnelle B2B adressée aux entreprises de climatisation, génie climatique et CVC (${brand}).`,
        gdprPrefix: "Conformément au RGPD, vous pouvez à tout moment",
        demoPath: "/demo",
        registerPath: "/inscription",
    },
    de: {
        onlineMirrorPrefix: "Wird diese E-Mail nicht richtig angezeigt?",
        onlineMirrorLink: "Online-Präsentation auf DuctedExpert.com öffnen",
        preheader: () =>
            "Frohe Festtage & neue Strategie für Klima- & Wärmepumpenbetriebe: 0 % Provision, direkte Kundenanfragen auf Google, Social Media & KI.",
        defaultHeroBadge: () => "DUCTEDEXPERT.COM • FACHNETZWERK KÄLTE-, KLIMA- & WÄRMEPUMPENTECHNIK",
        defaultHeroLine1: "IHR HANDWERK IST EINZIGARTIG",
        defaultHeroLine2: () => "WERDEN SIE DIE NR. 1 IN IHRER REGION",
        defaultHeroSubtitle: (_brand, isShort) =>
            `Schluss mit Portalen, die dieselbe Anfrage an 5 Wettbewerber verkaufen. Sehen Sie in ${isShort ? "30 Sekunden" : "1 Minute"}, wie DuctedExpert.com Ihren Fachbetrieb bei Google, Social Media und KI-Assistenten ganz nach vorne bringt.`,
        videoBannerLabel: (_brand, isShort) =>
            isShort
                ? "▶ JETZT 30-SEKUNDEN-KURZVIDEO AUF DEUTSCH ANSEHEN"
                : "▶ JETZT 1-MINUTEN-PRÄSENTATION AUF DEUTSCH ANSEHEN",
        secondaryTopCta: () => "Fachbetrieb direkt auf DuctedExpert.com/de eintragen →",
        defaultSectionTitleHtml: () =>
            `Projekte für <span style="color:#D59B2B;">Kanal-Klima, VRF/VRV &amp; Wärmepumpen</span> ohne Provision`,
        specialtyPills: [
            "✓ Kanal-Klimaanlagen",
            "✓ VRF / VRV-Systeme",
            "✓ Multi-Split-Klima",
            "✓ Wärmepumpen",
        ],
        goldQuote: () =>
            "„0 % Provision auf Ihre Aufträge • Klare Anzeige Ihrer Kontaktdaten • Kein Mehrfachverkauf von Leads: 100 % direkte B2B- & Privatkundenanfragen.“",
        duoLeftTitle: "Privat- & Gewerbeprojekte direkt",
        duoLeftDesc:
            "Gewinnen Sie hochwertige Aufträge für Kanal-Klimageräte, VRF-Anlagen, Multi-Split und Wärmepumpen direkt ohne Zwischenhändler.",
        duoRightTitle: "Sichtbarkeit auf Smartphone, Google & KI",
        duoRightDesc:
            "Bauherren, Architekten und Firmen suchen mobil auf Google, Facebook, Instagram, LinkedIn und über KI-Assistenten.",
        benefitsHeadingHtml: () =>
            `Warum Fachbetriebe auf <span style="color:#D59B2B;">DuctedExpert.com</span> setzen:`,
        benefit1Title: "0 % Provision, offene Kontaktdaten & volle Exklusivität",
        benefit1DescHtml: () =>
            "<strong>Keine Umsatzbeteiligung</strong>, <strong>keine versteckten Telefonnummern</strong> und <strong>kein Lead-Weiterverkauf</strong>: Kunden kontaktieren Ihren Meister- bzw. Fachbetrieb direkt.",
        benefit2Title: "Siegel „Geprüfter Fachbetrieb“ & Gebietsschutz-Fokus",
        benefit2DescHtml:
            "Heben Sie Ihre Kälteschein-Qualifikation und Fachkompetenz klar von unqualifizierten Billiganbietern ab.",
        benefit3Title: "Bis zu 120 lokale SEO-Fachartikel & KI-Auffindbarkeit",
        benefit3DescHtml:
            "Gezielte Sichtbarkeit rund um Ihre Leistungen (Klimatechnik, VRF, Wärmepumpen) in Ihrer Stadt bei Google und KI-Suchsystemen.",
        benefit4Title: "Persönliche Beratung in den ruhigeren Wintermonaten",
        benefit4DescHtml:
            "Nutzen Sie die ruhigere Phase bis Ende Februar: Unser Beratungsteam richtet alles schlüsselfertig für Ihren Betrieb ein.",
        bottomBadge: "ONLINE-REGISTRIERUNG IN 2 MINUTEN • GEPRÜFTES FACHPROFIL",
        bottomHeadingHtml:
            `Starten Sie mit einer <span style="color:#D59B2B;">klaren Strategie ins neue Jahr</span>:`,
        bottomLead: () =>
            "Sehen Sie sich das deutsche Video an und registrieren Sie Ihren Fachbetrieb direkt online für Ihre Stadt vor dem Frühjahrsgeschäft.",
        step1Html: (_brand, videoUrl) =>
            `<strong>1. Video &amp; Plattform auf Deutsch ansehen:</strong> direkt auf <a href="${videoUrl}" target="_blank" style="color:#D59B2B;font-weight:700;text-decoration:underline;">DuctedExpert.com/de</a>`,
        step2Html: (contactEmail, siteUrl) =>
            `<strong>2. Direkt online eintragen oder schreiben:</strong> über die <a href="${siteUrl}/inscription" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">Online-Registrierung</a>, über <a href="${siteUrl}/kontakt" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">Kontakt</a> oder an <a href="mailto:${contactEmail}" style="color:#D59B2B;font-weight:700;text-decoration:underline;">${contactEmail}</a>.`,
        bottomSecondaryCta: "Meinen Fachbetrieb jetzt online registrieren →",
        legalNotice: () =>
            "Geschäftliche B2B-Information für Fachbetriebe der Kälte-, Klima- und Wärmepumpentechnik (DuctedExpert.com — EXCEED DIGITAL SAS).",
        gdprPrefix: "Gemäß DSGVO können Sie sich jederzeit",
        demoPath: "/de/kontakt",
        registerPath: "/de/inscription",
    },
    fi: {
        onlineMirrorPrefix: "Eikö viesti näy oikein?",
        onlineMirrorLink: "Avaa esittely selaimessa (DuctedExpert.com/fi)",
        preheader: () =>
            "Hyvää juhlakautta & uusi LVI-kasvustrategia: suorat tarjouspyynnöt 0 % komissiolla Googlessa, somessa ja tekoälyhauissa.",
        defaultHeroBadge: () => "DUCTEDEXPERT.COM • TARKASTETTUJEN LVI- & KYLMÄALAN YRITYSTEN VERKOSTO",
        defaultHeroLine1: "AMMATTITAITONNE ON AINUTLAATUISTA",
        defaultHeroLine2: () => "NOUSE ALUEESI YKKÖSREFERENSSIKSI",
        defaultHeroSubtitle: (_brand, isShort) =>
            `Ei enää liidipalveluita, jotka myyvät saman tarjouspyynnön viidelle kilpailijalle. Katso ${isShort ? "30 sekunnissa" : "1 minuutissa"}, miten DuctedExpert.com nostaa yrityksesi esiin Googlessa, somessa ja tekoälyhauissa.`,
        videoBannerLabel: (_brand, isShort) =>
            isShort
                ? "▶ KATSO 30 SEKUNNIN SUOMENKIELINEN VIDEO SIVUSTOLLA"
                : "▶ KATSO 1 MINUUTIN SUOMENKIELINEN ESITTELYVIDEO",
        secondaryTopCta: () => "Rekisteröi LVI-yrityksesi suoraan verkossa →",
        defaultSectionTitleHtml: () =>
            `Suorat <span style="color:#D59B2B;">ILP-, VILP-, VRF- ja kanavoidun ilmastoinnin</span> urakat`,
        specialtyPills: [
            "✓ Kanavoitu ilmastointi",
            "✓ Ilmalämpöpumput (ILP)",
            "✓ VILP-järjestelmät",
            "✓ VRF & Multi-Split",
        ],
        goldQuote: () =>
            "”0 % komissio urakoistanne • Suorat yhteystiedot näkyvillä • Ei jaettuja liidejä: 100 % suorat asiakasyhteydenotot.”",
        duoLeftTitle: "Koti- ja toimitilakohteet suoraan",
        duoLeftDesc:
            "Tavoita asiakkaat, jotka etsivät kanavoitua ilmastointia, VRF-järjestelmiä sekä ilma- ja ilmavesilämpöpumppuja ilman välikäsiä.",
        duoRightTitle: "Näkyvyys puhelimessa, Googlessa & tekoälyssä",
        duoRightDesc:
            "Asiakkaat ja suunnittelijat etsivät tekijää puhelimella: Google, Facebook, Instagram, LinkedIn ja tekoälyassistentit.",
        benefitsHeadingHtml: () =>
            `Miksi LVI- ja kylmäalan ammattilaiset valitsevat <span style="color:#D59B2B;">DuctedExpert.comin</span>:`,
        benefit1Title: "0 % komissio, avoimet yhteystiedot & täysi yksinoikeus",
        benefit1DescHtml: () =>
            "<strong>Ei provisiota</strong> töistänne, <strong>ei piilotettuja puhelinnumeroita</strong> eikä <strong>kilpailutettuja massaliidejä</strong>: asiakas ottaa yhteyttä suoraan teihin.",
        benefit2Title: "Varmennettu ammattilainen (TUKES-pätevyys & luotettavuus)",
        benefit2DescHtml:
            "Erotu selkeästi eduksesi alueesi luotettavana ja pätevänä kylmä- ja LVI-alan urakoitsijana.",
        benefit3Title: "Jopa 120 paikallista SEO-artikkelia & tekoälynäkyvyys",
        benefit3DescHtml:
            "Vahvistamme yrityksesi löydettävyyttä omalla paikkakunnallasi sekä Googlessa että uusissa tekoälyhauissa.",
        benefit4Title: "Neuvontatiimi apunasi rauhallisempina talvikuukausina",
        benefit4DescHtml:
            "Joulu–helmikuu on paras aika laittaa kevään myyntiputki kuntoon — hoidamme näkyvyyden avaimet käteen -periaatteella.",
        bottomBadge: "VERKKOREKISTERÖITYMINEN 2 MINUUTISSA • VARMENNETTU YRITYSPROFIILI",
        bottomHeadingHtml:
            `Varmista kevään urakkavirta <span style="color:#D59B2B;">suoraan verkossa</span>:`,
        bottomLead: () =>
            "Katso lyhyt suomenkielinen video ja rekisteröi yrityksesi omalle paikkakunnallesi ennen kevätsesongin alkua.",
        step1Html: (_brand, videoUrl) =>
            `<strong>1. Katso video suomeksi:</strong> avaa esittely suoraan osoitteessa <a href="${videoUrl}" target="_blank" style="color:#D59B2B;font-weight:700;text-decoration:underline;">DuctedExpert.com/fi</a>`,
        step2Html: (contactEmail, siteUrl) =>
            `<strong>2. Liity suoraan verkossa tai ota yhteyttä:</strong> <a href="${siteUrl}/inscription" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">verkkorekisteröitymisen kautta</a>, <a href="${siteUrl}/yhteystiedot" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">yhteydenottolomakkeella</a> tai sähköpostitse <a href="mailto:${contactEmail}" style="color:#D59B2B;font-weight:700;text-decoration:underline;">${contactEmail}</a>.`,
        bottomSecondaryCta: "Rekisteröi yritykseni suoraan verkossa →",
        legalNotice: () =>
            "Yritysviestintä LVI-, ilmastointi- ja lämpöpumppualan ammattilaisille (DuctedExpert.com — EXCEED DIGITAL SAS).",
        gdprPrefix: "Tietosuojakäytännön mukaisesti voit milloin tahansa",
        demoPath: "/fi/yhteystiedot",
        registerPath: "/fi/inscription",
    },
    es: {
        onlineMirrorPrefix: "Si este correo no se muestra correctamente,",
        onlineMirrorLink: "ver la presentación online en DuctedExpert.com/es",
        preheader: () =>
            "Felices fiestas y nueva estrategia HVAC: obras de conductos, VRV y aerotermia en directo con 0 % de comisión.",
        defaultHeroBadge: () => "DUCTEDEXPERT.COM • RED DE INSTALADORES DE CLIMATIZACIÓN Y AEROTERMIA",
        defaultHeroLine1: "VUESTRO OFICIO ES ÚNICO",
        defaultHeroLine2: () => "SEAN EL REFERENTE HVAC EN SU CIUDAD",
        defaultHeroSubtitle: (_brand, isShort) =>
            `Basta de plataformas que revenden el mismo contacto a 5 competidores. Descubra en ${isShort ? "30 segundos" : "1 minuto"} cómo DuctedExpert.com posiciona su empresa en Google, redes sociales y agentes IA.`,
        videoBannerLabel: (_brand, isShort) =>
            isShort
                ? "▶ VER VÍDEO CORTO (30 SEG) EN ESPAÑOL EN DUCTEDEXPERT.COM"
                : "▶ VER PRESENTACIÓN COMPLETA (1 MIN) EN ESPAÑOL",
        secondaryTopCta: () => "Registrar mi empresa instaladora en DuctedExpert.com/es →",
        defaultSectionTitleHtml: () =>
            `Presupuestos de <span style="color:#D59B2B;">Conductos, VRV/VRF y Aerotermia</span> sin comisiones`,
        specialtyPills: [
            "✓ Climatización por Conductos",
            "✓ Sistemas VRV / VRF",
            "✓ Multi-Split",
            "✓ Aerotermia & Bombas de Calor",
        ],
        goldQuote: () =>
            "« 0 % de comisión sobre sus obras • Teléfono y web visibles sin filtros • Sin reventa de leads: 100 % de exclusividad en cada solicitud B2B y particular. »",
        duoLeftTitle: "Obras Residenciales y Terciarias",
        duoLeftDesc:
            "Capte proyectos rentables de aire por conductos, zonificación Airzone, sistemas VRV/VRF, splits y aerotermia sin intermediarios.",
        duoRightTitle: "Visibilidad Móvil: Google, Redes e IA",
        duoRightDesc:
            "Particulares, arquitectos y empresas buscan todo desde el móvil en Google, Facebook, Instagram, LinkedIn y asistentes IA.",
        benefitsHeadingHtml: () =>
            `Por qué los instaladores profesionales eligen <span style="color:#D59B2B;">DuctedExpert.com</span>:`,
        benefit1Title: "0 % comisión, contacto directo y exclusividad total",
        benefit1DescHtml: () =>
            "<strong>Cero comisiones</strong> por obra, <strong>sin ocultar sus datos</strong> y <strong>sin compartir el cliente con 5 instaladores</strong>: trato 100 % directo.",
        benefit2Title: "Sello «Experto Verificado» (RITE / Gases Fluorados)",
        benefit2DescHtml:
            "Diferencie su empresa instaladora certificada frente al intrusismo y defienda sus márgenes comerciales.",
        benefit3Title: "Hasta 120 artículos SEO locales y presencia en IA",
        benefit3DescHtml:
            "Posicionamos sus servicios de conductos, VRV y aerotermia en su provincia tanto en Google como en ChatGPT y Perplexity.",
        benefit4Title: "Equipo Asesor a su lado en los meses más tranquilos",
        benefit4DescHtml:
            "De diciembre a finales de febrero es el momento ideal para preparar la campaña de primavera sin perder tiempo de obra.",
        bottomBadge: "ALTA ONLINE EN 2 MINUTOS • PERFIL DE INSTALADOR VERIFICADO",
        bottomHeadingHtml:
            `Prepare un nuevo año lleno de obras en <span style="color:#D59B2B;">DuctedExpert.com</span>:`,
        bottomLead: () =>
            "Vea el vídeo en español y registre directamente su empresa instaladora en su provincia antes de la temporada alta.",
        step1Html: (_brand, videoUrl) =>
            `<strong>1. Ver el vídeo y la web en español:</strong> acceda directamente a <a href="${videoUrl}" target="_blank" style="color:#D59B2B;font-weight:700;text-decoration:underline;">DuctedExpert.com/es</a>`,
        step2Html: (contactEmail, siteUrl) =>
            `<strong>2. Alta directa online o consulta escrita:</strong> desde el <a href="${siteUrl}/inscription" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">formulario de alta online</a>, en <a href="${siteUrl}/contacto" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">Contacto</a> o escribiendo a <a href="mailto:${contactEmail}" style="color:#D59B2B;font-weight:700;text-decoration:underline;">${contactEmail}</a>.`,
        bottomSecondaryCta: "Registrar mi empresa directamente online →",
        legalNotice: () =>
            "Comunicación profesional B2B dirigida a empresas instaladoras de climatización, HVAC y aerotermia (DuctedExpert.com — EXCEED DIGITAL SAS).",
        gdprPrefix: "De conformidad con el RGPD, puede en cualquier momento",
        demoPath: "/es/contacto",
        registerPath: "/es/inscription",
    },
    en: {
        onlineMirrorPrefix: "Having trouble viewing this email?",
        onlineMirrorLink: "View the online presentation on DuctedExpert.com",
        preheader: () =>
            "Happy Holidays & New Year HVAC Strategy: direct Ducted AC, VRF & Heat Pump enquiries with 0% commission.",
        defaultHeroBadge: () => "DUCTEDEXPERT.COM • VERIFIED HVAC & AIR CONDITIONING NETWORK",
        defaultHeroLine1: "YOUR CRAFTSMANSHIP IS UNIQUE",
        defaultHeroLine2: () => "BECOME THE GO-TO HVAC REFERENCE",
        defaultHeroSubtitle: (_brand, isShort) =>
            `Stop paying lead aggregators that sell the same homeowner enquiry to 5 competitors. See in ${isShort ? "30 seconds" : "1 minute"} how DuctedExpert.com puts your company first across Google, social media, and AI search.`,
        videoBannerLabel: (_brand, isShort) =>
            isShort
                ? "▶ CLICK TO WATCH THE 30-SECOND SHORT ON DUCTEDEXPERT.COM"
                : "▶ CLICK TO WATCH THE 1-MINUTE PRESENTATION ON DUCTEDEXPERT.COM",
        secondaryTopCta: () => "Register My HVAC Company on DuctedExpert.com →",
        defaultSectionTitleHtml: () =>
            `Direct <span style="color:#D59B2B;">Ducted AC, VRF/VRV &amp; Heat Pump</span> Projects — 0% Commission`,
        specialtyPills: [
            "✓ Concealed Ducted AC",
            "✓ VRF / VRV Commercial",
            "✓ Multi-Split Systems",
            "✓ Air-to-Air & Hydronic Heat Pumps",
        ],
        goldQuote: () =>
            "“0% commission on your jobs • Unmasked phone, email & website • Zero shared leads: 100% exclusive residential & commercial enquiries.”",
        duoLeftTitle: "High-Margin Residential & Commercial",
        duoLeftDesc:
            "Win direct enquiries for concealed ducted air conditioning, VRF/VRV installations, multi-splits, and heat pumps.",
        duoRightTitle: "Mobile Visibility: Google, Socials & AI",
        duoRightDesc:
            "Homeowners, architects, and property managers search on their phones — Google, Facebook, Instagram, LinkedIn, and AI assistants.",
        benefitsHeadingHtml: () =>
            `Why leading HVAC contractors join <span style="color:#D59B2B;">DuctedExpert.com</span>:`,
        benefit1Title: "0% commission, direct contact details & full exclusivity",
        benefit1DescHtml: () =>
            "<strong>Zero commission</strong> on your quotes, <strong>no hidden phone numbers</strong>, and <strong>zero lead reselling</strong>: customers choose your firm and call you directly.",
        benefit2Title: "“Verified HVAC Expert” badge & limited local spots",
        benefit2DescHtml:
            "Showcase your licensing, refrigerant certifications, and proven track record to protect your margins against undercutters.",
        benefit3Title: "Up to 120 geo-targeted SEO articles & AI search authority",
        benefit3DescHtml:
            "We build local search dominance around your core HVAC services so both Google and AI engines recommend your company first.",
        benefit4Title: "Dedicated Advisory Team during the calmer winter window",
        benefit4DescHtml:
            "December through late February is the smartest time to lock in your territory before the spring installation rush begins.",
        bottomBadge: "2-MINUTE ONLINE REGISTRATION • VERIFIED HVAC CONTRACTOR PROFILE",
        bottomHeadingHtml:
            `New Year, New Strategy — <span style="color:#D59B2B;">Lock In Your Area Online</span>:`,
        bottomLead: () =>
            "Use the quieter winter weeks to watch our short video and register your company directly online ahead of spring.",
        step1Html: (_brand, videoUrl) =>
            `<strong>1. Watch the video on the platform:</strong> see everything live on <a href="${videoUrl}" target="_blank" style="color:#D59B2B;font-weight:700;text-decoration:underline;">DuctedExpert.com/en</a>`,
        step2Html: (contactEmail, siteUrl) =>
            `<strong>2. Register online or write to our team:</strong> join via <a href="${siteUrl}/inscription" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">Online Contractor Registration</a>, <a href="${siteUrl}/contact" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">Contact</a>, or email <a href="mailto:${contactEmail}" style="color:#D59B2B;font-weight:700;text-decoration:underline;">${contactEmail}</a>.`,
        bottomSecondaryCta: "Register My HVAC Company Online →",
        legalNotice: () =>
            "Professional B2B communication addressed to licensed HVAC, air conditioning, and heat pump contractors (DuctedExpert.com — EXCEED DIGITAL SAS).",
        gdprPrefix: "You may opt out at any time:",
        demoPath: "/en/contact",
        registerPath: "/en/inscription",
    },
    it: {
        onlineMirrorPrefix: "Se questa email non viene visualizzata correttamente,",
        onlineMirrorLink: "apri la presentazione online su DuctedExpert.com/it",
        preheader: () =>
            "Buone feste e nuova strategia HVAC: cantieri canalizzato, VRV e pompe di calore con 0% commissioni.",
        defaultHeroBadge: () => "DUCTEDEXPERT.COM • RETE INSTALLATORI CERTIFICATI CLIMATIZZAZIONE & HVAC",
        defaultHeroLine1: "LA VOSTRA COMPETENZA È UNICA",
        defaultHeroLine2: () => "DIVENTATE IL RIFERIMENTO NELLA VOSTRA CITTÀ",
        defaultHeroSubtitle: (_brand, isShort) =>
            `Basta portali che rivendono lo stesso contatto a 5 concorrenti. Scoprite in ${isShort ? "30 secondi" : "1 minuto"} come DuctedExpert.com posiziona la Vostra azienda su Google, social e agenti IA.`,
        videoBannerLabel: (_brand, isShort) =>
            isShort
                ? "▶ GUARDA IL VIDEO BREVE (30 SEC) IN ITALIANO SU DUCTEDEXPERT.COM"
                : "▶ GUARDA LA PRESENTAZIONE (1 MIN) IN ITALIANO SU DUCTEDEXPERT.COM",
        secondaryTopCta: () => "Registra la tua impresa su DuctedExpert.com/it →",
        defaultSectionTitleHtml: () =>
            `Preventivi <span style="color:#D59B2B;">Canalizzato, VRV/VRF &amp; Pompe di Calore</span> a 0% commissioni`,
        specialtyPills: [
            "✓ Climatizzazione Canalizzata",
            "✓ Sistemi VRV / VRF",
            "✓ Multi-Split",
            "✓ Pompe di Calore",
        ],
        goldQuote: () =>
            "« 0% di commissioni sui lavori • Telefono ed email visibili in chiaro • Nessuna rivendita di lead: 100% di esclusività su ogni richiesta B2B e privati. »",
        duoLeftTitle: "Cantieri Residenziali e Terziari",
        duoLeftDesc:
            "Ricevete richieste dirette per impianti canalizzati, sistemi VRV/VRF, multi-split e pompe di calore ad alta efficienza.",
        duoRightTitle: "Visibilità Mobile: Google, Social e IA",
        duoRightDesc:
            "Privati, architetti e aziende cercano tutto dallo smartphone su Google, Facebook, Instagram, LinkedIn e assistenti IA.",
        benefitsHeadingHtml: () =>
            `Perché gli installatori termoidraulici scelgono <span style="color:#D59B2B;">DuctedExpert.com</span>:`,
        benefit1Title: "0% commissioni, contatti diretti ed esclusività totale",
        benefit1DescHtml: () =>
            "<strong>Nessuna provvigione</strong> sui cantieri, <strong>nessun oscuramento dei recapiti</strong> e <strong>zero aste al ribasso</strong> tra 5 concorrenti.",
        benefit2Title: "Marchio «Esperto Verificato» (Patentino F-Gas / DM 37/08)",
        benefit2DescHtml:
            "Valorizzate le Vostre abilitazioni tecniche per distinguerVi dagli improvvisati e difendere i Vostri margini.",
        benefit3Title: "Fino a 120 articoli SEO locali e visibilità sugli agenti IA",
        benefit3DescHtml:
            "Posizioniamo la Vostra impresa nella Vostra provincia su Google, ChatGPT e Perplexity prima della stagione primaverile.",
        benefit4Title: "Team Consulenza dedicato nei mesi invernali più calmi",
        benefit4DescHtml:
            "Da dicembre a fine febbraio Vi affianchiamo passo dopo passo senza sottrarre tempo prezioso ai Vostri cantieri.",
        bottomBadge: "ISCRIZIONE ONLINE IN 2 MINUTI • PROFILO ESPERTO VERIFICATO",
        bottomHeadingHtml:
            `Nuovo anno, nuova strategia su <span style="color:#D59B2B;">DuctedExpert.com</span>:`,
        bottomLead: () =>
            "Guardate il video in italiano e iscrivete direttamente online la Vostra impresa prima della ripresa primaverile.",
        step1Html: (_brand, videoUrl) =>
            `<strong>1. Guarda il video in italiano:</strong> accedi direttamente a <a href="${videoUrl}" target="_blank" style="color:#D59B2B;font-weight:700;text-decoration:underline;">DuctedExpert.com/it</a>`,
        step2Html: (contactEmail, siteUrl) =>
            `<strong>2. Iscrizione diretta online o richiesta scritta:</strong> tramite il <a href="${siteUrl}/inscription" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">modulo di iscrizione online</a>, su <a href="${siteUrl}/contatti" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">Contatti</a> o scrivendo a <a href="mailto:${contactEmail}" style="color:#D59B2B;font-weight:700;text-decoration:underline;">${contactEmail}</a>.`,
        bottomSecondaryCta: "Registra la mia impresa direttamente online →",
        legalNotice: () =>
            "Comunicazione professionale B2B rivolta alle imprese di climatizzazione, termotecnica e HVAC (DuctedExpert.com — EXCEED DIGITAL SAS).",
        gdprPrefix: "Ai sensi del GDPR, è possibile in qualsiasi momento",
        demoPath: "/it/contatti",
        registerPath: "/it/inscription",
    },
    ar: {
        onlineMirrorPrefix: "إذا لم تظهر هذه الرسالة بشكل صحيح،",
        onlineMirrorLink: "افتح العرض التقديمي مباشرة على DuctedExpert.com/ar",
        preheader: () =>
            "استراتيجية النمو الجديدة لشركات التكييف و MEP: مشاريع تكييف مخفي (كونسيلد/دكت) وأنظمة VRF مباشرة بعمولة 0%.",
        defaultHeroBadge: () => "DUCTEDEXPERT.COM • الشبكة المعتمدة لشركات التكييف المخفي وأنظمة VRF و MEP",
        defaultHeroLine1: "خبرتكم الهندسية تصنع الفارق",
        defaultHeroLine2: () => "كونوا المرجع الأول لمشاريع التكييف في مدينتكم",
        defaultHeroSubtitle: (_brand, isShort) =>
            `وداعاً للمنصات التي تبيع نفس طلب عرض السعر لـ 5 شركات منافسة. اكتشفوا خلال ${isShort ? "30 ثانية" : "دقيقة واحدة"} كيف تضع منصة DuctedExpert.com شركتكم في الصدارة على Google وشبكات التواصل ومحركات الذكاء الاصطناعي.`,
        videoBannerLabel: (_brand, isShort) =>
            isShort
                ? "▶ اضغط لمشاهدة الفيديو القصير (30 ثانية) باللغة العربية"
                : "▶ اضغط لمشاهدة العرض التعريفي الكامل (دقيقة واحدة) باللغة العربية",
        secondaryTopCta: () => "تسجيل شركتنا مباشرة على DuctedExpert.com/ar ←",
        defaultSectionTitleHtml: () =>
            `مشاريع <span style="color:#D59B2B;">التكييف المخفي (دكت)، أنظمة VRF والأعمال الكهروميكانيكية</span> بعمولة 0%`,
        specialtyPills: [
            "✓ التكييف المخفي (كونسيلد / دكت)",
            "✓ أنظمة التكييف المركزي VRF / VRV",
            "✓ وحدات المياه المبردة (FCU)",
            "✓ مقاولات التكييف و MEP",
        ],
        goldQuote: () =>
            "« 0% عمولة على عقودكم ومشاريعكم • إظهار رقم هاتفكم وموقعكم الرسمي مباشرة بدون إخفاء • عدم بيع نفس العميل لـ 5 منافسين: تواصل مباشر وحصري 100%. »",
        duoLeftTitle: "مشاريع الفلل والمباني التجارية",
        duoLeftDesc:
            "استقطبوا مباشرة طلبات التكييف المخفي للفلل والقصور، وأنظمة VRF للأبراج والمكاتب والمجمعات التجارية بدون وسطاء.",
        duoRightTitle: "حضور قوي على الجوال و Google والذكاء الاصطناعي",
        duoRightDesc:
            "ملاك العقارات والمطورون والمكاتب الاستشارية يبحثون عبر الجوال على Google و LinkedIn و Instagram ومساعدات الذكاء الاصطناعي.",
        benefitsHeadingHtml: () =>
            `لماذا تختار شركات التكييف والهندسة الكهروميكانيكية منصة <span style="color:#D59B2B;">DuctedExpert.com</span>:`,
        benefit1Title: "0% عمولة، بيانات تواصل مباشرة وحصرية تامة",
        benefit1DescHtml: () =>
            "<strong>بدون أي عمولة</strong> على عقودكم، <strong>وبدون إخفاء لرقم هاتفكم أو بريدكم</strong>، <strong>وبدون مضاربة بين 5 شركات</strong>: العميل يختار شركتكم ويتصل بكم مباشرة.",
        benefit2Title: "شارة «خبير معتمد Verified Expert» وعدد محدود لكل مدينة",
        benefit2DescHtml:
            "أبرزوا تراخيصكم، مشاريعكم المنفذة وجودة التنفيذ لحماية هوامش أرباحكم والتميز عن العروض العشوائية منخفضة الجودة.",
        benefit3Title: "ما يصل إلى 120 مقالاً تقنياً محسّناً لنتائج Google والذكاء الاصطناعي",
        benefit3DescHtml:
            "نعزز ظهور شركتكم في مدينتكم حول تخصصاتكم (تكييف مخفي، دكت، VRF، صيانة وعقود MEP) في Google و ChatGPT و Perplexity.",
        benefit4Title: "جاهزية كاملة قبل ذروة موسم الصيف والمشاريع الكبرى",
        benefit4DescHtml:
            "فترة الشتاء والربيع هي التوقيت الأمثل لتثبيت موقعكم الرقمي في الصدارة قبل انطلاق ذروة الطلب على أنظمة التبريد والتكييف.",
        bottomBadge: "تسجيل إلكتروني خلال دقيقتين • ملف شركة تكييف معتمدة",
        bottomHeadingHtml:
            `انطلقوا باستراتيجية رقمية أقوى عبر <span style="color:#D59B2B;">DuctedExpert.com</span>:`,
        bottomLead: () =>
            "شاهدوا الفيديو التعريفي باللغة العربية وسجّلوا شركتكم مباشرة لحجز حضوركم في مدينتكم قبل ذروة الموسم القادم.",
        step1Html: (_brand, videoUrl) =>
            `<strong>1. مشاهدة الفيديو والمنصة باللغة العربية:</strong> عبر الرابط المباشر على <a href="${videoUrl}" target="_blank" dir="ltr" style="color:#D59B2B;font-weight:700;text-decoration:underline;">DuctedExpert.com/ar</a>`,
        step2Html: (contactEmail, siteUrl) =>
            `<strong>2. التسجيل المباشر أو التواصل معنا:</strong> عبر <a href="${siteUrl}/inscription" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">نموذج تسجيل الشركات</a>، أو صفحة <a href="${siteUrl}/contact" target="_blank" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">اتصل بنا</a>، أو مراسلتنا على <a href="mailto:${contactEmail}" dir="ltr" style="color:#D59B2B;font-weight:700;text-decoration:underline;">${contactEmail}</a>.`,
        bottomSecondaryCta: "تسجيل شركتي مباشرة عبر الإنترنت ←",
        legalNotice: () =>
            "مراسلة مهنية موجهة لشركات التكييف والتبريد والأعمال الكهروميكانيكية MEP (DuctedExpert.com — EXCEED DIGITAL SAS).",
        gdprPrefix: "يمكنكم في أي وقت",
        demoPath: "/ar/contact",
        registerPath: "/ar/inscription",
    },
};

function escapeHtml(str: string): string {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

/**
 * Renders the full 5-block Agency-Grade HTML Marketing Email (modeled on the Bureau d'Études & CVC Master HTML templates):
 * - Bloc 1: Dark Navy #1F2D3D Hero + Official Logo + Gold Eyebrow Pill + Two-Tone H1 + Clickable Wide Video Card + Double Pill CTA (Outlook VML ready)
 * - Bloc 2: Editorial Personalized Message + 4 HVAC Specialty Pills (#FEF3C7) + Left-Border Gold Quote Card
 * - Bloc 3: 2-Column Responsive Visual Duo (Residential/Commercial HVAC + Mobile/Google/AI Visibility)
 * - Bloc 4: 4 Exclusive Benefit Cards on #F8FAFC (with #D59B2B highlighted lead card & country flags)
 * - Bloc 5: Dark Navy #1F2D3D 2-Step Action Banner + Double Bottom Pill CTA + #16202C Legal/GDPR Footer
 */
export function buildProMarketingEmailHtml(opts: ProMarketingEmailOptions): {
    html: string;
    landingUrl: string;
    brandName: string;
} {
    const cc = (opts.countryCode || "FR").toUpperCase();
    const id = resolveStrictBrandIdentity(cc, opts.lang);
    const effectiveLang = (
        opts.lang ||
        (cc === "FR" || cc === "CH" || cc === "BE" || cc === "MA" || cc === "CA_QC"
            ? "fr"
            : cc === "DE"
            ? "de"
            : cc === "FI"
            ? "fi"
            : cc === "ES"
            ? "es"
            : cc === "IT"
            ? "it"
            : cc === "AE" || cc === "SA" || cc === "QA" || cc === "AE_QA"
            ? "ar"
            : "en")
    ).toLowerCase();

    const copy = LAYOUT_I18N[effectiveLang] || LAYOUT_I18N.en;
    const isRtl = effectiveLang === "ar";
    const landingUrl = opts.useShort30s ? id.shortVideoSiteUrl : id.fullVideoSiteUrl;
    const primaryCtaLabel = opts.useShort30s ? id.shortCtaLabel : id.fullCtaLabel;
    const contactEmail =
        cc === "FR" || cc === "CH" || cc === "BE" ? "contact@gainable.fr" : "contact@ductedexpert.com";

    // STRICT RULE: /demo is EXCLUSIVELY for Francophone markets (FR, CH, BE, MA, CA_QC).
    // All non-Francophone markets (DE, FI, ES, EN, IT, AR on DuctedExpert.com) point secondary CTAs directly to online registration (/locale/inscription).
    const isFrancophone = effectiveLang === "fr";
    const secondaryUrl = isFrancophone
        ? `${id.siteUrl}/demo`
        : `${id.siteUrl}/inscription`;

    // Header Logo treatment on dark #1F2D3D hero:
    // - Gainable.fr has an official pure-white transparent logo
    // - Gainable.ch, Gainable.be, and DuctedExpert.com have dark-navy typography, so they sit inside a crisp white rounded capsule
    const isGainableFr = cc === "FR";
    const headerLogoHtml = isGainableFr
        ? `<img src="https://www.gainable.fr/gainable-fr-logo-blanc-officiel-climatisation.png" alt="Gainable.fr" width="190" style="width:190px;max-width:190px;height:auto;margin:0 auto;display:block;border:0;" />`
        : `<div style="display:inline-block;background-color:#FFFFFF;padding:10px 22px;border-radius:14px;box-shadow:0 8px 20px rgba(0,0,0,0.28);">
             <img src="${id.logoUrl}" alt="${id.brandName}" width="185" style="width:185px;max-width:185px;height:auto;margin:0 auto;display:block;border:0;" />
           </div>`;

    // Hero Visual Card:
    // - For FR/CH/BE 1-min presentation, email-cvc-video-pourquoi.jpg already has the official play button baked in.
    // - For all other cases (30s short or DE/FI/ES/EN/IT), we use universal studio photography (zero French text!) + localized Gold/Dark Play Banner!
    const useFrenchPourquoiThumb = (cc === "FR" || cc === "CH" || cc === "BE") && !opts.useShort30s;
    const useArabicPourquoiThumb = isRtl && !opts.useShort30s;
    const heroPhotoUrl = useFrenchPourquoiThumb
        ? "https://www.gainable.fr/images/email-cvc-video-pourquoi.jpg?v=1"
        : useArabicPourquoiThumb
        ? "https://mppxucdjziuaovdfeknj.supabase.co/storage/v1/object/public/gainable-assets/uploads/email-video-thumb-ar-w3.jpg"
        : "https://www.gainable.fr/images/email-cvc-terrain-wide.jpg?v=1";

    const heroVisualCardHtml = useFrenchPourquoiThumb || useArabicPourquoiThumb
        ? `<a href="${opts.videoTrackingUrl}" target="_blank" style="text-decoration:none;display:block;margin-bottom:26px;">
             <img src="${heroPhotoUrl}" alt="${escapeHtml(primaryCtaLabel)}" width="548" style="width:100%;max-width:548px;height:auto;border-radius:16px;border:3px solid rgba(213,155,43,0.52);box-shadow:0 12px 28px rgba(0,0,0,0.38);margin:0 auto;display:block;" />
           </a>`
        : `<a href="${opts.videoTrackingUrl}" target="_blank" style="text-decoration:none;display:block;margin-bottom:26px;">
             <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:548px;margin:0 auto;border-radius:16px;overflow:hidden;border:3px solid #D59B2B;box-shadow:0 12px 28px rgba(0,0,0,0.38);background-color:#16202C;">
               <tr>
                 <td>
                   <img src="${heroPhotoUrl}" alt="${escapeHtml(primaryCtaLabel)}" width="548" style="width:100%;max-width:548px;height:auto;display:block;border:0;" />
                 </td>
               </tr>
               <tr>
                 <td align="center" style="background-color:#16202C;border-top:2px solid #D59B2B;padding:13px 18px;">
                   <span style="display:inline-block;background-color:#D59B2B;color:#1F2D3D;font-weight:800;font-size:11px;padding:3px 9px;border-radius:999px;margin-right:8px;vertical-align:middle;">${isRtl ? (opts.useShort30s ? "30 ثانية" : "دقيقة واحدة") : (opts.useShort30s ? "30 SEC" : "1 MIN")}</span>
                   <span style="color:#FFFFFF;font-family:'Montserrat',Tahoma,Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:${isRtl ? "0" : "0.4px"};vertical-align:middle;">
                     ${escapeHtml(copy.videoBannerLabel(id.brandName, opts.useShort30s))}
                   </span>
                 </td>
               </tr>
             </table>
           </a>`;

    const paragraphsHtml = opts.bodyText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map(
            (p) =>
                `<p style="margin:0 0 16px 0;font-size:14.5px;line-height:1.72;color:#475569;">${escapeHtml(p).replace(
                    /\n/g,
                    "<br/>"
                )}</p>`
        )
        .join("\n");

    const pillsHtml = copy.specialtyPills
        .map(
            (pill) =>
                `<span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">${escapeHtml(
                    pill
                )}</span>`
        )
        .join("\n");

    const heroBadge = opts.heroBadgeOverride || copy.defaultHeroBadge(id.brandName);
    const heroLine1 = opts.heroTitleLine1Override || copy.defaultHeroLine1;
    const heroLine2 = opts.heroTitleLine2Override || copy.defaultHeroLine2(id.brandName);
    const heroSub = opts.heroSubtitleOverride || copy.defaultHeroSubtitle(id.brandName, opts.useShort30s);
    const sectionH2Html = opts.sectionTitleOverride
        ? escapeHtml(opts.sectionTitleOverride)
        : copy.defaultSectionTitleHtml(id.brandName);

    const html = `<!DOCTYPE html>
<html lang="${effectiveLang}" dir="${isRtl ? "rtl" : "ltr"}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="robots" content="noindex, nofollow">
    <title>${escapeHtml(id.brandName)} — ${escapeHtml(heroLine1)}</title>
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
        ${escapeHtml(copy.preheader(id.brandName))}&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#E2E8F0;padding:18px 8px 28px 8px;">
        <tr>
            <td align="center">

                <div style="font-size:11px;color:#64748B;margin-bottom:10px;text-align:center;">
                    ${escapeHtml(copy.onlineMirrorPrefix)} <a href="${opts.videoTrackingUrl}" target="_blank" style="color:#1F2D3D;text-decoration:underline;font-weight:700;">${escapeHtml(copy.onlineMirrorLink)}</a>.
                </div>

                <table role="presentation" class="email-container" width="620" cellpadding="0" cellspacing="0" border="0" style="width:620px;max-width:620px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;box-shadow:0 16px 36px rgba(31,45,61,0.14);">

                    <!-- =========================================================
                         BLOC 1 : HERO SOMBRE #1F2D3D + LOGO + VIDÉO CLIQUABLE
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" align="center" style="background-color:#1F2D3D;padding:34px 36px 38px 36px;text-align:center;">
                            <a href="${opts.videoTrackingUrl}" target="_blank" style="text-decoration:none;display:inline-block;margin-bottom:20px;">
                                ${headerLogoHtml}
                            </a>

                            <div style="margin-bottom:14px;">
                                <span style="display:inline-block;background-color:rgba(213,155,43,0.18);color:#D59B2B;border:1px solid rgba(213,155,43,0.45);font-size:11px;font-weight:700;letter-spacing:${isRtl ? "0" : "1.2px"};text-transform:uppercase;padding:6px 16px;border-radius:999px;">
                                    ${escapeHtml(heroBadge)}
                                </span>
                            </div>

                            <h1 class="hero-title" style="margin:0 0 14px 0;font-family:'Montserrat',Tahoma,Helvetica,Arial,sans-serif;font-size:27px;font-weight:800;letter-spacing:${isRtl ? "0" : "0.5px"};line-height:1.32;text-transform:uppercase;">
                                <span style="color:#FFFFFF;">${escapeHtml(heroLine1)}</span><br/>
                                <span style="color:#D59B2B;">${escapeHtml(heroLine2)}</span>
                            </h1>

                            <p style="margin:0 auto 22px auto;max-width:530px;font-size:14.5px;line-height:1.65;color:#E2E8F0;font-weight:500;">
                                ${escapeHtml(heroSub)}
                            </p>

                            ${heroVisualCardHtml}

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-bottom:12px;">
                                        <!--[if mso]>
                                        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${opts.videoTrackingUrl}" style="height:52px;v-text-anchor:middle;width:470px;" arcsize="50%" stroke="f" fillcolor="#D59B2B">
                                            <w:anchorlock/>
                                            <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">${escapeHtml(primaryCtaLabel)}</center>
                                        </v:roundrect>
                                        <![endif]-->
                                        <!--[if !mso]><!-- -->
                                        <a href="${opts.videoTrackingUrl}" target="_blank" class="pill-btn" style="display:inline-block;background-color:#D59B2B;color:#FFFFFF;font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:16px 30px;border-radius:999px;box-shadow:0 8px 20px rgba(213,155,43,0.35);">
                                            ${escapeHtml(primaryCtaLabel)}
                                        </a>
                                        <!--<![endif]-->
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center">
                                        <a href="${secondaryUrl}" target="_blank" class="pill-btn" style="display:inline-block;background-color:#FFFFFF;color:#1F2D3D;font-family:'Montserrat',Arial,sans-serif;font-size:12.5px;font-weight:700;text-decoration:none;padding:11px 26px;border-radius:999px;">
                                            ${escapeHtml(copy.secondaryTopCta(id.brandName))}
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 2 : MESSAGE PERSONNALISÉ + TAGS MÉTIER + CITATION OR
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color:#FFFFFF;padding:34px 36px 26px 36px;text-align:${isRtl ? "right" : "left"};">
                            <h2 style="margin:0 0 16px 0;font-family:'Montserrat',Arial,sans-serif;font-size:20.5px;font-weight:700;color:#1F2D3D;line-height:1.35;">
                                ${sectionH2Html}
                            </h2>

                            ${paragraphsHtml}

                            <div style="margin:16px 0 18px 0;">
                                ${pillsHtml}
                            </div>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;${isRtl ? "border-right:4px solid #D59B2B;border-radius:12px 0 0 12px;" : "border-left:4px solid #D59B2B;border-radius:0 12px 12px 0;"}margin:12px 0 6px 0;">
                                <tr>
                                    <td style="padding:16px 20px;">
                                        <div style="font-size:13.5px;font-weight:700;color:#1F2D3D;line-height:1.58;">
                                            ${escapeHtml(copy.goldQuote(id.brandName))}
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 3 : DUO VISUEL 2 COLONNES (CHANTIERS CVC & MOBILE/IA)
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color:#FFFFFF;padding:4px 36px 32px 36px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td class="col-half" width="48%" valign="top" style="padding-right:10px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
                                            <tr>
                                                <td>
                                                    <a href="${opts.videoTrackingUrl}" target="_blank" style="text-decoration:none;display:block;">
                                                        <img src="https://www.gainable.fr/images/email-cvc-clim-split.jpg?v=1" alt="${escapeHtml(copy.duoLeftTitle)}" width="262" style="width:100%;height:auto;display:block;" />
                                                    </a>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding:14px 16px;">
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:5px;">${escapeHtml(copy.duoLeftTitle)}</div>
                                                    <div style="font-size:12.5px;line-height:1.55;color:#64748B;">${escapeHtml(copy.duoLeftDesc)}</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td class="col-half" width="48%" valign="top" style="padding-left:10px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
                                            <tr>
                                                <td>
                                                    <a href="${opts.videoTrackingUrl}" target="_blank" style="text-decoration:none;display:block;">
                                                        <img src="https://www.gainable.fr/images/email-bet-handshake.jpg?v=3" alt="${escapeHtml(copy.duoRightTitle)}" width="262" style="width:100%;height:auto;display:block;" />
                                                    </a>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding:14px 16px;">
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:5px;">${escapeHtml(copy.duoRightTitle)}</div>
                                                    <div style="font-size:12.5px;line-height:1.55;color:#64748B;">${escapeHtml(copy.duoRightDesc)}</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 4 : LES 4 AVANTAGES EXCLUSIFS SUR FOND #F8FAFC
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color:#F8FAFC;padding:30px 36px;border-top:1px solid #F1F5F9;border-bottom:1px solid #F1F5F9;text-align:${isRtl ? "right" : "left"};">
                            <h3 style="margin:0 0 18px 0;font-family:'Montserrat',Arial,sans-serif;font-size:18px;font-weight:700;color:#1F2D3D;">
                                ${copy.benefitsHeadingHtml(id.brandName)}
                            </h3>

                            <!-- Carte 1 : Bordure Or 2px -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:2px solid #D59B2B;border-radius:12px;margin-bottom:11px;box-shadow:0 4px 12px rgba(213,155,43,0.10);">
                                <tr>
                                    <td style="padding:16px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top:5px;"><div style="width:9px;height:9px;border-radius:50%;background-color:#D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:5px;">${escapeHtml(copy.benefit1Title)}</div>
                                                    <div style="font-size:13px;line-height:1.58;color:#475569;">${copy.benefit1DescHtml(id.brandName)}</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Carte 2 -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:11px;">
                                <tr>
                                    <td style="padding:15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top:5px;"><div style="width:9px;height:9px;border-radius:50%;background-color:#D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:4px;">${escapeHtml(copy.benefit2Title)}</div>
                                                    <div style="font-size:13px;line-height:1.55;color:#64748B;">${copy.benefit2DescHtml}</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Carte 3 -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:11px;">
                                <tr>
                                    <td style="padding:15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top:5px;"><div style="width:9px;height:9px;border-radius:50%;background-color:#D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:4px;">${escapeHtml(copy.benefit3Title)}</div>
                                                    <div style="font-size:13px;line-height:1.55;color:#64748B;">${copy.benefit3DescHtml}</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Carte 4 -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;">
                                <tr>
                                    <td style="padding:15px 18px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td width="18" valign="top" style="padding-top:5px;"><div style="width:9px;height:9px;border-radius:50%;background-color:#D59B2B;"></div></td>
                                                <td>
                                                    <div style="font-size:14px;font-weight:700;color:#1F2D3D;margin-bottom:4px;">${escapeHtml(copy.benefit4Title)}</div>
                                                    <div style="font-size:13px;line-height:1.55;color:#64748B;">${copy.benefit4DescHtml}</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- =========================================================
                         BLOC 5 : BANDEAU SOMBRE #1F2D3D D'ACTIVATION EN 2 ÉTAPES
                         ========================================================= -->
                    <tr>
                        <td class="sec-pad" style="background-color:#1F2D3D;padding:36px 36px;color:#FFFFFF;">
                            <div style="text-align:center;margin-bottom:10px;">
                                <span style="display:inline-block;background-color:rgba(213,155,43,0.20);color:#D59B2B;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:5px 14px;border-radius:999px;">
                                    ${escapeHtml(copy.bottomBadge)}
                                </span>
                            </div>

                            <h3 style="margin:0 0 12px 0;font-family:'Montserrat',Arial,sans-serif;font-size:20px;font-weight:700;color:#FFFFFF;text-align:center;line-height:1.35;">
                                ${copy.bottomHeadingHtml}
                            </h3>

                            <p style="margin:0 auto 22px auto;max-width:510px;font-size:13.5px;line-height:1.6;color:#CBD5E1;text-align:center;">
                                ${escapeHtml(copy.bottomLead(id.brandName))}
                            </p>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px;">
                                <tr>
                                    <td width="40" valign="top"><div style="width:28px;height:28px;line-height:28px;border-radius:50%;background-color:#D59B2B;color:#1F2D3D;text-align:center;font-weight:800;font-size:13px;">1</div></td>
                                    <td valign="top" style="font-size:13.5px;color:#E2E8F0;line-height:1.55;">
                                        ${copy.step1Html(id.brandName, opts.videoTrackingUrl)}
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:26px;">
                                <tr>
                                    <td width="40" valign="top"><div style="width:28px;height:28px;line-height:28px;border-radius:50%;background-color:#D59B2B;color:#1F2D3D;text-align:center;font-weight:800;font-size:13px;">2</div></td>
                                    <td valign="top" style="font-size:13.5px;color:#E2E8F0;line-height:1.55;">
                                        ${copy.step2Html(contactEmail, id.siteUrl)}
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-bottom:12px;">
                                        <!--[if mso]>
                                        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${opts.videoTrackingUrl}" style="height:52px;v-text-anchor:middle;width:460px;" arcsize="50%" stroke="f" fillcolor="#D59B2B">
                                            <w:anchorlock/>
                                            <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">${escapeHtml(id.primaryButtonLabel)}</center>
                                        </v:roundrect>
                                        <![endif]-->
                                        <!--[if !mso]><!-- -->
                                        <a href="${opts.videoTrackingUrl}" target="_blank" class="pill-btn" style="display:inline-block;background-color:#D59B2B;color:#FFFFFF;font-family:'Montserrat',Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:16px 32px;border-radius:999px;box-shadow:0 8px 22px rgba(213,155,43,0.35);">
                                            ${escapeHtml(id.primaryButtonLabel)}
                                        </a>
                                        <!--<![endif]-->
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center">
                                        <a href="${secondaryUrl}" target="_blank" class="pill-btn" style="display:inline-block;background-color:#FFFFFF;color:#1F2D3D;font-family:'Montserrat',Arial,sans-serif;font-size:12.5px;font-weight:700;text-decoration:none;padding:11px 26px;border-radius:999px;">
                                            ${escapeHtml(copy.bottomSecondaryCta)}
                                        </a>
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
                            <p style="margin:0 0 6px 0;font-size:14px;font-weight:700;color:#FFFFFF;">${escapeHtml(id.brandName)}</p>
                            <p style="margin:0 0 10px 0;color:#CBD5E1;font-size:12px;">${escapeHtml(id.footerTagline)}</p>
                            <p style="margin:0 0 12px 0;">
                                <a href="${opts.videoTrackingUrl}" target="_blank" style="color:#D59B2B;text-decoration:none;font-weight:700;">${escapeHtml(id.siteUrl.replace("https://", ""))}</a>
                                &nbsp;&bull;&nbsp;
                                <a href="mailto:${contactEmail}" style="color:#D59B2B;text-decoration:none;font-weight:700;">${contactEmail}</a>
                            </p>
                            <div style="border-top:1px solid #293849;padding-top:12px;margin-top:8px;font-size:11px;color:#94A3B8;">
                                ${escapeHtml(copy.legalNotice(id.brandName))}<br/>
                                ${escapeHtml(copy.gdprPrefix)} <a href="${opts.unsubscribeUrl}" target="_blank" style="color:#D59B2B;text-decoration:underline;font-weight:700;">${escapeHtml(id.unsubscribeLabel)}</a>.
                            </div>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

    return { html, landingUrl, brandName: id.brandName };
}
