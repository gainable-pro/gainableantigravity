export interface ProgramMarketSpec {
    countryCode: "FR" | "CH" | "BE" | "GB" | "CA" | "US" | "DE" | "ES" | "IT" | "FI" | "AE" | "SA" | "QA";
    countryLabelFr: string;
    flag: string;
    lang: "fr" | "en" | "de" | "es" | "it" | "fi" | "ar";
    brandName: string;
    recipientPoolCount: number;
    sampleCompany: string;
    sampleCity: string;
    sendHourLabel: string;
}

export const TEN_MARKETS: ProgramMarketSpec[] = [
    {
        countryCode: "FR",
        countryLabelFr: "France",
        flag: "🇫🇷",
        lang: "fr",
        brandName: "Gainable.fr",
        recipientPoolCount: 9614,
        sampleCompany: "votre entreprise",
        sampleCity: "votre secteur",
        sendHourLabel: "08h45",
    },
    {
        countryCode: "CH",
        countryLabelFr: "Suisse",
        flag: "🇨🇭",
        lang: "fr",
        brandName: "Gainable.ch",
        recipientPoolCount: 844,
        sampleCompany: "votre entreprise",
        sampleCity: "votre secteur",
        sendHourLabel: "09h00",
    },
    {
        countryCode: "BE",
        countryLabelFr: "Belgique",
        flag: "🇧🇪",
        lang: "fr",
        brandName: "Gainable.be",
        recipientPoolCount: 333,
        sampleCompany: "votre entreprise",
        sampleCity: "votre secteur",
        sendHourLabel: "09h00",
    },
    {
        countryCode: "GB",
        countryLabelFr: "Angleterre (UK)",
        flag: "🇬🇧",
        lang: "en",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 1722,
        sampleCompany: "your company",
        sampleCity: "your service area",
        sendHourLabel: "09h15",
    },
    {
        countryCode: "CA",
        countryLabelFr: "Canada",
        flag: "🇨🇦",
        lang: "en",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 2667,
        sampleCompany: "your company",
        sampleCity: "your service area",
        sendHourLabel: "09h15",
    },
    {
        countryCode: "US",
        countryLabelFr: "États-Unis (USA)",
        flag: "🇺🇸",
        lang: "en",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 1317,
        sampleCompany: "your company",
        sampleCity: "your service area",
        sendHourLabel: "09h15",
    },
    {
        countryCode: "DE",
        countryLabelFr: "Allemagne",
        flag: "🇩🇪",
        lang: "de",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 2329,
        sampleCompany: "Ihr Fachbetrieb",
        sampleCity: "Ihrer Region",
        sendHourLabel: "09h00",
    },
    {
        countryCode: "ES",
        countryLabelFr: "Espagne",
        flag: "🇪🇸",
        lang: "es",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 831,
        sampleCompany: "su empresa",
        sampleCity: "su zona",
        sendHourLabel: "10h00",
    },
    {
        countryCode: "IT",
        countryLabelFr: "Italie",
        flag: "🇮🇹",
        lang: "it",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 2412,
        sampleCompany: "la vostra azienda",
        sampleCity: "la vostra zona",
        sendHourLabel: "09h30",
    },
    {
        countryCode: "FI",
        countryLabelFr: "Finlande",
        flag: "🇫🇮",
        lang: "fi",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 294,
        sampleCompany: "yrityksenne",
        sampleCity: "alueellanne",
        sendHourLabel: "09h00",
    },
    {
        countryCode: "AE",
        countryLabelFr: "Émirats Arabes Unis",
        flag: "🇦🇪",
        lang: "ar",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 693,
        sampleCompany: "شركتكم",
        sampleCity: "مدينتكم",
        sendHourLabel: "08h15",
    },
    {
        countryCode: "SA",
        countryLabelFr: "Arabie Saoudite",
        flag: "🇸🇦",
        lang: "ar",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 356,
        sampleCompany: "شركتكم",
        sampleCity: "مدينتكم",
        sendHourLabel: "08h15",
    },
    {
        countryCode: "QA",
        countryLabelFr: "Qatar",
        flag: "🇶🇦",
        lang: "ar",
        brandName: "DuctedExpert.com",
        recipientPoolCount: 167,
        sampleCompany: "شركتكم",
        sampleCity: "مدينتكم",
        sendHourLabel: "08h15",
    },
];

function smoothGenericSectorGrammar(text: string, lang: string): string {
    let out = text;
    if (lang === "fr") {
        out = out
            .replace(/sur le secteur de votre secteur/gi, "sur votre secteur")
            .replace(/le secteur de votre secteur/gi, "votre secteur")
            .replace(/autour de votre secteur/gi, "sur votre secteur")
            .replace(/\bà votre secteur\b/gi, "sur votre secteur")
            .replace(/toute l'équipe votre entreprise/gi, "toute votre équipe")
            .replace(/l'équipe votre entreprise/gi, "votre équipe")
            .replace(/chez votre entreprise/gi, "dans votre entreprise")
            .replace(/\bà votre entreprise\b/gi, "à votre équipe");
    } else if (lang === "en") {
        out = out
            .replace(/for the your service area area/gi, "in your service area")
            .replace(/securing your service area for/gi, "securing your local territory for")
            .replace(/the your company team/gi, "your team")
            .replace(/Happy New Year 2027, your company!/gi, "Happy New Year 2027 to your team!");
    } else if (lang === "de") {
        out = out
            .replace(/im Raum Ihrer Region/g, "in Ihrer Region")
            .replace(/Standort Ihrer Region/g, "Ihren Standort")
            .replace(/für Ihr Fachbetrieb/g, "für Ihren Fachbetrieb")
            .replace(/an Ihr Fachbetrieb/g, "an Ihren Fachbetrieb")
            .replace(/von Ihr Fachbetrieb/g, "Ihres Fachbetriebs")
            .replace(/bei Ihr Fachbetrieb/g, "in Ihrem Fachbetrieb");
    } else if (lang === "es") {
        out = out
            .replace(/en la zona de su zona/gi, "en su zona")
            .replace(/la zona de su zona/gi, "su zona")
            .replace(/disponibilidad de su zona/gi, "disponibilidad en su zona")
            .replace(/equipo de su empresa/gi, "equipo");
    } else if (lang === "it") {
        out = out
            .replace(/nella zona di la vostra zona/gi, "nella vostra zona")
            .replace(/\ba la vostra zona\b/gi, "nella vostra zona")
            .replace(/\bsu la vostra zona\b/gi, "nella vostra zona")
            .replace(/\bdi la vostra zona\b/gi, "della vostra zona")
            .replace(/bloccare la vostra zona/gi, "riservare la vostra zona")
            .replace(/\ba la vostra azienda\b/gi, "alla vostra azienda")
            .replace(/\bdi la vostra azienda\b/gi, "della vostra azienda");
    } else if (lang === "fi") {
        out = out
            .replace(/alueella alueellanne/gi, "omalla alueellanne")
            .replace(/alueelle alueellanne/gi, "omalle alueellenne")
            .replace(/alueelta alueellanne/gi, "omalta alueeltanne")
            .replace(/alueen alueellanne/gi, "oman alueenne")
            .replace(/varaa alueellanne/gi, "varaa oma alueenne")
            .replace(/\(alueellanne\)/gi, "omalla alueellanne")
            .replace(/yrityksen yrityksenne/gi, "yrityksenne")
            .replace(/yritykselle yrityksenne/gi, "yrityksellenne")
            .replace(/yrityksenne -tiimille/gi, "tiimillenne")
            .replace(/, yrityksenne!/gi, "!");
    } else if (lang === "ar") {
        out = out
            .replace(/فريق شركتكم/g, "فريقكم")
            .replace(/شركة شركتكم/g, "شركتكم")
            .replace(/لشركة شركتكم/g, "لشركتكم")
            .replace(/منطقة مدينتكم/g, "مدينتكم")
            .replace(/مدينة مدينتكم/g, "مدينتكم");
    }
    return out;
}

export type PeriodKey = "dec_mid" | "dec_w3" | "dec_w4" | "jan" | "feb";

interface BiWeeklyStepBlueprint {
    stepNum: number; // 1..22
    periodKey: PeriodKey;
    isoDate: string;
    dateLabelFr: string;
    defaultVideo: "short" | "presentation";
    phaseLabelFr: string;
    frenchSummaryAngle: string;
    copyByLang: Record<
        "fr" | "en" | "de" | "es" | "it" | "fi",
        (ctx: { brand: string; countryCode: string; city: string; company: string }) => {
            heroBadge: string;
            heroLine1: string;
            heroLine2: string;
            subject: string;
            body: string;
        }
    >;
}

function frClosing(brand: string, cc: string, city: string): string {
    if (cc === "CH") {
        return `Souhaitez-vous qu'on fasse un point conseil de 10 minutes sur votre positionnement autour de ${city} ?\n\nL'équipe Conseil ${brand}`;
    }
    if (cc === "BE") {
        return `Avez-vous quelques minutes cette semaine pour sécuriser votre zone autour de ${city} ?\n\nL'équipe Conseil ${brand}`;
    }
    return `Avez-vous quelques minutes cette semaine pour faire le point sur le secteur de ${city} ?\n\nL'équipe Conseil ${brand}`;
}

function enTerms(cc: string) {
    if (cc === "GB") {
        return {
            enquiries: "enquiries",
            trades: "concealed ducted air conditioning, VRF/VRV, multi-split, and heat pump installations",
            regionWord: "borough or county",
        };
    }
    if (cc === "CA") {
        return {
            enquiries: "project inquiries",
            trades: "ducted heat pumps, VRF/VRV commercial systems, multi-zones, and central air conditioning",
            regionWord: "city and service area",
        };
    }
    return {
        enquiries: "customer inquiries",
        trades: "concealed ducted AC, VRF/VRV systems, multi-zone mini-splits, and heat pumps",
        regionWord: "service territory",
    };
}

const TWENTY_TWO_STEPS: BiWeeklyStepBlueprint[] = [
    // =========================================================================
    // SEMAINE 1 : MI-DÉCEMBRE (Mardi 15/12 & Jeudi 17/12)
    // =========================================================================
    {
        stepNum: 1,
        periodKey: "dec_mid",
        isoDate: "2026-12-15",
        dateLabelFr: "Mardi 15 Décembre 2026",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #1/22 • Semaine Mi-Décembre (1/2)",
        frenchSummaryAngle: "Découverte avant-fêtes en 30s : 0 % commission & fin des leads revendus à 5 concurrents.",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • DÉCOUVERTE EN 30 SECONDES (0 % COMMISSION)`,
                heroLine1: "FINI LES LEADS PARTAGÉS À 5",
                heroLine2: "REPRENEZ VOS DEVIS CVC EN DIRECT",
                subject: `[Vidéo 30s] Pourquoi les pros CVC sur ${city} rejoignent ${brand}`,
                body: `Bonjour,\n\nDécembre est souvent un mois un peu plus calme côté pose de climatisation gainable, VRV et multi-splits : c'est le moment idéal pour découvrir en 30 secondes comment ${brand} remet les vrais installateurs au centre du jeu.\n\nContrairement aux plateformes qui masquent les numéros et revendent la même demande à 5 concurrents, ${brand} affiche les coordonnées de ${company} en clair avec 0 % de commission sur vos travaux.\n\nAujourd'hui, particuliers et pros cherchent tout sur leur téléphone (Google, réseaux sociaux et agents IA) : notre équipe Conseil vous accompagne pour devenir la référence sur ${city}.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, countryCode, city, company }) => {
                const t = enTerms(countryCode);
                return {
                    heroBadge: `${brand.toUpperCase()} • 30-SECOND OVERVIEW • 0% COMMISSION`,
                    heroLine1: "STOP BUYING SHARED HVAC LEADS",
                    heroLine2: "GET 100% DIRECT PROJECT ENQUIRIES",
                    subject: `[30s Video] How ${company} wins direct HVAC work in ${city} (0% commission)`,
                    body: `Hi there,\n\nMid-December is usually a calmer window in HVAC installation — making it the best time to take a quick 30-second look at how ${brand} helps contractors win ${t.trades} without middlemen.\n\nInstead of lead portals selling the same homeowner to 5 competitors, ${brand} displays ${company}'s phone and website openly with 0% commission on your jobs.\n\nCustomers now search everywhere on their phones — Google, Facebook, Instagram, LinkedIn, and AI search assistants. Watch the 30-second video below to see how we position your firm #1 in ${city}.\n\nWarm regards,\nThe ${brand} Advisory Team`,
                };
            },
            de: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • 30-SEKUNDEN-KURZVIDEO • 0 % PROVISION`,
                heroLine1: "SCHLUSS MIT GETEILTEN LEADS",
                heroLine2: "DIREKTE KLIMA- & WÄRMEPUMPEN-ANFRAGEN",
                subject: `[30-Sek.-Video] Direkte Klima- & VRF-Aufträge in ${city} ohne Provision`,
                body: `Sehr geehrte Damen und Herren,\n\ndie ruhigeren Dezemberwochen bieten die ideale Gelegenheit für einen 30-Sekunden-Einblick, wie ${brand} qualifizierte Fachbetriebe für Kanal-Klimaanlagen, VRF/VRV-Systeme, Multi-Split und Wärmepumpen stärkt.\n\nStatt dieselbe Anfrage an 5 Wettbewerber zu verkaufen, zeigt ${brand} die Kontaktdaten von ${company} offen an — bei 0 % Provision auf Ihre Aufträge.\n\nPrivat- und Gewerbekunden suchen heute mobil auf Google, Social Media und über KI-Assistenten. Sehen Sie im Kurzvideo unten, wie Sie zur Nr. 1 in ${city} werden.\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • VÍDEO DE 30 SEGUNDOS • 0 % COMISIÓN`,
                heroLine1: "FIN A LOS LEADS COMPARTIDOS",
                heroLine2: "OBRAS DE CONDUCTOS Y VRV EN DIRECTO",
                subject: `[Vídeo 30s] Obras directas de climatización y conductos en ${city} (0 % comisión)`,
                body: `Hola,\n\nMediados de diciembre suele ser un momento más tranquilo en obra, perfecto para descubrir en 30 segundos cómo ${brand} conecta a ${company} en directo con clientes de climatización por conductos, VRV/VRF, multi-split y aerotermia.\n\nSin intermediarios ni leads revendidos a 5 instaladores: su teléfono y web aparecen visibles con 0 % de comisión.\n\nHoy todo se busca en el móvil (Google, redes sociales y agentes IA). Vea el vídeo corto abajo y descubra cómo ser el referente en ${city}.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • VIDEO BREVE 30 SECONDI • 0% COMMISSIONI`,
                heroLine1: "BASTA CONTATTI VENDUTI A 5 IMPRESE",
                heroLine2: "RICHIESTE DIRETTE CANALIZZATO E VRV",
                subject: `[Video 30s] Nuovi cantieri HVAC diretti a ${city} con 0% commissioni`,
                body: `Buongiorno,\n\nmetà dicembre offre finalmente qualche minuto più calmo per scoprire in 30 secondi come ${brand} mette in contatto diretto ${company} con chi cerca impianti canalizzati, sistemi VRV/VRF, multi-split e pompe di calore a ${city}.\n\nNessuna provvigione sui lavori e nessuna asta tra 5 concorrenti: i Vostri recapiti sono visibili in chiaro.\n\nGuardate il video di 30 secondi qui sotto per posizionare la Vostra azienda su Google, social e agenti IA.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • 30 SEKUNNIN VIDEO • 0 % KOMISSIO`,
                heroLine1: "EI ENÄÄ JAETTUJA MASSALIIDEJÄ",
                heroLine2: "SUORAT LVI- JA ILP-URAKAT ALUEELLASI",
                subject: `[30 sek video] Suorat LVI-, VRF- ja ILP-tarjouspyynnöt alueella ${city}`,
                body: `Hei,\n\nJoulukuun rauhallisempi hetki on erinomainen tilaisuus katsoa 30 sekunnissa, miten ${brand} tuo yritykselle ${company} suoria kanavoidun ilmastoinnin, VRF-, ILP- ja VILP-tarjouspyyntöjä alueella ${city}.\n\nEi välityspalkkioita eikä viidelle kilpailijalle myytyjä liidejä — yhteystietonne näkyvät suoraan asiakkaille.\n\nKatso lyhyt suomenkielinen video alta ja tutustu palveluun.\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 2,
        periodKey: "dec_mid",
        isoDate: "2026-12-17",
        dateLabelFr: "Jeudi 17 Décembre 2026",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #2/22 • Semaine Mi-Décembre (2/2)",
        frenchSummaryAngle: "Présentation 1 min avant les congés : anticiper les mois calmes CVC et bâtir sa visibilité mobile.",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • PRÉSENTATION COMPLÈTE 1 MINUTE`,
                heroLine1: "PROFITEZ DES MOIS PLUS CALMES",
                heroLine2: "POUR PRENDRE UNE LONGUEUR D'AVANCE",
                subject: `Avant les congés : 1 minute pour préparer la visibilité de ${company} sur ${city}`,
                body: `Bonjour,\n\nAvant la coupure des fêtes, nous savons que l'hiver est la période où l'on réfléchit aux chantiers de l'année suivante en gainable, VRV/DRV, splits et pompes à chaleur.\n\nQuand vos futurs clients cherchent un installateur sur leur smartphone — sur Google, Facebook, Instagram, LinkedIn ou via un agent IA — tombent-ils immédiatement sur ${company} à ${city} ?\n\nNous sommes là pour vous conseiller : découvrez dans notre vidéo d'1 minute comment notre plateforme propulse votre visibilité locale sans aucune commission sur vos devis.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, countryCode, city, company }) => {
                const t = enTerms(countryCode);
                return {
                    heroBadge: `${brand.toUpperCase()} • 1-MINUTE PLATFORM WALKTHROUGH`,
                    heroLine1: "USE THE QUIETER WINTER MONTHS",
                    heroLine2: "TO DOMINATE LOCAL SEARCH IN 2027",
                    subject: `Before the holidays: 1 minute to boost ${company}'s visibility in ${city}`,
                    body: `Hi there,\n\nBefore the holiday break begins, the slower winter season is the smartest time to look at how new ${t.enquiries} will find ${company} next year.\n\nToday, homeowners, architects, and commercial clients search on their phones across Google, social media, and AI assistants. If you aren't visible everywhere, a competitor gets the call.\n\nWatch our 1-minute presentation below to see how ${brand} builds your local authority in ${city} with up to 120 SEO articles and 0% commission.\n\nBest regards,\nThe ${brand} Advisory Team`,
                };
            },
            de: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • 1-MINUTEN-PRÄSENTATION AUF DEUTSCH`,
                heroLine1: "RUHIGE WINTERMONATE KLUG NUTZEN",
                heroLine2: "SICHTBARKEIT VOR DEM JAHRESWECHSEL AUFBAUEN",
                subject: `Vor den Feiertagen: 1 Minute für die Sichtbarkeit von ${company} in ${city}`,
                body: `Sehr geehrte Damen und Herren,\n\nbevor die Weihnachtsfeiertage beginnen, bietet der ruhigere Winter den besten Moment, um die Auftragsgewinnung für das kommende Jahr zu planen.\n\nOb Kanal-Klimaanlage, VRF-System oder Wärmepumpe: Kunden suchen heute auf dem Smartphone bei Google, LinkedIn, Instagram und über KI-Systeme. Unser Team berät Sie und positioniert ${company} als geprüften Referenzbetrieb in ${city} — ohne Provision.\n\nSehen Sie sich unten unsere 1-Minuten-Präsentation auf Deutsch an.\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • PRESENTACIÓN DE 1 MINUTO EN ESPAÑOL`,
                heroLine1: "APROVECHE LOS MESES MÁS TRANQUILOS",
                heroLine2: "PARA LIDERAR SU CIUDAD EN 2027",
                subject: `Antes de las fiestas: 1 minuto para impulsar ${company} en ${city}`,
                body: `Hola,\n\nAntes del parón navideño, los meses tranquilos de invierno son el mejor momento para preparar la captación de obras de conductos, VRV y aerotermia del próximo año.\n\nHoy particulares y profesionales buscan todo en su móvil: Google, Instagram, Facebook, LinkedIn y agentes IA. En 1 minuto de vídeo le mostramos cómo ${brand} posiciona a ${company} en ${city} con hasta 120 artículos SEO y 0 % de comisión.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • PRESENTAZIONE COMPLETA 1 MINUTO`,
                heroLine1: "SFRUTTATE I MESI PIÙ TRANQUILLI",
                heroLine2: "PER PREPARARE I CANTIERI DEL NUOVO ANNO",
                subject: `Prima delle feste: 1 minuto per la visibilità di ${company} a ${city}`,
                body: `Buongiorno,\n\nprima della pausa natalizia, il periodo invernale più tranquillo è l'occasione giusta per impostare la visibilità dei prossimi mesi su impianti canalizzati, VRV e pompe di calore.\n\nOggi clienti privati e studi tecnici cercano tutto dallo smartphone su Google, social e agenti IA. Guardate la presentazione di 1 minuto per scoprire come ${brand} valorizza ${company} a ${city} a 0% commissioni.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • 1 MINUUTIN ESITTELY SUOMEKSI`,
                heroLine1: "HYÖDYNNÄ TALVEN RAUHALLINEN HETKI",
                heroLine2: "RAKENNA ENSI VUODEN NÄKYVYYS NYT",
                subject: `Ennen joululomia: 1 minuutti yrityksen ${company} näkyvyyteen (${city})`,
                body: `Hei,\n\nEnnen joulun pyhiä talven rauhallisempi jakso tarjoaa parhaan hetken varmistaa, että asiakkaat löytävät yrityksenne ${company} helposti ensi vuonna.\n\nAsiakkaat hakevat LVI-, ilmastointi- ja lämpöpumppuosaajaa puhelimella Googlessa, somessa ja tekoälyhauissa. Katso 1 minuutin esittelyvideo alta — 0 % komissiolla.\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 2 : AVANT-DERNIÈRE SEMAINE DE DÉCEMBRE (Mardi 22/12 & Mercredi 23/12)
    // =========================================================================
    {
        stepNum: 3,
        periodKey: "dec_w3",
        isoDate: "2026-12-22",
        dateLabelFr: "Mardi 22 Décembre 2026",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #3/22 • Avant-dernière sem. Décembre (1/2)",
        frenchSummaryAngle: "Vœux chaleureux de Noël & souhaiter plein de beaux chantiers CVC + Vidéo Short 30s.",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • BONNES FÊTES DE FIN D'ANNÉE & CHANTIERS CVC`,
                heroLine1: "TRÈS BELLES FÊTES À VOTRE ÉQUIPE",
                heroLine2: "& PLEIN DE BEAUX CHANTIERS EN 2027",
                subject: `Bonnes fêtes à toute l'équipe ${company} & plein de chantiers sur ${city} !`,
                body: `Bonjour,\n\nÀ quelques jours de Noël, toute notre équipe tenait à vous souhaiter d'excellentes fêtes de fin d'année ainsi qu'une nouvelle année remplie de beaux chantiers rentables en climatisation gainable, VRV/DRV, multi-splits et PAC sur ${city}.\n\nVotre métier sur le terrain exige rigueur et passion toute l'année : profitez bien de cette pause méritée ! Et si vous avez 30 secondes au calme sur votre téléphone, jetez un œil à notre vidéo courte ci-dessous.\n\nNous serons ravis de vous conseiller pour faire de ${company} la référence vérifiée sur ${city} à 0 % de commission.\n\nTrès belles fêtes de Noël,\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, countryCode, city, company }) => {
                const t = enTerms(countryCode);
                return {
                    heroBadge: `${brand.toUpperCase()} • SEASON'S GREETINGS & PROFITABLE 2027 PROJECTS`,
                    heroLine1: "HAPPY HOLIDAYS TO YOUR ENTIRE TEAM",
                    heroLine2: "& PLENTY OF GREAT HVAC JOBS AHEAD",
                    subject: `Happy Holidays to the ${company} team & great projects ahead in ${city}!`,
                    body: `Hi there,\n\nWith Christmas just days away, our entire team wanted to wish everyone at ${company} a wonderful holiday season and a New Year filled with profitable ${t.trades} across ${city}!\n\nYour field expertise and dedication deserve to stand out. Whenever you have 30 quiet seconds over the holidays, watch our short video below to see how ${brand} connects you directly with local clients at 0% commission.\n\nWishing you a restful and joyful holiday break,\nThe ${brand} Advisory Team`,
                };
            },
            de: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • FROHE WEIHNACHTEN & STARKE AUFTRÄGE 2027`,
                heroLine1: "FROHE FESTTAGE FÜR IHR GESAMTES TEAM",
                heroLine2: "& VIELE ERFOLGREICHE PROJEKTE 2027",
                subject: `Frohe Weihnachten an das Team von ${company} & viele gute Projekte in ${city}!`,
                body: `Sehr geehrte Damen und Herren,\n\nkurz vor Heiligabend wünschen wir Ihnen und dem gesamten Team von ${company} frohe, erholsame Weihnachtsfeiertage sowie ein neues Jahr voller erstklassiger Projekte im Bereich Kanal-Klimaanlagen, VRF/VRV und Wärmepumpen in ${city}!\n\nGenießen Sie die wohlverdiente Pause. Wenn Sie zwischendurch 30 ruhige Sekunden Zeit haben, werfen Sie gerne einen Blick auf unser Kurzvideo unten — 0 % Provision, 100 % Direktkontakt.\n\nHerzliche Weihnachtsgrüße\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • FELIZ NAVIDAD Y MUCHAS OBRAS EN 2027`,
                heroLine1: "FELICES FIESTAS A TODO SU EQUIPO",
                heroLine2: "Y UN AÑO LLENO DE GRANDES INSTALACIONES",
                subject: `¡Felices fiestas al equipo de ${company} y muchas obras en ${city}!`,
                body: `Hola,\n\nA pocos días de Nochebuena, todo nuestro equipo quiere desear a ${company} unas muy felices fiestas y un próximo año repleto de excelentes obras de climatización por conductos, sistemas VRV/VRF, splits y aerotermia en ${city}.\n\nDisfruten de un merecido descanso. Si tienen 30 segundos tranquilos en el móvil, abajo pueden ver nuestro vídeo corto sobre cómo captar obras directas con 0 % de comisión.\n\n¡Muy feliz Navidad!\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • BUON NATALE E RICCHI CANTIERI 2027`,
                heroLine1: "BUONE FESTE A TUTTO IL VOSTRO TEAM",
                heroLine2: "E TANTI NUOVI CANTIERI HVAC NEL 2027",
                subject: `Buon Natale al team di ${company} e tanti ottimi cantieri a ${city}!`,
                body: `Buongiorno,\n\na pochi giorni dal Natale, desideriamo augurare a Lei e a tutta la squadra di ${company} serene festività e un nuovo anno ricco di ottimi cantieri in climatizzazione canalizzata, VRV/VRF e pompe di calore a ${city}!\n\nSe durante queste giornate più tranquille avete 30 secondi sullo smartphone, guardate il nostro video breve qui sotto: 0% commissioni e contatti 100% diretti.\n\nAuguri di Buon Natale,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • HYVÄÄ JOULUA & MENESTYSTÄ VUODELLE 2027`,
                heroLine1: "RAUHALLISTA JOULUA TIIMILLENNE",
                heroLine2: "& PALJON HYVIÄ LVI-URAKOITA VUONNA 2027",
                subject: `Hyvää joulua ${company} -tiimille & hyviä urakoita alueelle ${city}!`,
                body: `Hei,\n\nJoulun kynnyksellä haluamme toivottaa koko ${company} -tiimille oikein hyvää ja rauhallista joulua sekä uutta vuotta täynnä kannattavia kanavoidun ilmastoinnin, VRF-, ILP- ja VILP-urakoita alueella ${city}!\n\nJos pyhien lomassa on 30 sekuntia aikaa, katso alta lyhyt videomme suorista asiakasyhteydenotoista 0 % komissiolla.\n\nHyvää joulunaikaa,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 4,
        periodKey: "dec_w3",
        isoDate: "2026-12-23",
        dateLabelFr: "Mercredi 23 Décembre 2026",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #4/22 • Avant-dernière sem. Décembre (2/2)",
        frenchSummaryAngle: "Veille de réveillon : valoriser l'unicité de l'entreprise CVC + Présentation 1 min au calme.",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • CLIN D'ŒIL CONFRATERNEL AVANT LE RÉVEILLON`,
                heroLine1: "CHAQUE ARTISAN CVC EST UNIQUE",
                heroLine2: "FAITES RAYONNER VOTRE PROPRE NOM",
                subject: `Avant le réveillon : ce qui rend ${company} unique sur ${city}`,
                body: `Bonjour,\n\nUn dernier message amical avant le réveillon de Noël : sur le terrain, chaque entreprise de génie climatique a sa propre signature, sa qualité de pose en gainable ou VRV et sa réputation durement construite.\n\nPourtant, sur les annuaires classiques, tout le monde est mis dans le même panier. Sur ${brand}, nous mettons en lumière l'identité unique de ${company} sur ${city} — sur Google, les réseaux et les IA — sans prendre 1 € de commission.\n\nÀ regarder tranquillement en 1 minute pendant la trêve des fêtes !\n\nJoyeux Noël à vous et vos proches,\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • YOUR BRAND, YOUR REPUTATION`,
                heroLine1: "YOUR HVAC CRAFTSMANSHIP IS UNIQUE",
                heroLine2: "PUT YOUR OWN COMPANY NAME FIRST",
                subject: `Before Christmas Eve: putting ${company}'s name first in ${city}`,
                body: `Hi there,\n\nOne quick note before Christmas Eve: every great HVAC contractor builds their reputation installation after installation — yet traditional lead sites hide your brand behind generic quote forms.\n\nOn ${brand}, ${company}'s own name, credentials, and direct phone number take centre stage in ${city} across Google and AI search, with 0% commission.\n\nBookmark or watch our 1-minute walkthrough below whenever you have a quiet moment over the holidays!\n\nMerry Christmas & Happy Holidays,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • IHR MEISTER- & FACHBETRIEB IM MITTELPUNKT`,
                heroLine1: "IHRE QUALITÄT IST EINZIGARTIG",
                heroLine2: "ZEIGEN SIE FLAGGE MIT IHREM EIGENEN NAMEN",
                subject: `Vor Heiligabend: Warum ${company} in ${city} als Marke sichtbar sein sollte`,
                body: `Sehr geehrte Damen und Herren,\n\nein kurzer Gruß vor den Feiertagen: Gute Kälte- und Klimatechnik lebt von sauberer Arbeit vor Ort — doch klassische Portale verstecken Ihren Betriebsnamen hinter anonymen Formularen.\n\nAuf ${brand} steht ${company} mit eigenem Namen, offenen Kontaktdaten und 0 % Provision in ${city} im Mittelpunkt.\n\nSchauen Sie sich gerne in einer ruhigen Minute über die Feiertage unsere 1-Minuten-Präsentation an.\n\nFrohes Fest!\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • SU PROPIA MARCA EN PRIMER PLANO`,
                heroLine1: "CADA INSTALADOR TIENE SU SELLO ÚNICO",
                heroLine2: "HAGA BRILLAR EL NOMBRE DE SU EMPRESA",
                subject: `Antes de Nochebuena: lo que hace única a ${company} en ${city}`,
                body: `Hola,\n\nUn último saludo antes de Nochebuena: cada instalación bien ejecutada de conductos, VRV o aerotermia lleva la firma y seriedad de ${company}, pero los portales de leads ocultan su nombre.\n\nEn ${brand} destacamos directamente su marca, su teléfono y sus especialidades en ${city} con 0 % de comisión.\n\nLe dejamos abajo el vídeo de 1 minuto para verlo con calma estos días. ¡Felices fiestas!\n\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • IL VOSTRO NOME IN PRIMO PIANO`,
                heroLine1: "OGNI INSTALLATORE HA UN VALORE UNICO",
                heroLine2: "VALORIZZATE IL NOME DELLA VOSTRA IMPRESA",
                subject: `Prima della Vigilia: valorizzare il nome di ${company} a ${city}`,
                body: `Buongiorno,\n\nun ultimo saluto prima della Vigilia: la qualità di posa negli impianti canalizzati, VRV e pompe di calore è ciò che rende unica ${company}, ma i portali tradizionali nascondono il Vostro nome.\n\nSu ${brand} mettiamo in primo piano il Vostro marchio e i Vostri contatti diretti a ${city} con 0% commissioni.\n\nGuardate con calma il video di 1 minuto durante le feste. Buon Natale!\n\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `${brand.toUpperCase()} • OMA YRITYKSENNE ETUSIJALLA`,
                heroLine1: "LAATUTYÖNNE ON AINUTLAATUISTA",
                heroLine2: "NOSTA OMA YRITYSNIMESI YKKÖSEKSI",
                subject: `Ennen jouluaattoa: nosta ${company} esiin omalla nimellä alueella ${city}`,
                body: `Hei,\n\nVielä lyhyt tervehdys ennen jouluaattoa: laadukas LVI- ja kylmäalan asennustyö ansaitsee näkyä yrityksen ${company} omalla nimellä — ei piilotettuna kilpailutussivustojen taakse.\n\nKatso pyhien rauhallisena hetkenä 1 minuutin esittelymme alta (0 % komissio, suorat yhteydenotot alueella ${city}).\n\nRauhallista joulua!\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 3 : DERNIÈRE SEMAINE DE DÉCEMBRE — ENTRE NOËL & AN (29/12 & 30/12)
    // =========================================================================
    {
        stepNum: 5,
        periodKey: "dec_w4",
        isoDate: "2026-12-29",
        dateLabelFr: "Mardi 29 Décembre 2026",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #5/22 • Dernière sem. Décembre (1/2)",
        frenchSummaryAngle: "Entre Noël et le Jour de l'An : le vrai changement part de vous — nouvelle année, nouvelle stratégie (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `TRÊVE DE FIN D'ANNÉE • LE CHANGEMENT VIENT DE VOUS`,
                heroLine1: "ENTRE NOËL ET LE JOUR DE L'AN",
                heroLine2: "DÉCIDEZ VOTRE NOUVELLE STRATÉGIE 2027",
                subject: `Entre Noël et l'An : 30s pour impulser une vraie nouveauté chez ${company}`,
                body: `Bonjour,\n\nJ'espère que vous avez passé un très beau Noël !\n\nCes quelques jours calmes de la dernière semaine de décembre sont parfaits pour faire un constat simple : en 2027, le changement ne viendra pas d'un vendeur de leads extérieur, il viendra de vous et de la stratégie que vous choisissez pour ${company}.\n\nÊtre présent partout où vos clients regardent leur téléphone (Google, Facebook, Instagram, LinkedIn et agents IA) sans payer de commission, c'est exactement ce que nous construisons avec vous sur ${city}.\n\nDécouvrez le principe en 30 secondes ci-dessous !\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `BETWEEN CHRISTMAS & NEW YEAR • REAL CHANGE STARTS WITH YOU`,
                heroLine1: "QUIET WEEK, BIG DECISIONS",
                heroLine2: "NEW YEAR, NEW DIRECT HVAC STRATEGY",
                subject: `Between Christmas & New Year: 30s to upgrade ${company}'s 2027 strategy`,
                body: `Hi there,\n\nHope you had a wonderful Christmas!\n\nThis quiet final week of December is the best time to reflect on one truth: real growth in 2027 won't come from lead middlemen — it comes from you choosing a smarter direct visibility strategy for ${company}.\n\nBeing visible everywhere customers check their phones (Google, Facebook, Instagram, LinkedIn, and AI search) at 0% commission puts you in full control in ${city}.\n\nTake 30 seconds to watch the short video below!\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `ZWISCHEN DEN JAHREN • VERÄNDERUNG BEGINNT BEI IHNEN`,
                heroLine1: "RUHIGE TAGE ZUM JAHRESENDE",
                heroLine2: "NEUES JAHR, NEUE KLIMA-STRATEGIE",
                subject: `Zwischen den Jahren: 30 Sek. für die Strategie 2027 von ${company}`,
                body: `Sehr geehrte Damen und Herren,\n\nwir hoffen, Sie hatten schöne Weihnachtstage!\n\nDie letzte Dezemberwoche zeigt jedes Jahr: Echter Fortschritt für 2027 entsteht durch Ihre eigene Entscheidung für eine neue digitale Sichtbarkeitsstrategie — unabhängig von teuren Lead-Portalen.\n\nMit ${brand} wird ${company} auf dem Smartphone bei Google, Social Media und KI-Assistenten in ${city} direkt gefunden, bei 0 % Provision.\n\nSehen Sie sich unten das 30-Sekunden-Video an!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `ÚLTIMA SEMANA DE DICIEMBRE • EL CAMBIO EMPIEZA POR USTED`,
                heroLine1: "DÍAS TRANQUILOS DE FIN DE AÑO",
                heroLine2: "NUEVO AÑO, NUEVA ESTRATEGIA HVAC",
                subject: `Entre Navidad y Año Nuevo: 30s para la estrategia 2027 de ${company}`,
                body: `Hola,\n\n¡Esperamos que hayan pasado una excelente Navidad!\n\nEsta última semana tranquila de diciembre es perfecta para tomar impulso: el cambio en 2027 no vendrá de terceros, empieza por usted y por dar a ${company} visibilidad directa donde hoy buscan todos desde el móvil (Google, redes sociales y agentes IA).\n\n0 % de comisión y contactos exclusivos en ${city}. Vea el resumen en 30 segundos abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `ULTIMA SETTIMANA DI DICEMBRE • IL CAMBIAMENTO PARTE DA VOI`,
                heroLine1: "GIORNI TRANQUILLI DI FINE ANNO",
                heroLine2: "NUOVO ANNO, NUOVA STRATEGIA HVAC",
                subject: `Tra Natale e Capodanno: 30s per la nuova strategia 2027 di ${company}`,
                body: `Buongiorno,\n\nsperiamo abbiate trascorso un sereno Natale!\n\nQuesta ultima settimana di dicembre è ideale per decidere il cambio di passo del 2027: il vero cambiamento parte da Voi, rendendo ${company} visibile ovunque i clienti cerchino dallo smartphone (Google, social e agenti IA) a ${city}, con 0% commissioni.\n\nScoprite tutto nel video breve da 30 secondi qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `VUODEN VIIMEINEN VIIKKO • MUUTOS LÄHTEE TEISTÄ`,
                heroLine1: "VÄLIPÄIVIEN RAUHALLINEN HETKI",
                heroLine2: "UUSI VUOSI, UUSI SUORA STRATEGIA",
                subject: `Joulun ja uudenvuoden välipäivät: 30 sek yrityksen ${company} vuoteen 2027`,
                body: `Hei,\n\nToivottavasti joulunne sujui mukavasti!\n\nJoulukuun viimeinen rauhallinen viikko on paras hetki päättää ensi vuoden suunnasta: muutos lähtee omasta strategiasta. Kun ${company} näkyy suoraan puhelimessa Googlessa, somessa ja tekoälyhauissa alueella ${city} ilman komissiota, tilauskirja pysyy omissa käsissänne.\n\nKatso 30 sekunnin video alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 6,
        periodKey: "dec_w4",
        isoDate: "2026-12-30",
        dateLabelFr: "Mercredi 30 Décembre 2026",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #6/22 • Dernière sem. Décembre (2/2)",
        frenchSummaryAngle: "Veille de la Saint-Sylvestre : vœux de réveillon & démarrer 2027 en position de n°1 local (Présentation 1 min).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `CAP SUR 2027 • MEILLEURS VŒUX DE RÉUSSITE & DE CHANTIERS`,
                heroLine1: "TERMINEZ L'ANNÉE EN BEAUTÉ",
                heroLine2: "DÉMARREZ 2027 EN RÉFÉRENCE SUR VOTRE VILLE",
                subject: `Avant le passage en 2027 : plein de beaux chantiers pour ${company} sur ${city}`,
                body: `Bonjour,\n\nÀ la veille du réveillon du Nouvel An, toute l'équipe de ${brand} vous adresse ses vœux les plus chaleureux pour 2027, avec un carnet de commandes rempli de beaux projets en gainable, VRV/DRV, splits et PAC !\n\nPrenez 1 petite minute aujourd'hui pour visionner notre présentation complète : vous verrez comment notre équipe Conseil peut préparer dès janvier le référencement Google et IA de ${company} sur ${city}, toujours à 0 % de commission.\n\nTrès bon réveillon à vous et à toute votre équipe,\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `NEW YEAR'S EVE COUNTDOWN • START 2027 AT #1 IN YOUR AREA`,
                heroLine1: "FINISH THE YEAR STRONG",
                heroLine2: "ENTER 2027 AS THE GO-TO HVAC EXPERT",
                subject: `Ahead of New Year's Eve: wishing ${company} a powerhouse 2027 in ${city}`,
                body: `Hi there,\n\nJust before New Year's Eve, everyone at ${brand} wishes you and the team at ${company} a fantastic celebration and a 2027 packed with high-value ducted AC, VRF, and heat pump projects!\n\nTake 1 minute before the year wraps up to watch our full overview below and lock in ${city} online with 0% commission.\n\nHappy New Year's Eve!\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `JAHRESAUSKLANG • MIT VOLLER SICHTBARKEIT INS JAHR 2027`,
                heroLine1: "GUTEN RUTSCH INS JAHR 2027",
                heroLine2: "STARTEN SIE ALS GEPRÜFTE NR. 1 VOR ORT",
                subject: `Zum Jahreswechsel: Volle Auftragsbücher 2027 für ${company} in ${city}`,
                body: `Sehr geehrte Damen und Herren,\n\nkurz vor Silvester wünschen wir Ihnen und Ihrem gesamten Team von ${company} einen guten Rutsch und ein starkes, erfolgreiches Jahr 2027!\n\nNehmen Sie sich zum Jahresabschluss 1 Minute Zeit für unsere Gesamtpräsentation unten und sichern Sie sich Ihren Platz als Referenzbetrieb für Klimatechnik und Wärmepumpen in ${city} — ohne Provision.\n\nAlles Gute für 2027!\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `DESPEDIDA DE AÑO • ENTRAR EN 2027 COMO REFERENTE LOCAL`,
                heroLine1: "FELIZ NOCHEVIEJA Y PRÓSPERO 2027",
                heroLine2: "EMPIECE EL AÑO LIDERANDO SU CIUDAD",
                subject: `Antes de Nochevieja: nuestros mejores deseos de obras 2027 para ${company}`,
                body: `Hola,\n\nEn vísperas de Nochevieja, todo el equipo de ${brand} les desea una gran entrada en 2027 llena de salud y proyectos rentables de conductos, VRV y aerotermia en ${city}.\n\nDedique 1 minuto a ver nuestra presentación completa abajo y deje reservada su plaza online con 0 % de comisión.\n\n¡Feliz Año Nuevo!\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `VERSO IL 2027 • INIZIARE L'ANNO DA LEADER LOCALE`,
                heroLine1: "BUON FINE ANNO E GRANDE 2027",
                heroLine2: "PARTITE IN TESTA SU GOOGLE E AGENTI IA",
                subject: `Prima di Capodanno: auguri di un grande 2027 per ${company} a ${city}`,
                body: `Buongiorno,\n\nalla vigilia di San Silvestro, tutto il team di ${brand} augura a ${company} uno splendido 2027 ricco di ottimi cantieri HVAC a ${city}!\n\nPrendetevi 1 minuto per guardare la presentazione completa qui sotto e posizionare subito la Vostra impresa online a 0% commissioni.\n\nBuon Anno Nuovo!\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `KOHTI VUOTTA 2027 • ALOITA VUOSI ALUEESI KÄRJESSÄ`,
                heroLine1: "HYVÄÄ UUTTA VUOTTA 2027",
                heroLine2: "VARMISTA SUORAT URAKAT ILMAN KOMISSIOTA",
                subject: `Ennen uudenvuodenaattoa: menestyksekästä vuotta 2027 yritykselle ${company}`,
                body: `Hei,\n\nUudenvuodenaaton kynnyksellä toivotamme koko ${company} -tiimille menestyksekästä ja urakkarikasta vuotta 2027 alueella ${city}!\n\nKatso 1 minuutin kokonaisesittely alta ja aloita uusi vuosi alueesi ykkösreferenssinä 0 % komissiolla.\n\nHyvää uutta vuotta!\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 4 : RENTRÉE DE JANVIER (Mardi 05/01 & Jeudi 07/01/2027)
    // =========================================================================
    {
        stepNum: 7,
        periodKey: "jan",
        isoDate: "2027-01-05",
        dateLabelFr: "Mardi 05 Janvier 2027",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #7/22 • Rentrée Janvier (1/2)",
        frenchSummaryAngle: "Vœux officiels de rentrée 2027 : Nouvelle année, nouvelle stratégie sans commission (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `BONNE ANNÉE 2027 • NOUVELLE STRATÉGIE D'ACQUISITION CVC`,
                heroLine1: "MEILLEURS VŒUX POUR 2027",
                heroLine2: "NOUVELLE ANNÉE, NOUVELLE STRATÉGIE",
                subject: `Bonne année 2027 à l'équipe ${company} ! Nouvelle stratégie sur ${city}`,
                body: `Bonjour et excellente année 2027, remplie de santé, de réussite et de beaux chantiers en gainable, VRV/DRV et PAC !\n\nLa rentrée de janvier est le moment où tout se décide : plutôt que de subir les périodes creuses ou de payer des commissions sur vos devis, faites de ${company} l'entreprise vérifiée n°1 sur ${city}.\n\nRegardez en 30 secondes comment notre équipe Conseil met en place votre visibilité directe dès ce mois de janvier.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `HAPPY NEW YEAR 2027 • DIRECT HVAC GROWTH STRATEGY`,
                heroLine1: "HAPPY NEW YEAR 2027",
                heroLine2: "NEW YEAR, NEW 0% COMMISSION STRATEGY",
                subject: `Happy New Year 2027, ${company}! A smarter HVAC strategy in ${city}`,
                body: `Happy New Year 2027 to everyone at ${company}!\n\nJanuary is where the most successful HVAC contractors set the tone for the whole year: zero shared leads, 0% commission, and direct visibility where homeowners and businesses search in ${city}.\n\nWatch our 30-second video below to launch your 2027 profile online today.\n\nWarm regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `FROHES NEUES JAHR 2027 • DIREKTSTRATEGIE FÜR FACHBETRIEBE`,
                heroLine1: "FROHES NEUES JAHR 2027",
                heroLine2: "NEUES JAHR, NEUE STRATEGIE OHNE PROVISION",
                subject: `Frohes neues Jahr 2027 an ${company}! Starke Aufträge in ${city}`,
                body: `Sehr geehrte Damen und Herren,\n\nein frohes, gesundes und erfolgreiches neues Jahr 2027 für Sie und das gesamte Team von ${company}!\n\nStarten Sie in den Januar mit einer klaren Strategie: direkte Projektanfragen für Kanal-Klimaanlagen, VRF und Wärmepumpen in ${city} — ohne Lead-Weiterverkauf und mit 0 % Provision.\n\n30-Sekunden-Video unten ansehen und direkt starten!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `FELIZ AÑO 2027 • NUEVA ESTRATEGIA SIN COMISIONES`,
                heroLine1: "FELIZ Y PRÓSPERO 2027",
                heroLine2: "NUEVO AÑO, NUEVA ESTRATEGIA DIRECTA",
                subject: `¡Feliz 2027 al equipo de ${company}! Nueva estrategia de obras en ${city}`,
                body: `¡Feliz Año 2027 a todo el equipo de ${company}!\n\nEnero es el mes ideal para activar una estrategia distinta: captar presupuestos directos de conductos, VRV y aerotermia en ${city} sin pagar comisiones ni competir con otros 5 instaladores por el mismo aviso.\n\nVea el vídeo de 30 segundos abajo para empezar hoy mismo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `BUON 2027 • NUOVA STRATEGIA DIRETTA A 0% COMMISSIONI`,
                heroLine1: "BUON ANNO 2027 AL VOSTRO TEAM",
                heroLine2: "NUOVO ANNO, NUOVA STRATEGIA CANTIERI",
                subject: `Buon 2027 a ${company}! Nuova strategia cantieri HVAC a ${city}`,
                body: `Buongiorno e buon 2027 a tutto il team di ${company}!\n\nGennaio è il mese giusto per partire con una strategia nuova: richieste dirette per impianti canalizzati, VRV e pompe di calore a ${city}, con recapiti in chiaro e 0% commissioni.\n\nGuardate il video di 30 secondi qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `HYVÄÄ VUOTTA 2027 • UUSI LVI-STRATEGIA ILMAN KOMISSIOTA`,
                heroLine1: "MENESTYKSEKÄSTÄ VUOTTA 2027",
                heroLine2: "UUSI VUOSI, UUSI SUORA KASVUSTRATEGIA",
                subject: `Hyvää vuotta 2027, ${company}! Suorat LVI- ja ILP-urakat alueella ${city}`,
                body: `Hyvää ja menestyksekästä uutta vuotta 2027 koko ${company} -tiimille!\n\nTammikuu on paras hetki käynnistää uusi strategia: suorat asiakasyhteydenotot alueella ${city} ilman välityspalkkioita tai jaettuja liidejä.\n\nKatso 30 sekunnin video alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 8,
        periodKey: "jan",
        isoDate: "2027-01-07",
        dateLabelFr: "Jeudi 07 Janvier 2027",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #8/22 • Rentrée Janvier (2/2)",
        frenchSummaryAngle: "Coordonnées en clair & zéro cryptage : le client vous appelle en direct (Présentation 1 min).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `TRANSPARENCE TOTALE • COORDONNÉES AFFICHÉES EN CLAIR`,
                heroLine1: "ZÉRO CRYPTAGE DE VOTRE NUMÉRO",
                heroLine2: "VOS CLIENTS VOUS APPELLENT EN DIRECT",
                subject: `Votre téléphone et votre site en clair sur ${city} — zéro intermédiaire`,
                body: `Bonjour,\n\nCe que les installateurs CVC détestent le plus sur Internet, ce sont les plateformes qui cachent leur numéro de téléphone derrière des numéros surtaxés ou des formulaires revendus.\n\nSur ${brand}, le téléphone, le site web et les réalisations de ${company} sont affichés en clair sur ${city}. Le client vous choisit pour votre sérieux en gainable, VRV ou split, et vous appelle directement.\n\nVoyez concrètement comment cela fonctionne dans notre vidéo d'1 minute ci-dessous.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `100% TRANSPARENCY • UNMASKED PHONE, EMAIL & WEBSITE`,
                heroLine1: "NO HIDDEN TRACKING NUMBERS",
                heroLine2: "CUSTOMERS CALL YOUR TEAM DIRECTLY",
                subject: `Your phone & website displayed openly in ${city} — zero middlemen`,
                body: `Hi there,\n\nNothing frustrates reputable HVAC contractors more than directories that hide their phone number behind call-routing middlemen.\n\nOn ${brand}, ${company}'s real phone number, website, and direct enquiry form are displayed openly for customers in ${city} — with 0% commission.\n\nWatch our 1-minute walkthrough below to see a live contractor profile in action.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `VOLLE TRANSPARENZ • TELEFON & WEBSITE OFFEN SICHTBAR`,
                heroLine1: "KEINE VERSTECKTEN RUFNUMMERN",
                heroLine2: "KUNDEN RUFEN SIE DIREKT AN",
                subject: `Ihre Telefonnummer & Website offen sichtbar in ${city} — ohne Zwischenhändler`,
                body: `Sehr geehrte Damen und Herren,\n\nviele Portale verschleiern Ihre Kontaktdaten, um pro Anfrage abzukassieren. Auf ${brand} stehen Telefonnummer, Website und Fachprofil von ${company} offen für Bauherren und Firmen in ${city} bereit — mit 0 % Provision.\n\nSehen Sie sich den Ablauf in 1 Minute im Video unten an.\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `TRANSPARENCIA TOTAL • TELÉFONO Y WEB SIN OCULTAR`,
                heroLine1: "SIN NÚMEROS OCULTOS NI FILTROS",
                heroLine2: "EL CLIENTE LLAMA DIRECTAMENTE A SU EMPRESA",
                subject: `Su teléfono y web visibles en claro en ${city} — sin intermediarios`,
                body: `Hola,\n\nEn ${brand} no ocultamos sus datos detrás de centralitas: el teléfono, correo y web de ${company} se muestran en claro para que particulares y empresas de ${city} contacten directamente con usted a 0 % de comisión.\n\nVea cómo funciona en 1 minuto en el vídeo de abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `MASSIMA TRASPARENZA • TELEFONO E SITO VISIBILI IN CHIARO`,
                heroLine1: "NESSUN RECAPITO OSCURATO",
                heroLine2: "IL CLIENTE VI CHIAMA DIRETTAMENTE",
                subject: `Telefono e sito di ${company} visibili in chiaro a ${city}`,
                body: `Buongiorno,\n\nsu ${brand} non nascondiamo mai i Vostri contatti: telefono, sito web e modulo diretto di ${company} sono visibili in chiaro per i clienti di ${city}, sempre con 0% di commissioni.\n\nScoprite il funzionamento in 1 minuto nel video qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `TÄYSI AVOIMUUS • PUHELINNUMERO JA SIVUSTO SUORAAN ESIIN`,
                heroLine1: "EI PIILOTETTUJA YHTEYSTIETOJA",
                heroLine2: "ASIAKAS SOITTAA SUORAAN YRITYKSELLENNE",
                subject: `Yrityksen ${company} puhelin ja verkkosivut suoraan esiin alueella ${city}`,
                body: `Hei,\n\n${brand}-palvelussa emme koskaan piilota yhteystietojanne: ${company} saa suorat puhelut ja tarjouspyynnöt alueelta ${city} täysin 0 % komissiolla.\n\nKatso 1 minuutin esittely alta.\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 5 : MI-JANVIER — SMARTPHONE, RÉSEAUX & AGENTS IA (12/01 & 14/01)
    // =========================================================================
    {
        stepNum: 9,
        periodKey: "jan",
        isoDate: "2027-01-12",
        dateLabelFr: "Mardi 12 Janvier 2027",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #9/22 • Mi-Janvier Mobile & Réseaux (1/2)",
        frenchSummaryAngle: "Omniprésence Smartphone : Google, Facebook, Instagram & LinkedIn pendant vos mois calmes (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `ÈRE DU TOUT-MOBILE • GOOGLE, FACEBOOK, INSTAGRAM & LINKEDIN`,
                heroLine1: "TOUS VOS CLIENTS SONT SUR LEUR TÉLÉPHONE",
                heroLine2: "SOYEZ PRÉSENT LÀ OÙ ILS CHERCHENT",
                subject: `Google, Facebook, Insta, LinkedIn : voit-on assez ${company} sur ${city} ?`,
                body: `Bonjour,\n\nAujourd'hui, qu'un particulier veuille climatiser sa maison en gainable ou qu'un pro cherche un installateur VRV, son premier réflexe est sur son téléphone : Google, Facebook, Instagram, LinkedIn.\n\nQuand on est concentré sur ses chantiers et ses mises en service, on n'a pas le temps de publier partout. Notre équipe Conseil vous accompagne pour donner à ${company} une présence pro et constante sur ${city}, à 0 % de commission.\n\nDécouvrez comment en 30 secondes ci-dessous !\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `MOBILE-FIRST ERA • GOOGLE, FACEBOOK, INSTAGRAM & LINKEDIN`,
                heroLine1: "EVERY CUSTOMER IS ON THEIR PHONE",
                heroLine2: "BE VISIBLE EVERYWHERE THEY SEARCH",
                subject: `Google, Facebook, Instagram & LinkedIn: is ${company} everywhere in ${city}?`,
                body: `Hi there,\n\nWhether it's a residential ducted system or a commercial VRF upgrade, every decision-maker starts on their smartphone — checking Google, Facebook, Instagram, and LinkedIn.\n\nWhen you're running crews and installations, managing digital visibility takes a back seat. ${brand} handles that omnichannel authority for ${company} in ${city} at 0% commission.\n\nWatch our 30-second video below!\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `MOBILES ZEITALTER • GOOGLE, FACEBOOK, INSTAGRAM & LINKEDIN`,
                heroLine1: "ALLE KUNDEN SUCHEN AUF DEM SMARTPHONE",
                heroLine2: "PRÄSENT SEIN, OHNE ZEIT ZU VERLIEREN",
                subject: `Google, Instagram & LinkedIn: Wie sichtbar ist ${company} in ${city}?`,
                body: `Sehr geehrte Damen und Herren,\n\nob Privatkunde für eine Klimaanlage oder Architekt für ein VRF-Projekt: Jede Suche beginnt heute auf dem Smartphone — bei Google, Facebook, Instagram und LinkedIn.\n\nWährend Sie auf der Baustelle stehen, sorgt ${brand} für die professionelle digitale Präsenz von ${company} in ${city} bei 0 % Provision.\n\n30-Sekunden-Video unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `TODO EN EL MÓVIL • GOOGLE, FACEBOOK, INSTAGRAM Y LINKEDIN`,
                heroLine1: "SUS CLIENTES ESTÁN EN SU TELÉFONO",
                heroLine2: "ESTÉ PRESENTE DONDE ELLOS BUSCAN",
                subject: `Google, Facebook, Insta y LinkedIn: ¿se ve suficiente a ${company} en ${city}?`,
                body: `Hola,\n\nTanto particulares como arquitectos y empresas buscan hoy instalador de conductos y aerotermia desde el móvil: en Google, Facebook, Instagram y LinkedIn.\n\nCuando uno está al pie de la obra no queda tiempo para estar en todas partes. En ${brand} impulsamos la presencia digital de ${company} en ${city} con 0 % de comisión.\n\nVea el vídeo de 30 segundos abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `TUTTO SU SMARTPHONE • GOOGLE, FACEBOOK, INSTAGRAM E LINKEDIN`,
                heroLine1: "TUTTI I CLIENTI CERCANO DAL TELEFONO",
                heroLine2: "ESSERE PRESENTI SENZA PERDERE TEMPO",
                subject: `Google, Facebook, Insta e LinkedIn: quanto è visibile ${company} a ${city}?`,
                body: `Buongiorno,\n\noggi privati e progettisti cercano l'installatore per impianti canalizzati, VRV e pompe di calore direttamente dallo smartphone su Google, Facebook, Instagram e LinkedIn.\n\nMentre seguite i cantieri, ${brand} cura la visibilità digitale di ${company} a ${city} con 0% commissioni.\n\nGuardate il video di 30 secondi qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `MOBIILIAIKA • GOOGLE, FACEBOOK, INSTAGRAM & LINKEDIN`,
                heroLine1: "KAIKKI ASIAKKAAT ETSIVÄT PUHELIMELLA",
                heroLine2: "NÄY SIELLÄ MISSÄ PÄÄTÖKSET TEHDÄÄN",
                subject: `Google, some ja LinkedIn: kuinka hyvin ${company} näkyy alueella ${city}?`,
                body: `Hei,\n\nSekä kuluttajat että yritysasiakkaat etsivät ilmastointi- ja lämpöpumppuurakoitsijan puhelimella Googlessa, Facebookissa, Instagramissa ja LinkedInissä.\n\nKun keskitytte työmaihin, ${brand} hoitaa yrityksenne ${company} näkyvyyden alueella ${city} 0 % komissiolla.\n\nKatso 30 sekunnin video alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 10,
        periodKey: "jan",
        isoDate: "2027-01-14",
        dateLabelFr: "Jeudi 14 Janvier 2027",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #10/22 • Mi-Janvier Agents IA (2/2)",
        frenchSummaryAngle: "Révolution Agents IA (ChatGPT, Perplexity, Google AI) : être recommandé en n°1 sur sa ville (Présentation 1 min).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `RÉVOLUTION AGENTS IA • CHATGPT, PERPLEXITY & GOOGLE AI`,
                heroLine1: "LES CLIENTS INTERROGENT DÉSORMAIS L'IA",
                heroLine2: "EST-CE VOTRE ENTREPRISE QUI EST CITÉE ?",
                subject: `Quand un client demande à ChatGPT un pro clim à ${city}, qui sort ?`,
                body: `Bonjour,\n\nC'est le plus grand bouleversement depuis l'arrivée de Google : des milliers de particuliers et d'architectes demandent désormais directement aux agents IA ("Quelle entreprise sérieuse pour une clim gainable ou un VRV à ${city} ?").\n\nLes IA ne citent que les entreprises disposant de contenus techniques structurés et vérifiés. Sur ${brand}, nous générons cet écosystème complet pour que ${company} soit citée en référence sur ${city}.\n\nDécouvrez comment en 1 minute dans la vidéo ci-dessous !\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `AI SEARCH REVOLUTION • CHATGPT, PERPLEXITY & GOOGLE AI`,
                heroLine1: "CUSTOMERS NOW ASK AI ASSISTANTS",
                heroLine2: "DOES AI RECOMMEND YOUR HVAC COMPANY?",
                subject: `When a client asks ChatGPT for the best HVAC contractor in ${city}, who shows up?`,
                body: `Hi there,\n\nSearch has changed faster in the last 12 months than in the past decade: homeowners and builders now ask ChatGPT, Perplexity, and Google AI Overviews directly who to hire for ducted AC and VRF work in ${city}.\n\nAI engines only cite verified companies backed by rich structured technical content — which is exactly what ${brand} builds for ${company} at 0% commission.\n\nWatch our 1-minute presentation below to get ahead of your local market.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `KI-SUCHE • CHATGPT, PERPLEXITY & GOOGLE KI-ÜBERSICHTEN`,
                heroLine1: "KUNDEN FRAGEN HEUTE KI-ASSISTENTEN",
                heroLine2: "WIRD IHR FACHBETRIEB EMPFOHLEN?",
                subject: `Wen empfiehlt die KI für Klimatechnik & Wärmepumpen in ${city}?`,
                body: `Sehr geehrte Damen und Herren,\n\immer mehr Privatkunden und Planer fragen heute direkt ChatGPT, Perplexity oder Google KI: „Welcher Klimafachbetrieb in ${city} ist empfehlenswert?“\n\nKI-Systeme empfehlen gezielt geprüfte Betriebe mit strukturierten Fachartikeln. Genau diese Sichtbarkeit baut ${brand} für ${company} auf — ohne Provision.\n\nAlle Details in unserer 1-Minuten-Präsentation unten.\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `BÚSQUEDA CON IA • CHATGPT, PERPLEXITY Y GOOGLE AI`,
                heroLine1: "LOS CLIENTES YA PREGUNTAN A LA IA",
                heroLine2: "¿RECOMIENDA LA IA A SU EMPRESA?",
                subject: `Cuando preguntan a ChatGPT qué instalador elegir en ${city}, ¿sale ${company}?`,
                body: `Hola,\n\nCada vez más propietarios y arquitectos preguntan directamente a ChatGPT, Perplexity y Google AI qué empresa elegir para instalar conductos o aerotermia en ${city}.\n\nLos agentes IA solo citan empresas verificadas con contenido técnico estructurado: exactamente lo que ${brand} crea para ${company} con 0 % de comisión.\n\nDescúbralo en 1 minuto en el vídeo de abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `RIVOLUZIONE AGENTI IA • CHATGPT, PERPLEXITY E GOOGLE AI`,
                heroLine1: "I CLIENTI CHIEDONO CONSIGLIO ALL'IA",
                heroLine2: "LA VOSTRA IMPRESA VIENE CONSIGLIATA?",
                subject: `Quando un cliente chiede all'IA un installatore HVAC a ${city}, chi esce?`,
                body: `Buongiorno,\n\nsempre più privati e studi di architettura chiedono direttamente a ChatGPT, Perplexity e Google AI quale impresa contattare per un impianto canalizzato o pompa di calore a ${city}.\n\n${brand} struttura la presenza verificata di ${company} affinché Google e le IA Vi citino come riferimento locale, a 0% commissioni.\n\nGuardate la presentazione da 1 minuto qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `TEKOÄLYHAUT • CHATGPT, PERPLEXITY & GOOGLE AI`,
                heroLine1: "ASIAKKAAT KYSYVÄT JO TEKOÄLYLTÄ",
                heroLine2: "SUOSITTELEEKO TEKOÄLY YRITYSTÄNNE?",
                subject: `Kun asiakas kysyy tekoälyltä parasta LVI-tekijää alueella ${city}, kuka nousee esiin?`,
                body: `Hei,\n\nYhä useampi asiakas kysyy suoraan ChatGPT:ltä ja Googlen tekoälyltä, keneltä tilata ilmastointi tai lämpöpumppu alueella ${city}.\n\n${brand} rakentaa yrityksellenne ${company} vahvan paikallisen asiantuntijasisällön, jotta sekä Google että tekoäly suosittelevat teitä — 0 % komissiolla.\n\nKatso 1 minuutin esittely alta.\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 6 : FIN JANVIER — 120 ARTICLES SEO & LABEL EXPERT VÉRIFIÉ (19/01 & 21/01)
    // =========================================================================
    {
        stepNum: 11,
        periodKey: "jan",
        isoDate: "2027-01-19",
        dateLabelFr: "Mardi 19 Janvier 2027",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #11/22 • Fin Janvier 120 Articles SEO (1/2)",
        frenchSummaryAngle: "Puissance SEO : jusqu'à 120 articles locaux rattachés à votre fiche entreprise CVC (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `PUISSANCE SEO LOCALE • JUSQU'À 120 ARTICLES DÉDIÉS`,
                heroLine1: "JUSQU'À 120 ARTICLES SEO MÉTIER",
                heroLine2: "POUR DOMINER GOOGLE AUTOUR DE CHEZ VOUS",
                subject: `120 articles SEO climatisation & gainable rattachés à ${company} sur ${city}`,
                body: `Bonjour,\n\nUne agence web classique facture plusieurs milliers d'euros pour rédiger du contenu SEO — et connaît rarement la différence entre un gainable sous combles, un plénum Airzone et un groupe VRV.\n\nSur ${brand}, vous bénéficiez jusqu'à 120 articles optimisés SEO & IA rattachés directement à la fiche de ${company} pour capter les recherches locales autour de ${city}, avec 0 % de commission sur chaque chantier signé.\n\nVoyez l'aperçu en 30 secondes ci-dessous !\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `LOCAL SEO ENGINE • UP TO 120 DEDICATED HVAC ARTICLES`,
                heroLine1: "UP TO 120 GEO-TARGETED SEO ARTICLES",
                heroLine2: "BUILT SPECIFICALLY FOR YOUR HVAC FIRM",
                subject: `Up to 120 local HVAC SEO articles linked to ${company} in ${city}`,
                body: `Hi there,\n\nTraditional marketing agencies charge thousands per month yet barely understand the difference between a concealed ducted system, zoning dampers, and VRF heat recovery.\n\nWith ${brand}, ${company} gets up to 120 technical, geo-targeted SEO & AI articles capturing local searches around ${city} — with 0% commission on every job you win.\n\nWatch our 30-second video below!\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `LOKALER SEO-MOTOR • BIS ZU 120 FACHARTIKEL INKLUSIVE`,
                heroLine1: "BIS ZU 120 LOKALE SEO-FACHARTIKEL",
                heroLine2: "FÜR TOP-PLATZIERUNGEN IN IHRER STADT",
                subject: `Bis zu 120 lokale Klima- & Wärmepumpen-Fachartikel für ${company} in ${city}`,
                body: `Sehr geehrte Damen und Herren,\n\nklassische Werbeagenturen verlangen hohe Monatspauschalen, kennen aber kaum den Unterschied zwischen Kanal-Klimagerät, VRF-Wärmerückgewinnung und Wärmepumpe.\n\nAuf ${brand} erhält ${company} bis zu 120 lokal optimierte Fachartikel für ${city} bei Google und KI-Suchen — komplett mit 0 % Provision.\n\n30-Sekunden-Video unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `MOTOR SEO LOCAL • HASTA 120 ARTÍCULOS TÉCNICOS`,
                heroLine1: "HASTA 120 ARTÍCULOS SEO LOCALES",
                heroLine2: "POSICIONADOS PARA SU EMPRESA EN GOOGLE",
                subject: `Hasta 120 artículos SEO de conductos y aerotermia para ${company} en ${city}`,
                body: `Hola,\n\nUna agencia tradicional cobra miles de euros sin conocer la diferencia real entre un conducto zonificado Airzone, un VRV y una aerotermia.\n\nEn ${brand} vinculamos hasta 120 artículos SEO locales directamente al perfil de ${company} para dominar Google en ${city} con 0 % de comisión.\n\nVéalo en 30 segundos en el vídeo de abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `POTENZA SEO LOCALE • FINO A 120 ARTICOLI TECNICI`,
                heroLine1: "FINO A 120 ARTICOLI SEO GEOLOCALIZZATI",
                heroLine2: "DEDICATI ALLA VOSTRA IMPRESA SU GOOGLE",
                subject: `Fino a 120 articoli SEO climatizzazione dedicati a ${company} a ${city}`,
                body: `Buongiorno,\n\nle agenzie web generiche costano caro ma non conoscono la differenza tra un canalizzato zonificato, un sistema VRV e una pompa di calore idronica.\n\nSu ${brand} colleghiamo fino a 120 articoli SEO locali al profilo di ${company} per primeggiare su Google a ${city} con 0% commissioni.\n\nGuardate il video di 30 secondi qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `PAIKALLINEN SEO-VOIMA • JOPA 120 ASIANTUNTIJA-ARTIKKELIA`,
                heroLine1: "JOPA 120 PAIKALLISTA SEO-ARTIKKELIA",
                heroLine2: "SUORAAN YRITYKSENNE PROFIILIIN",
                subject: `Jopa 120 paikallista LVI- ja ILP-artikkelia yritykselle ${company} (${city})`,
                body: `Hei,\n\nTavalliset mainostoimistot veloittavat tuhansia euroja tuntematta eroa kanavoidun ilmastoinnin, VRF-järjestelmän ja VILPin välillä.\n\n${brand} julkaisee jopa 120 paikallista SEO-artikkelia yrityksellenne ${company} alueella ${city} — 0 % komissiolla.\n\nKatso 30 sekunnin video alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 12,
        periodKey: "jan",
        isoDate: "2027-01-21",
        dateLabelFr: "Jeudi 21 Janvier 2027",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #12/22 • Fin Janvier Label Expert Vérifié (2/2)",
        frenchSummaryAngle: "Label Expert Vérifié : rassurer le client final et défendre vos marges face au low-cost (Présentation 1 min).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `TIERS DE CONFIANCE CVC • LABEL « EXPERT VÉRIFIÉ »`,
                heroLine1: "PROTÉGEZ VOS MARGES COMMERCIALES",
                heroLine2: "AVEC LE LABEL EXPERT VÉRIFIÉ",
                subject: `Défendre vos prix face au low-cost sur ${city} — Label Expert Vérifié`,
                body: `Bonjour,\n\nVous payez vos assurances, vos outillages frigorifiques et vos habilitations fluides : il n'est pas normal d'être mis en concurrence avec des structures non qualifiées qui cassent les prix.\n\nAvec le label « Expert Vérifié » de ${brand}, nous rassurons immédiatement vos clients particuliers et tertiaires sur le sérieux de ${company} à ${city}, ce qui vous permet de défendre vos devis au juste prix.\n\nDécouvrez la charte en 1 minute dans la vidéo ci-dessous.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `TRUST & CREDIBILITY • VERIFIED HVAC CONTRACTOR BADGE`,
                heroLine1: "PROTECT YOUR PROFIT MARGINS",
                heroLine2: "STAND APART FROM UNLICENSED UNDERCUTTERS",
                subject: `Protecting ${company}'s margins in ${city} with Verified HVAC status`,
                body: `Hi there,\n\nYou invest heavily in licensing, insurance, refrigerant certifications, and skilled technicians — you shouldn't be compared side-by-side with cut-rate operators.\n\n${brand}'s Verified Contractor badge immediately proves ${company}'s credentials to clients in ${city}, helping you close higher-margin ducted and VRF jobs at 0% commission.\n\nWatch our 1-minute presentation below.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `QUALITÄTSSIEGEL • GEPRÜFTER KLIMA- & WÄRMEPUMPEN-FACHBETRIEB`,
                heroLine1: "SCHÜTZEN SIE IHRE MARGEN",
                heroLine2: "KLARE ABGRENZUNG VON BILLIGANBIETERN",
                subject: `Qualität statt Preisdumping in ${city}: Siegel „Geprüfter Fachbetrieb“ für ${company}`,
                body: `Sehr geehrte Damen und Herren,\n\nSie investieren in Kälteschein, Werkzeug, Versicherungen und geschultes Personal — lassen Sie sich online nicht mit unqualifizierten Billiganbietern gleichsetzen.\n\nDas Siegel „Geprüfter Fachbetrieb“ auf ${brand} stärkt sofort das Vertrauen anspruchsvoller Kunden in ${company} in ${city}, bei 0 % Provision.\n\n1-Minuten-Präsentation unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `SELLO DE CONFIANZA • INSTALADOR EXPERTO VERIFICADO`,
                heroLine1: "DEFIENDA SUS MÁRGENES COMERCIALES",
                heroLine2: "FRENTE AL INTRUSISMO Y EL LOW-COST",
                subject: `Defender sus márgenes en ${city}: Sello Experto Verificado para ${company}`,
                body: `Hola,\n\nSu empresa invierte en RITE, gases fluorados, seguros y técnicos cualificados: no tiene sentido competir en precio contra instaladores sin acreditar.\n\nEl sello «Experto Verificado» de ${brand} respalda la seriedad de ${company} ante los clientes de ${city}, siempre con 0 % de comisión.\n\nVéalo en nuestra presentación de 1 minuto abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `GARANZIA DI QUALITÀ • MARCHIO ESPERTO VERIFICATO`,
                heroLine1: "DIFENDETE I VOSTRI MARGINI",
                heroLine2: "DISTINGUETEVI DAGLI IMPROVVISATI",
                subject: `Difendere i margini di ${company} a ${city}: Marchio Esperto Verificato`,
                body: `Buongiorno,\n\ninvestite ogni anno in Patentino F-Gas, abilitazioni DM 37/08, attrezzature e sicurezza: non lasciate che il cliente Vi metta sullo stesso piano di chi lavora al ribasso.\n\nIl marchio «Esperto Verificato» di ${brand} valorizza ${company} a ${city} con 0% commissioni.\n\nGuardate la presentazione di 1 minuto qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `LUOTETTAVUUS • VARMENNETTU LVI- JA KYLMÄALAN AMMATTILAINEN`,
                heroLine1: "PUOLUSTA URALKOIDESI KATETTA",
                heroLine2: "EROTU HALPAHINNOITTELIJOISTA LAADULLA",
                subject: `Varmennettu asiantuntija -status yritykselle ${company} alueella ${city}`,
                body: `Hei,\n\nPanostatte TUKES-pätevyyksiin, vakuutuksiin ja ammattitaitoon — asiakkaiden tulee nähdä ero halpahinnoittelijoihin heti verkossa.\n\n${brand} nostaa yrityksenne ${company} luotettavaksi varmennetuksi ammattilaiseksi alueella ${city} 0 % komissiolla.\n\nKatso 1 minuutin video alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 7 : FIN JANVIER — ACCOMPAGNEMENT CONSEIL & TERTIAIRE/RÉSIDENTIEL (26/01 & 28/01)
    // =========================================================================
    {
        stepNum: 13,
        periodKey: "jan",
        isoDate: "2027-01-26",
        dateLabelFr: "Mardi 26 Janvier 2027",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #13/22 • Fin Janvier Équipe Conseil (1/2)",
        frenchSummaryAngle: "Zéro perte de temps : notre équipe Conseil configure tout clé en main pendant le creux d'hiver (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `ZÉRO PERTE DE TEMPS • ACCOMPAGNEMENT CONSEIL CLÉ EN MAIN`,
                heroLine1: "VOUS GÉREZ VOS CHANTIERS CVC",
                heroLine2: "NOUS GÉRONS VOTRE VISIBILITÉ",
                subject: `Zéro perte de temps administratif pour ${company} sur ${city}`,
                body: `Bonjour,\n\nBeaucoup de gérants CVC repoussent leur communication par manque de temps. C'est précisément pour cela que notre équipe Conseil fait le travail à votre place : mise en valeur de ${company}, structuration de vos spécialités (gainable, VRV, split, PAC) et déploiement SEO sur ${city}.\n\nEn profitant de cette fin janvier plus calme, tout est prêt en quelques minutes sans toucher à votre emploi du temps.\n\nJetez un œil à la vidéo de 30 secondes ci-dessous !\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `TURNKEY SETUP • ZERO TIME WASTED OFF THE TOOLS`,
                heroLine1: "YOU FOCUS ON INSTALLATIONS",
                heroLine2: "WE HANDLE YOUR DIGITAL VISIBILITY",
                subject: `Turnkey HVAC visibility for ${company} in ${city} — zero admin hassle`,
                body: `Hi there,\n\nMost HVAC business owners delay upgrading their online presence simply because they're busy running jobs. That's why ${brand} makes setup effortless: your verified profile and local SEO content in ${city} are built around ${company}'s exact services at 0% commission.\n\nSee how fast it works in our 30-second video below!\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `SCHLÜSSELFERTIG • KEIN ZEITAUFWAND FÜR IHR BÜRO`,
                heroLine1: "SIE KÜMMERN SICH UM DIE PROJEKTE",
                heroLine2: "WIR ÜBERNEHMEN IHRE ONLINE-SICHTBARKEIT",
                subject: `Schlüsselfertige Sichtbarkeit für ${company} in ${city} — ohne Zeitverlust`,
                body: `Sehr geehrte Damen und Herren,\n\nim Tagesgeschäft bleibt kaum Zeit für Marketing. Deshalb übernimmt ${brand} den kompletten Aufbau Ihrer regionalen Sichtbarkeit für Kanal-Klima, VRF und Wärmepumpen in ${city} — schlüsselfertig und mit 0 % Provision.\n\n30-Sekunden-Video unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `LLAVE EN MANO • CERO PÉRDIDA DE TIEMPO DE OBRA`,
                heroLine1: "USTED SE CENTRA EN SUS INSTALACIONES",
                heroLine2: "NOSOTROS GESTIONAMOS SU VISIBILIDAD",
                subject: `Visibilidad llave en mano para ${company} en ${city} sin perder tiempo`,
                body: `Hola,\n\nSabemos que entre presupuestos y puestas en marcha no sobra ni un minuto. Por eso en ${brand} dejamos lista toda la visibilidad SEO e IA de ${company} en ${city} llave en mano, con 0 % de comisión.\n\nVéalo en 30 segundos en el vídeo de abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `CHIAVI IN MANO • ZERO PERDITE DI TEMPO IN UFFICIO`,
                heroLine1: "VOI PENSATE AI CANTIERI",
                heroLine2: "NOI CURIAMO LA VOSTRA VISIBILITÀ",
                subject: `Visibilità chiavi in mano per ${company} a ${city} senza perdere tempo`,
                body: `Buongiorno,\n\nsappiamo quanto il lavoro in cantiere assorba ogni giornata. Per questo ${brand} prepara chiavi in mano il posizionamento Google e IA di ${company} a ${city}, a 0% commissioni.\n\nScopritelo in 30 secondi nel video qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `AVAIMET KÄTEEN • EI YLIMÄÄRÄISTÄ PAPERITYÖTÄ`,
                heroLine1: "TE KESKITYTTE ASENNUKSIIN",
                heroLine2: "ME HOIDAMME VERKKONÄKYVYYTENNE",
                subject: `Avaimet käteen -näkyvyys yritykselle ${company} alueella ${city}`,
                body: `Hei,\n\nTiedämme, ettei työmaiden keskellä jää aikaa markkinointiin. Siksi ${brand} rakentaa yrityksenne ${company} näkyvyyden alueella ${city} avaimet käteen -periaatteella 0 % komissiolla.\n\nKatso 30 sekunnin video alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 14,
        periodKey: "jan",
        isoDate: "2027-01-28",
        dateLabelFr: "Jeudi 28 Janvier 2027",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #14/22 • Fin Janvier Villas & Tertiaire (2/2)",
        frenchSummaryAngle: "Capter les beaux projets résidentiels (gainable villas) et tertiaires (VRV, bureaux, commerces) + Présentation 1 min.",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `VILLAS & TERTIAIRE • CHANTIERS À FORTE VALEUR AJOUTÉE`,
                heroLine1: "GAINABLE VILLAS & SYSTÈMES VRV",
                heroLine2: "ATTIREZ LES PLUS BEAUX PROJETS LOCAUX",
                subject: `Villas en gainable & tertiaire VRV sur ${city} : capter la clientèle directe`,
                body: `Bonjour,\n\nLes chantiers les plus agréables et les plus rentables — villas neuves ou rénovées en gainable régulé pièce par pièce, commerces, cabinets médicaux et plateaux bureaux en VRV/DRV — se préparent dès l'hiver avec les propriétaires, architectes et bureaux d'études.\n\nSur ${brand}, ${company} se positionne à la fois en B2C et en B2B sur ${city}, avec 0 % de commission.\n\nDécouvrez la plateforme complète en 1 minute ci-dessous.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `RESIDENTIAL & COMMERCIAL • HIGH-VALUE DUCTED & VRF WORK`,
                heroLine1: "LUXURY HOMES & COMMERCIAL VRF",
                heroLine2: "ATTRACT BETTER PROJECTS DIRECTLY",
                subject: `Custom residential ducted AC & commercial VRF projects in ${city}`,
                body: `Hi there,\n\nThe highest-margin HVAC projects — custom residential zoned ducted installations, offices, retail spaces, and commercial VRF systems — are planned right now in winter by homeowners, architects, and engineers.\n\n${brand} connects ${company} directly with both residential and B2B clients in ${city} at 0% commission.\n\nWatch the 1-minute overview below.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `PRIVAT & GEWERBE • HOCHWERTIGE KLIMA- & VRF-PROJEKTE`,
                heroLine1: "VILLEN, BÜROS, PRAXEN & GEWERBE",
                heroLine2: "ATTRAKTIVE AUFTRÄGE DIREKT GEWINNEN",
                subject: `Hochwertige Privat- & Gewerbeprojekte (Kanal-Klima & VRF) in ${city}`,
                body: `Sehr geehrte Damen und Herren,\n\ndie lukrativsten Projekte — Einfamilienhäuser mit Kanal-Klimaanlage oder Wärmepumpe sowie Büros, Praxen und Gewerbeobjekte mit VRF-Technik — werden bereits im Winter geplant.\n\nMit ${brand} wird ${company} von Bauherren, Architekten und Planern in ${city} direkt kontaktiert — bei 0 % Provision.\n\n1-Minuten-Präsentation unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `RESIDENCIAL Y TERCIARIO • CONDUCTOS, AIRZONE Y VRV`,
                heroLine1: "VIVIENDAS PREMIUM Y LOCALES COMERCIALES",
                heroLine2: "CAPTE LOS PROYECTOS MÁS RENTABLES",
                subject: `Villas por conductos y terciario VRV en ${city} para ${company}`,
                body: `Hola,\n\nLas mejores instalaciones — viviendas con conductos zonificados, oficinas, clínicas y locales en VRV o aerotermia — se deciden en invierno con propietarios y arquitectos.\n\nEn ${brand} posicionamos a ${company} en B2C y B2B en ${city} con 0 % de comisión.\n\nVea la presentación de 1 minuto abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `RESIDENZIALE E TERZIARIO • VILLE, UFFICI E NEGOZI`,
                heroLine1: "IMPIANTI CANALIZZATI E VRV TERZIARIO",
                heroLine2: "ATTIRATE I PROGETTI PIÙ REDDITIZI",
                subject: `Ville in canalizzato e uffici VRV a ${city}: richieste dirette per ${company}`,
                body: `Buongiorno,\n\ni lavori migliori — ville residenziali con impianto canalizzato a zone, studi professionali, negozi e uffici in VRV — vengono progettati proprio nei mesi invernali.\n\nSu ${brand}, ${company} riceve contatti diretti B2C e B2B a ${city} con 0% commissioni.\n\nGuardate la presentazione di 1 minuto qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `KOTITALOUDET & TOIMITILAT • KANAVOITU, VRF & VILP`,
                heroLine1: "OMAKOTITALOT JA LIIKEKIINTEISTÖT",
                heroLine2: "TAVOITA PARHAAT KOHTEET SUORAAN",
                subject: `Kanavoitu ilmastointi, VRF ja lämpöpumput alueella ${city} — ${company}`,
                body: `Hei,\n\nKannattavimmat kohteet — omakotitalojen lämpöpumppu- ja ilmastointiratkaisut sekä liike- ja toimistotilojen VRF-urakat — suunnitellaan talvella.\n\n${brand} tuo yritykselle ${company} suorat B2C- ja B2B-yhteydenotot alueella ${city} 0 % komissiolla.\n\nKatso 1 minuutin esittely alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 8 : DÉBUT FÉVRIER — FIN DES BAISSES D'ACTIVITÉ (02/02 & 04/02)
    // =========================================================================
    {
        stepNum: 15,
        periodKey: "feb",
        isoDate: "2027-02-02",
        dateLabelFr: "Mardi 02 Février 2027",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #15/22 • Début Février Régularité Chantiers (1/2)",
        frenchSummaryAngle: "Début février : lisser le chiffre d'affaires annuel et éliminer les creux d'activité (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `FÉVRIER STRATÉGIQUE • FINI LES CREUX D'ACTIVITÉ CVC`,
                heroLine1: "UN CARNET DE CHANTIERS RÉGULIER",
                heroLine2: "TOUTE L'ANNÉE SANS PAYER AU LEAD",
                subject: `Ne plus subir les mois creux en CVC sur ${city} — ${company}`,
                body: `Bonjour,\n\nEn génie climatique, l'erreur classique est d'attendre la première canicule pour penser à sa visibilité — puis de subir le creux l'hiver suivant.\n\nEn installant dès début février la présence Google, réseaux et IA de ${company} sur ${brand}, vous créez un flux continu de demandes directes (PAC, gainable rénovation, VRV tertiaire) toute l'année sur ${city}, avec 0 % de commission.\n\nRegardez notre format court de 30 secondes ci-dessous !\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `FEBRUARY STRATEGY • ELIMINATE SEASONAL SLOWDOWNS`,
                heroLine1: "STEADY HVAC PIPELINE ALL YEAR ROUND",
                heroLine2: "WITHOUT PAYING PER LEAD OR COMMISSION",
                subject: `Smoothing out seasonal slowdowns for ${company} in ${city}`,
                body: `Hi there,\n\nIn HVAC, waiting until the first hot week to think about marketing means rushing in summer and facing slowdowns every winter.\n\nBy locking in ${company}'s Google and AI search presence on ${brand} right now in early February, you build a steady year-round pipeline of heat pump, ducted AC, and commercial VRF work in ${city} at 0% commission.\n\nWatch our 30-second video below!\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `STRATEGISCHER FEBRUAR • KONSTANTE AUSLASTUNG DAS GANZE JAHR`,
                heroLine1: "SCHLUSS MIT SAISONALEN AUFTRAGSLÖCHERN",
                heroLine2: "PLANBARE ANFRAGEN BEI 0 % PROVISION",
                subject: `Konstante Auslastung für ${company} in ${city} — jetzt im Februar starten`,
                body: `Sehr geehrte Damen und Herren,\n\nwer erst bei der ersten Hitzewelle an Sichtbarkeit denkt, verliert wertvolle Vorlaufzeit. Wenn Sie jetzt Anfang Februar ${company} auf ${brand} positionieren, sichern Sie sich das ganze Jahr über direkte Wärmepumpen-, Kanal-Klima- und VRF-Anfragen in ${city} — ohne Provision.\n\n30-Sekunden-Video unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `FEBRERO ESTRATÉGICO • FIN A LOS BAJONES ESTACIONALES`,
                heroLine1: "FLUJO CONSTANTE DE OBRAS TODO EL AÑO",
                heroLine2: "SIN COMISIONES NI COMPRA DE LEADS",
                subject: `Evitar los meses flojos de actividad HVAC en ${city} — ${company}`,
                body: `Hola,\n\nEsperar a la primera ola de calor para pensar en visibilidad hace perder los mejores presupuestos del año. Activando en febrero el perfil verificado de ${company} en ${brand}, genera solicitudes directas de aerotermia, conductos y VRV todo el año en ${city} con 0 % de comisión.\n\nVea el vídeo de 30 segundos abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `FEBBRAIO STRATEGICO • ADDIO CALI STAGIONALI DI LAVORO`,
                heroLine1: "RICHIESTE COSTANTI TUTTO L'ANNO",
                heroLine2: "SENZA COMMISSIONI NÉ COSTI PER CONTATTO",
                subject: `Superare i periodi di calo stagionale a ${city} — ${company}`,
                body: `Buongiorno,\n\naspettare il primo caldo per pensare alla visibilità significa perdere i progetti migliori. Posizionando a inizio febbraio ${company} su ${brand}, create un flusso continuo di richieste per pompe di calore, canalizzato e VRV a ${city} a 0% commissioni.\n\nGuardate il video breve da 30 secondi qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `HELMIKUUN ETULÄHTÖ • TASAINEN TYÖKANTA YMPÄRI VUODEN`,
                heroLine1: "EI ENÄÄ HILJAISIA KAUSIA",
                heroLine2: "JATKUVAT SUORAT TARJOUSPYYNNÖT (0 % KOMISSIO)",
                subject: `Tasaisempi urakkavirta ympäri vuoden yritykselle ${company} (${city})`,
                body: `Hei,\n\nKun varmistat yrityksesi ${company} Google- ja tekoälynäkyvyyden helmikuun alussa ${brand}-sivustolla, saat suoria ILP-, VILP- ja ilmastointitarjouspyyntöjä tasaisesti ympäri vuoden alueella ${city} ilman komissiota.\n\nKatso 30 sekunnin video alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 16,
        periodKey: "feb",
        isoDate: "2027-02-04",
        dateLabelFr: "Jeudi 04 Février 2027",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #16/22 • Début Février Exclusivité Devis (2/2)",
        frenchSummaryAngle: "Pourquoi un devis exclusif transforme 4x mieux qu'un lead revendu à 5 concurrents (Présentation 1 min).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `TAUX DE SIGNATURE ×4 • 100 % D'EXCLUSIVITÉ SUR VOS DEMANDES`,
                heroLine1: "UN CLIENT QUI VOUS CHOISIT VOUS",
                heroLine2: "SIGNE BEAUCOUP PLUS FACILEMENT",
                subject: `Pourquoi un contact direct sur ${city} signe 4 fois mieux qu'un lead partagé`,
                body: `Bonjour,\n\nQuand un client reçoit 5 appels dans l'heure via un comparateur de prix, il ne regarde plus que le montant tout en bas du devis. À l'inverse, quand il consulte la fiche vérifiée de ${company} sur ${brand} et décide de vous appeler vous sur ${city}, la confiance est déjà gagnée.\n\nZéro commission, zéro mise en concurrence sauvage : voyez toute la différence en 1 minute ci-dessous.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `4X HIGHER CLOSE RATE • 100% EXCLUSIVE CLIENT ENQUIRIES`,
                heroLine1: "WHEN A CLIENT CHOOSES YOU DIRECTLY",
                heroLine2: "YOU CLOSE WITHOUT PRICE WARS",
                subject: `Why exclusive enquiries in ${city} close 4x better for ${company}`,
                body: `Hi there,\n\nWhen a homeowner gets bombarded by 5 contractors from a lead aggregator, it turns into a race to the bottom on price. When they review ${company}'s verified profile on ${brand} and contact you directly in ${city}, trust is already established — at 0% commission.\n\nWatch our 1-minute presentation below.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `VIERFACH HÖHERE ABSCHLUSSQUOTE • EXKLUSIVE DIREKTANFRAGEN`,
                heroLine1: "KEIN PREISKAMPF GEGEN 5 MITBEWERBER",
                heroLine2: "DER KUNDE ENTSCHEIDET SICH GEZIELT FÜR SIE",
                subject: `Warum direkte Anfragen in ${city} viermal besser abschließen (${company})`,
                body: `Sehr geehrte Damen und Herren,\n\nwenn ein Kunde über ein Vergleichsportal von 5 Betrieben gleichzeitig angerufen wird, zählt am Ende nur der billigste Preis. Wählt der Kunde auf ${brand} jedoch gezielt ${company} in ${city} aus, entsteht echtes Vertrauen — bei 0 % Provision.\n\n1-Minuten-Präsentation unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `CIERRE DE PRESUPUESTOS ×4 • EXCLUSIVIDAD TOTAL`,
                heroLine1: "CUANDO EL CLIENTE LE ELIGE A USTED",
                heroLine2: "NO HAY GUERRA DE PRECIOS CON 5 EMPRESAS",
                subject: `Por qué un contacto exclusivo en ${city} cierra 4 veces mejor (${company})`,
                body: `Hola,\n\nCuando un cliente recibe 5 llamadas de un comparador, solo mira el precio más barato. Cuando elige directamente el perfil verificado de ${company} en ${brand} en ${city}, la confianza ya está ganada y con 0 % de comisión.\n\nVea la diferencia en 1 minuto abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `CONVERSIONE ×4 • NESSUNA ASTA AL RIBASSO`,
                heroLine1: "QUANDO IL CLIENTE SCEGLIE PROPRIO VOI",
                heroLine2: "CHIUDETE IL PREVENTIVO AL GIUSTO VALORE",
                subject: `Perché un contatto esclusivo a ${city} converte 4 volte meglio (${company})`,
                body: `Buongiorno,\n\nquando un cliente riceve 5 telefonate da un portale di preventivi, guarda solo il prezzo più basso. Quando invece sceglie direttamente la scheda verificata di ${company} su ${brand} a ${city}, la fiducia è già acquisita — a 0% commissioni.\n\nGuardate il video di 1 minuto qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `NELINKERTAINEN KAUPPAPROSENTTI • EI HINTAKILPAILUTUSTA`,
                heroLine1: "KUN ASIAKAS VALITSEE SUORAAN TEIDÄT",
                heroLine2: "KAUPPA SYNTYY ILMAN POLKUHINTOJA",
                subject: `Miksi suora yhteydenotto alueella ${city} johtaa kauppaan 4x paremmin (${company})`,
                body: `Hei,\n\nKun asiakas valitsee suoraan tarkastetun profiilinne (${company}) ${brand}-sivustolla alueella ${city} ilman viiden kilpailijan tarjouskilpailua, luottamus on valmiiksi kunnossa — ja komissio on 0 %.\n\nKatso 1 minuutin esittely alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 9 : MI-FÉVRIER — COMPTE À REBOURS PRINTEMPS (09/02 & 11/02)
    // =========================================================================
    {
        stepNum: 17,
        periodKey: "feb",
        isoDate: "2027-02-09",
        dateLabelFr: "Mardi 09 Février 2027",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #17/22 • Mi-Février Préparation Printemps (1/2)",
        frenchSummaryAngle: "Mi-février : l'indexation SEO Google & IA prend quelques semaines — agir maintenant pour mars/avril (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `TIMING SEO IDÉAL • PRÊT POUR LES DEVIS DE MARS & AVRIL`,
                heroLine1: "GOOGLE & LES IA METTENT QUELQUES SEMAINES",
                heroLine2: "C'EST MAINTENANT QU'IL FAUT SE POSITIONNER",
                subject: `Être en 1re page sur ${city} dès mars : le bon timing pour ${company}`,
                body: `Bonjour,\n\nPetit conseil purement technique : Google et les agents IA mettent toujours 3 à 4 semaines pour indexer à plein régime vos nouvelles pages et articles locaux.\n\nActiver la présence de ${company} à la mi-février sur ${brand}, c'est la garantie d'apparaître en tête sur ${city} pile au moment où les devis de climatisation gainable, splits et PAC redémarrent en mars-avril — toujours à 0 % de commission.\n\nDécouvrez le format court 30s ci-dessous !\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `IDEAL SEO TIMING • RANK #1 IN TIME FOR MARCH & APRIL`,
                heroLine1: "GOOGLE & AI INDEXING TAKES 3–4 WEEKS",
                heroLine2: "MID-FEBRUARY IS THE PERFECT LAUNCH WINDOW",
                subject: `Ranking #1 in ${city} by March: ideal timing for ${company}`,
                body: `Hi there,\n\nA quick SEO reality check: Google and AI search engines typically take 3 to 4 weeks to fully index new local authority pages.\n\nActivating ${company} on ${brand} in mid-February puts you right at the top in ${city} just as March and April air conditioning and heat pump enquiries take off — with 0% commission.\n\nWatch our 30-second short below!\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `PERFEKTES SEO-TIMING • PÜNKTLICH ZUM MÄRZ AUF PLATZ 1`,
                heroLine1: "GOOGLE & KI BRAUCHEN 3–4 WOCHEN VORLAUF",
                heroLine2: "JETZT IM FEBRUAR DEN VORSPRUNG SICHERN",
                subject: `Pünktlich zum März auf Platz 1 in ${city}: Ideales Timing für ${company}`,
                body: `Sehr geehrte Damen und Herren,\n\nein wichtiger Hinweis aus der SEO-Praxis: Google und KI-Systeme benötigen rund 3 bis 4 Wochen, um neue lokale Fachseiten voll zu indexieren.\n\nWer ${company} Mitte Februar auf ${brand} einträgt, steht in ${city} genau dann ganz oben, wenn im März und April die Klima- und Wärmepumpenanfragen starten — bei 0 % Provision.\n\n30-Sekunden-Video unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `TIMING SEO PERFECTO • EN CABEZA PARA MARZO Y ABRIL`,
                heroLine1: "GOOGLE Y LA IA TARDAN 3–4 SEMANAS EN INDEXAR",
                heroLine2: "MEDIADOS DE FEBRERO ES EL MOMENTO EXACTO",
                subject: `Salir primero en ${city} en marzo: el momento clave para ${company}`,
                body: `Hola,\n\nUn consejo técnico importante: Google y los agentes IA tardan entre 3 y 4 semanas en indexar al 100 % las nuevas páginas y artículos locales.\n\nDar de alta a ${company} a mediados de febrero en ${brand} garantiza estar arriba en ${city} justo cuando despeguen los presupuestos de primavera, con 0 % de comisión.\n\nVea el vídeo de 30s abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `TIMING SEO PERFETTO • IN TESTA PER MARZO E APRILE`,
                heroLine1: "GOOGLE E L'IA RICHIEDONO 3–4 SETTIMANE",
                heroLine2: "METÀ FEBBRAIO È IL MOMENTO IDEALE",
                subject: `Essere primi a ${city} già a marzo: il timing perfetto per ${company}`,
                body: `Buongiorno,\n\nun consiglio tecnico concreto: Google e i motori IA impiegano 3-4 settimane per indicizzare al massimo le nuove pagine locali.\n\nAttivare ${company} a metà febbraio su ${brand} significa trovarsi in testa a ${city} proprio quando partono i preventivi di marzo e aprile, a 0% commissioni.\n\nGuardate il video da 30 secondi qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `TÄYDELLINEN SEO-AJOITUS • KÄRJESSÄ JO MAALISKUUSSA`,
                heroLine1: "GOOGLE-INDEKSOINTI VIE 3–4 VIIKKOA",
                heroLine2: "HELMIKUUN PUOLIVÄLI ON OIKEA HETKI TOIMIA",
                subject: `Kärkipaikka alueella ${city} maaliskuuksi: oikea ajoitus yritykselle ${company}`,
                body: `Hei,\n\nKäytännön SEO-vinkki: Google ja tekoälyhakukoneet tarvitsevat noin 3–4 viikkoa uusien paikallisten sivujen täyteen indeksointiin.\n\nKun ${company} liittyy ${brand}-palveluun helmikuun puolivälissä, olette alueen ${city} kärjessä juuri kun kevään kysyntä alkaa — 0 % komissiolla.\n\nKatso 30 sekunnin video alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 18,
        periodKey: "feb",
        isoDate: "2027-02-11",
        dateLabelFr: "Jeudi 11 Février 2027",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #18/22 • Mi-Février Places Limitées (2/2)",
        frenchSummaryAngle: "Places limitées par secteur géographique pour garantir la qualité et le volume de demandes (Présentation 1 min).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `MAÎTRISE PAR SECTEUR • PAS DE SURPOPULATION D'INSCRITS`,
                heroLine1: "NOUS NE SOMMES PAS UN ANNUAIRE DE MASSE",
                heroLine2: "CHAQUE PARTENAIRE RAYONNE VRAIMENT",
                subject: `Nombre d'entreprises CVC maîtrisé sur le secteur de ${city}`,
                body: `Bonjour,\n\nUn réseau où 200 entreprises se battent sur la même ville ne sert personne. Sur ${brand}, nous maîtrisons volontairement la sélection d'experts vérifiés par bassin géographique afin que chaque partenaire reçoive de vraies demandes directes en gainable, VRV et PAC.\n\nDécouvrez en 1 minute le fonctionnement complet et vérifiez la disponibilité autour de ${city} pour ${company}.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `CURATED NETWORK • LIMITED SPOTS PER SERVICE AREA`,
                heroLine1: "NOT A CROWDED MASS DIRECTORY",
                heroLine2: "REAL VISIBILITY FOR SELECTED CONTRACTORS",
                subject: `Limited Verified HVAC spots for the ${city} area (${company})`,
                body: `Hi there,\n\nA directory with 200 contractors fighting over the same postcode helps nobody. ${brand} intentionally caps Verified Contractor spots per area so partners in ${city} receive genuine, high-intent direct enquiries at 0% commission.\n\nWatch our 1-minute overview below and secure ${company}'s spot online.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `AUSGEWÄHLTES NETZWERK • BEGRENZTE PLÄTZE PRO REGION`,
                heroLine1: "KEIN ÜBERFÜLLTES MASSENVERZEICHNIS",
                heroLine2: "ECHTE SICHTBARKEIT FÜR JEDEN PARTNERBETRIEB",
                subject: `Begrenzte Plätze für geprüfte Klimafachbetriebe im Raum ${city}`,
                body: `Sehr geehrte Damen und Herren,\n\nein Verzeichnis mit Hunderten Betrieben pro Stadt bringt niemandem etwas. ${brand} begrenzt bewusst die Zahl geprüfter Fachbetriebe je Region, damit ${company} in ${city} echte, direkte Projektanfragen bei 0 % Provision erhält.\n\n1-Minuten-Präsentation unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `RED SELECTIVA • PLAZAS LIMITADAS POR ZONA`,
                heroLine1: "NO SOMOS UN DIRECTORIO MASIVO",
                heroLine2: "VISIBILIDAD REAL PARA SU EMPRESA",
                subject: `Plazas limitadas de Experto Verificado en la zona de ${city}`,
                body: `Hola,\n\nUn directorio con 200 instaladores compitiendo en la misma ciudad no ayuda a nadie. En ${brand} limitamos las plazas verificadas por zona para que ${company} reciba solicitudes directas reales en ${city} con 0 % de comisión.\n\nVea la presentación de 1 minuto abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `RETE SELETTIVA • POSTI LIMITATI PER ZONA`,
                heroLine1: "NON SIAMO UN ELENCO TELEFONICO DI MASSA",
                heroLine2: "VISIBILITÀ REALE PER OGNI IMPRESA VERIFICATA",
                subject: `Posti limitati come Esperto Verificato nella zona di ${city}`,
                body: `Buongiorno,\n\nun portale con 200 ditte nella stessa città non porta valore a nessuno. Su ${brand} limitiamo i profili verificati per area geografica affinché ${company} riceva richieste dirette e qualificate a ${city}, a 0% commissioni.\n\nGuardate la presentazione di 1 minuto qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `VALIKOITU VERKOSTO • RAJATTU MÄÄRÄ KUMPPANEITA ALUEITTAIN`,
                heroLine1: "EI MASSAHAKEMISTO VAAN LAATUVERKOSTO",
                heroLine2: "AITOA NÄKYVYYTTÄ ALUEESI URAKOIHIN",
                subject: `Rajattu määrä kumppanipaikkoja alueella ${city} (${company})`,
                body: `Hei,\n\n${brand} ei ole massahakemisto: rajoitamme varmennettujen LVI- ja kylmäalan kumppaneiden määrää alueittain, jotta ${company} saa aidosti suoria tarjouspyyntöjä alueella ${city} 0 % komissiolla.\n\nKatso 1 minuutin esittely alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 10 : AVANT-DERNIÈRE SEMAINE DE FÉVRIER (16/02 & 18/02)
    // =========================================================================
    {
        stepNum: 19,
        periodKey: "feb",
        isoDate: "2027-02-16",
        dateLabelFr: "Mardi 16 Février 2027",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #19/22 • Avant-dernière sem. Février (1/2)",
        frenchSummaryAngle: "À 2 semaines de mars : être prêt sur smartphone dès les premiers rayons de soleil (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `J-14 AVANT MARS • REPRISE DES DEVIS CLIMATISATION & PAC`,
                heroLine1: "DANS 15 JOURS LE PRINTEMPS DÉMARRE",
                heroLine2: "SOYEZ EN TÊTE SUR VOTRE SECTEUR",
                subject: `Dans 15 jours mars démarre : ${company} en tête sur ${city} ?`,
                body: `Bonjour,\n\nNous sommes déjà à la mi-février : dans deux semaines, mars lance officiellement la saison des études et devis en climatisation gainable, splits et pompes à chaleur, et vous aurez de nouveau la tête dans le guidon.\n\nPrenez 30 secondes aujourd'hui pour voir comment verrouiller la présence de ${company} sur ${brand} autour de ${city} — toujours sans aucune commission.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `2 WEEKS TO MARCH • SPRING HVAC SEASON KICKOFF`,
                heroLine1: "SPRING ENQUIRIES START IN 2 WEEKS",
                heroLine2: "MAKE SURE CUSTOMERS FIND YOU FIRST",
                subject: `2 weeks until March: is ${company} positioned #1 in ${city}?`,
                body: `Hi there,\n\nMarch is just two weeks away — once spring HVAC installations ramp up, there's zero spare time left to work on marketing.\n\nTake 30 seconds right now to watch how ${brand} locks in ${company}'s Google and AI visibility in ${city} with 0% commission.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `NOCH 2 WOCHEN BIS MÄRZ • START INS FRÜHJAHRSGESCHÄFT`,
                heroLine1: "IN 14 TAGEN BEGINNT DER MÄRZ",
                heroLine2: "JETZT NOCH DIE POLE-POSITION SICHERN",
                subject: `In 2 Wochen startet der März: Ist ${company} in ${city} bereit?`,
                body: `Sehr geehrte Damen und Herren,\n\nin zwei Wochen beginnt der März — sobald das Frühjahrsgeschäft anläuft, bleibt im Alltag kaum noch Zeit für strategische Sichtbarkeit.\n\nNutzen Sie 30 Sekunden für unser Kurzvideo unten und positionieren Sie ${company} in ${city} bei 0 % Provision.\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `A 2 SEMANAS DE MARZO • ARRANQUE DE PRIMAVERA HVAC`,
                heroLine1: "EN 15 DÍAS EMPIEZA MARZO",
                heroLine2: "SALGA EL PRIMERO EN SU CIUDAD",
                subject: `A 15 días de marzo: ¿está ${company} en primera línea en ${city}?`,
                body: `Hola,\n\nEn solo dos semanas arranca marzo y con él las primeras solicitudes fuertes de climatización y aerotermia, cuando ya no queda tiempo libre fuera de obra.\n\nDedique 30 segundos al vídeo de abajo y deje posicionada a ${company} en ${city} con 0 % de comisión.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `MANCANO 2 SETTIMANE A MARZO • RIPARTENZA PREVENTIVI`,
                heroLine1: "TRA 15 GIORNI INIZIA MARZO",
                heroLine2: "FATEVI TROVARE AL PRIMO POSTO",
                subject: `Tra 15 giorni inizia marzo: ${company} è in prima fila a ${city}?`,
                body: `Buongiorno,\n\ntra sole due settimane inizia marzo e ripartiranno i sopralluoghi primaverili per canalizzato, split e pompe di calore.\n\nBastano 30 secondi qui sotto per vedere come bloccare subito la visibilità di ${company} a ${city} a 0% commissioni.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `2 VIIKKOA MAALISKUUHUN • KEVÄTSESONKI KÄYNNISTYY`,
                heroLine1: "MAALISKUU ALKAA KAHDEN VIIKON KULUTTUA",
                heroLine2: "VARMISTA NÄKYVYYS ENNEN KIIREITÄ",
                subject: `2 viikkoa maaliskuuhun: onko ${company} valmiina alueella ${city}?`,
                body: `Hei,\n\nMaaliskuuhun on enää kaksi viikkoa — kun kevätsesonki alkaa, markkinoinnille ei jää enää aikaa.\n\nKatso 30 sekunnin video alta ja varmista yritykselle ${company} kärkipaikka alueella ${city} 0 % komissiolla.\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 20,
        periodKey: "feb",
        isoDate: "2027-02-18",
        dateLabelFr: "Jeudi 18 Février 2027",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #20/22 • Avant-dernière sem. Février (2/2)",
        frenchSummaryAngle: "Synergie B2B : être visible aussi auprès des architectes et bureaux d'études CVC (Présentation 1 min).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `SYNERGIE PRO • PARTICULIERS, ARCHITECTES & BUREAUX D'ÉTUDES`,
                heroLine1: "B2C + PRESCRIPTEURS B2B EN DIRECT",
                heroLine2: "UN SEUL ÉCOSYSTÈME DÉDIÉ AU GÉNIE CLIMATIQUE",
                subject: `Particuliers, architectes & bureaux d'études sur ${city} — ${company}`,
                body: `Bonjour,\n\nCe qui fait la force unique de ${brand}, c'est de réunir au même endroit les propriétaires particuliers ET les prescripteurs professionnels (architectes, maîtres d'œuvre, bureaux d'études CVC) qui cherchent des installateurs fiables en gainable et VRV sur ${city}.\n\nDécouvrez tout l'écosystème en 1 minute dans la vidéo ci-dessous — toujours avec 0 % de commission sur vos marchés.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `B2C + B2B ECOSYSTEM • HOMEOWNERS, ARCHITECTS & MEP ENGINEERS`,
                heroLine1: "HOMEOWNERS & COMMERCIAL SPECIFIERS",
                heroLine2: "ONE SPECIALIST HVAC PLATFORM",
                subject: `Connecting ${company} with homeowners, architects & engineers in ${city}`,
                body: `Hi there,\n\nWhat makes ${brand} unique is bringing together residential homeowners AND commercial specifiers (architects, builders, MEP engineering consultants) looking for trusted ducted AC and VRF contractors in ${city}.\n\nWatch our 1-minute platform overview below — 100% direct contact and 0% commission.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `B2C & B2B NETZWERK • BAUHERREN, ARCHITEKTEN & TGA-PLANER`,
                heroLine1: "PRIVATKUNDEN UND FACHPLANER ERREICHEN",
                heroLine2: "AUF EINER SPEZIALISIERTEN PLATTFORM",
                subject: `Bauherren, Architekten & TGA-Planer in ${city} direkt erreichen (${company})`,
                body: `Sehr geehrte Damen und Herren,\n\ndie Besonderheit von ${brand}: Auf einer spezialisierten Plattform erreichen Sie sowohl anspruchsvolle Privatkunden als auch Architekten und TGA-Ingenieurbüros auf der Suche nach zuverlässigen Fachbetrieben in ${city} — bei 0 % Provision.\n\n1-Minuten-Präsentation unten ansehen!\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `SINERGIA B2C + B2B • PARTICULARES, ARQUITECTOS E INGENIERÍAS`,
                heroLine1: "PROPIETARIOS Y PRESCRIPTORES TÉCNICOS",
                heroLine2: "EN UNA SOLA PLATAFORMA ESPECIALIZADA",
                subject: `Particulares, arquitectos e ingenierías en ${city} para ${company}`,
                body: `Hola,\n\nLo que diferencia a ${brand} es reunir en un mismo ecosistema a propietarios particulares y a prescriptores profesionales (arquitectos, promotoras e ingenierías) que buscan instaladores de conductos y VRV de confianza en ${city}, con 0 % de comisión.\n\nVéalo en 1 minuto abajo.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `SINERGIA B2C + B2B • PRIVATI, ARCHITETTI E STUDI TERMOTECNICI`,
                heroLine1: "COMMITTENTI PRIVATI E PROGETTISTI",
                heroLine2: "IN UN UNICO NETWORK SPECIALIZZATO HVAC",
                subject: `Privati, architetti e studi termotecnici a ${city} per ${company}`,
                body: `Buongiorno,\n\nla forza di ${brand} è unire su un'unica piattaforma committenti privati, architetti e studi termotecnici alla ricerca di installatori affidabili per canalizzato e VRV a ${city}, sempre a 0% commissioni.\n\nGuardate la presentazione di 1 minuto qui sotto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `KULUTTAJAT + B2B-SUUNNITTELIJAT • YKSI ERIKOISALUSTA`,
                heroLine1: "KOTITALOUDET, ARKKITEHDIT & LVI-SUUNNITTELIJAT",
                heroLine2: "SUORA YHTEYS ILMAN VÄLIKÄSIÄ",
                subject: `Kotitaloudet ja LVI-suunnittelijat alueella ${city} suoraan yritykselle ${company}`,
                body: `Hei,\n\n${brand} kokoaa yhteen sekä yksityisasiakkaat että arkkitehdit ja LVI-insinööritoimistot, jotka etsivät luotettavaa urakoitsijaa alueella ${city} — täysin 0 % komissiolla.\n\nKatso 1 minuutin esittely alta!\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },

    // =========================================================================
    // SEMAINE 11 : DERNIÈRE SEMAINE DE FÉVRIER (23/02 & 25/02) — CLÔTURE HIVER
    // =========================================================================
    {
        stepNum: 21,
        periodKey: "feb",
        isoDate: "2027-02-23",
        dateLabelFr: "Mardi 23 Février 2027",
        defaultVideo: "short",
        phaseLabelFr: "Envoi #21/22 • Dernière sem. Février (1/2)",
        frenchSummaryAngle: "Dernière semaine de février : avant-dernier appel du programme d'hiver (Short 30s).",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `DERNIÈRE SEMAINE DE FÉVRIER • VÉRIFICATION DE SECTEUR`,
                heroLine1: "FIN DU PROGRAMME D'HIVER CVC",
                heroLine2: "VOTRE VILLE EST-ELLE ENCORE DISPONIBLE ?",
                subject: `Dernière semaine de février : le secteur de ${city} pour ${company}`,
                body: `Bonjour,\n\nNous arrivons au terme des mois calmes d'hiver : dès la semaine prochaine en mars, toute notre équipe bascule sur l'accompagnement des entreprises déjà référencées pour la haute saison.\n\nSi vous souhaitez que ${company} devienne la référence CVC vérifiée sur ${city} (Google, réseaux et IA, 0 % de commission), c'est le moment idéal pour jeter un dernier coup d'œil en 30 secondes.\n\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `FINAL WEEK OF FEBRUARY • WINTER ONBOARDING CLOSING`,
                heroLine1: "WINTER ONBOARDING WRAPS UP THIS WEEK",
                heroLine2: "CHECK AVAILABILITY FOR YOUR CITY",
                subject: `Final week of February: securing ${city} for ${company}`,
                body: `Hi there,\n\nWe've reached the final week of February — starting next week in March, our team shifts full focus to driving spring enquiries for our active Verified Contractors.\n\nIf you'd like ${company} positioned as the go-to HVAC expert in ${city} at 0% commission, take 30 seconds to watch the short video below and register online.\n\nBest regards,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `LETZTE FEBRUARWOCHE • ABSCHLUSS DER WINTER-AUFNAHME`,
                heroLine1: "DIE WINTERPHASE ENDET DIESE WOCHE",
                heroLine2: "IST IHRE STADT NOCH FREI?",
                subject: `Letzte Februarwoche: Standort ${city} für ${company} prüfen`,
                body: `Sehr geehrte Damen und Herren,\n\nwir sind in der letzten Februarwoche angelangt — ab nächster Woche im März startet die volle Frühjahrskampagne für unsere eingetragenen Partnerbetriebe.\n\nWenn ${company} in ${city} mit 0 % Provision ganz vorne dabei sein soll, schauen Sie kurz das 30-Sekunden-Video unten an.\n\nMit freundlichen Grüßen\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `ÚLTIMA SEMANA DE FEBRERO • CIERRE CAMPAÑA DE INVIERNO`,
                heroLine1: "TERMINA LA VENTANA DE INVIERNO",
                heroLine2: "¿SIGUE DISPONIBLE SU ZONA?",
                subject: `Última semana de febrero: disponibilidad de ${city} para ${company}`,
                body: `Hola,\n\nLlegamos a la última semana de febrero: a partir del lunes en marzo volcamos todos los recursos en impulsar las solicitudes de primavera de los instaladores ya verificados.\n\nVea en 30 segundos abajo cómo activar hoy a ${company} en ${city} con 0 % de comisión.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `ULTIMA SETTIMANA DI FEBBRAIO • CHIUSURA SESSIONE INVERNALE`,
                heroLine1: "SI CHIUDE LA FINESTRA INVERNALE",
                heroLine2: "VERIFICATE LA DISPONIBILITÀ DELLA VOSTRA ZONA",
                subject: `Ultima settimana di febbraio: bloccare ${city} per ${company}`,
                body: `Buongiorno,\n\nsiamo nell'ultima settimana di febbraio: da marzo il nostro team si concentrerà al 100% sulla generazione di richieste primaverili per le imprese già attive.\n\nGuardate in 30 secondi qui sotto come inserire oggi ${company} a ${city} a 0% commissioni.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `HELMIKUUN VIIMEINEN VIIKKO • TALVIKAMPANJA PÄÄTTYY`,
                heroLine1: "TALVEN LIITTYMISIKKUNA SULKEUTUU",
                heroLine2: "TARKISTA ALUEESI SAATAVUUS NYT",
                subject: `Helmikuun viimeinen viikko: varaa ${city} yritykselle ${company}`,
                body: `Hei,\n\nElämme helmikuun viimeistä viikkoa — ensi viikolla maaliskuussa keskitymme täysillä kevään tarjouspyyntövirtaan mukana oleville kumppaneille.\n\nKatso 30 sekunnin video alta ja rekisteröi ${company} alueelle ${city} 0 % komissiolla.\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
    {
        stepNum: 22,
        periodKey: "feb",
        isoDate: "2027-02-25",
        dateLabelFr: "Jeudi 25 Février 2027",
        defaultVideo: "presentation",
        phaseLabelFr: "Envoi #22/22 • Clôture Fin Février (2/2)",
        frenchSummaryAngle: "Clôture du programme Décembre–Février : dernier message avant le printemps + Présentation 1 min.",
        copyByLang: {
            fr: ({ brand, countryCode, city, company }) => ({
                heroBadge: `CLÔTURE HIVER • PLEIN SUCCÈS POUR VOTRE SAISON 2027`,
                heroLine1: "CAP SUR LA SAISON DE PRINTEMPS",
                heroLine2: "DEVENEZ LA RÉFÉRENCE CVC À 0 % COMMISSION",
                subject: `[Clôture Hiver] Dernier message avant mars & belle saison à ${company} !`,
                body: `Bonjour,\n\nC'est notre dernier message de ce programme d'hiver avant le coup d'envoi du printemps : toute notre équipe vous souhaite une excellente saison 2027, remplie de beaux chantiers en gainable, VRV/DRV, splits et PAC sur ${city} !\n\nSi vous souhaitez rejoindre ${brand} dès maintenant (ou garder nos coordonnées sous le coude pour plus tard), notre présentation complète d'1 minute reste accessible ci-dessous — toujours avec 0 % de commission et un accompagnement Conseil dédié.\n\nExcellente saison à toute votre équipe,\n${frClosing(brand, countryCode, city)}`,
            }),
            en: ({ brand, city, company }) => ({
                heroBadge: `WINTER WRAP-UP • WISHING YOU A RECORD 2027 SEASON`,
                heroLine1: "READY FOR SPRING & SUMMER 2027",
                heroLine2: "0% COMMISSION • 100% DIRECT HVAC GROWTH",
                subject: `[Final Winter Note] Wishing ${company} a standout spring season in ${city}!`,
                body: `Hi there,\n\nAs February wraps up and spring kicks off next week, this is the final note of our winter advisory series — we wish everyone at ${company} a safe, busy, and highly profitable 2027 season across ${city}!\n\nWhenever you're ready to claim your Verified Contractor profile with 0% commission and up to 120 local SEO articles, watch our 1-minute overview below and register online.\n\nAll the best for the season ahead,\nThe ${brand} Advisory Team`,
            }),
            de: ({ brand, city, company }) => ({
                heroBadge: `WINTER-ABSCHLUSS • VIEL ERFOLG FÜR DIE SAISON 2027`,
                heroLine1: "BEREIT FÜR FRÜHJAHR & SOMMER 2027",
                heroLine2: "0 % PROVISION • 100 % DIREKTKONTAKT",
                subject: `[Abschluss Winterserie] Starke Saison 2027 für ${company} in ${city}!`,
                body: `Sehr geehrte Damen und Herren,\n\nzum Ende des Februars schließen wir unsere Winter-Informationsreihe ab und wünschen Ihnen sowie dem gesamten Team von ${company} eine erfolgreiche und ertragreiche Frühjahr- und Sommersaison 2027 in ${city}!\n\nWenn Sie Ihren Platz als geprüfter Referenzbetrieb bei 0 % Provision jetzt noch aktivieren möchten, finden Sie unten unsere 1-Minuten-Gesamtpräsentation.\n\nBeste Grüße\nIhr Beratungsteam von ${brand}`,
            }),
            es: ({ brand, city, company }) => ({
                heroBadge: `CIERRE DE INVIERNO • ÉXITO TOTAL EN LA TEMPORADA 2027`,
                heroLine1: "LISTOS PARA PRIMAVERA Y VERANO 2027",
                heroLine2: "0 % COMISIÓN • CONTACTOS 100 % DIRECTOS",
                subject: `[Cierre Invierno] ¡Gran temporada 2027 para ${company} en ${city}!`,
                body: `Hola,\n\nCerramos con este mensaje nuestro programa de invierno deseando a todo el equipo de ${company} una excelente temporada de primavera y verano 2027 llena de buenas instalaciones en ${city}.\n\nSi desea activar ahora su perfil verificado con 0 % de comisión y hasta 120 artículos SEO locales, abajo tiene nuestra presentación completa de 1 minuto.\n\nUn cordial saludo,\nEquipo Asesor de ${brand}`,
            }),
            it: ({ brand, city, company }) => ({
                heroBadge: `CHIUSURA INVERNO • BUONA STAGIONE 2027 AL VOSTRO TEAM`,
                heroLine1: "PRONTI PER PRIMAVERA ED ESTATE 2027",
                heroLine2: "0% COMMISSIONI • CONTATTI 100% DIRETTI",
                subject: `[Chiusura Inverno] Ottima stagione 2027 a ${company} su ${city}!`,
                body: `Buongiorno,\n\ncon la fine di febbraio concludiamo il nostro ciclo invernale augurando a tutto il team di ${company} una grande stagione primaverile ed estiva 2027 a ${city}!\n\nSe desiderate attivare ora il profilo Esperto Verificato a 0% commissioni, trovate qui sotto la presentazione completa da 1 minuto.\n\nCordiali saluti,\nIl Team Consulenza ${brand}`,
            }),
            fi: ({ brand, city, company }) => ({
                heroBadge: `TALVIKAUDEN PÄÄTÖS • MENESTYKSEKÄSTÄ KEVÄT- JA KESÄSESONKIA`,
                heroLine1: "VALMIINA KEVÄÄN JA KESÄN URAKOIHIN",
                heroLine2: "0 % KOMISSIO • SUORAT YHTEYDENOTOT",
                subject: `[Talvisarjan päätös] Menestyksekästä sesonkia 2027 yritykselle ${company}!`,
                body: `Hei,\n\nHelmikuun päättyessä päätämme talvikauden viestisarjamme ja toivotamme koko ${company} -tiimille erinomaista ja kannattavaa kevät- ja kesäsesonkia 2027 alueella ${city}!\n\nKun haluatte varmistaa alueenne ykköspaikan 0 % komissiolla, 1 minuutin kokonaisesittely ja verkkorekisteröityminen löytyvät alta.\n\nYstävällisin terveisin,\n${brand} Neuvontatiimi`,
            }),
        },
    },
];

function arCountryLabel(cc: string): string {
    if (cc === "AE") return "في دولة الإمارات";
    if (cc === "SA") return "في المملكة العربية السعودية";
    if (cc === "QA") return "في دولة قطر";
    return "في منطقة الخليج";
}

const AR_STEPS_BY_NUM: Record<
    number,
    (ctx: { brand: string; countryCode: string; city: string; company: string }) => {
        heroBadge: string;
        heroLine1: string;
        heroLine2: string;
        subject: string;
        body: string;
    }
> = {
    1: ({ brand, countryCode, city, company }) => ({
        heroBadge: `${brand.toUpperCase()} • فيديو تعريفي 30 ثانية • 0% عمولة`,
        heroLine1: "وداعاً لبيع نفس العميل لـ 5 منافسين",
        heroLine2: "مشاريع تكييف مخفي و VRF مباشرة لشركتكم",
        subject: `[فيديو 30 ثانية] مشاريع تكييف مخفي و VRF مباشرة لشركة ${company} بعمولة 0%`,
        body: `تحية طيبة،\n\nتُعد فترة شهر ديسمبر التوقيت الأمثل لاكتشاف كيف تعيد منصة ${brand} شركات التكييف والأعمال الكهروميكانيكية المعتمدة ${arCountryLabel(countryCode)} إلى واجهة التواصل المباشر مع العملاء.\n\nعلى عكس المنصات الوسيطة التي تخفي أرقام الهواتف وتبيع نفس طلب عرض السعر لـ 5 شركات منافسة، تعرض منصة ${brand} رقم هاتف وموقع ${company} بشكل مباشر وواضح بعمولة 0% على مشاريعكم.\n\nملاك الفلل والمطورون والاستشاريون يبحثون اليوم عبر الجوال في Google وشبكات التواصل ومحركات الذكاء الاصطناعي — شاهدوا الفيديو القصير (30 ثانية) أدناه للتعرف على آلية تصدر نتائج البحث في ${city}.\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    2: ({ brand, countryCode, city, company }) => ({
        heroBadge: `${brand.toUpperCase()} • عرض تقديمي كامل في دقيقة واحدة`,
        heroLine1: "استثمروا هدوء موسم الشتاء بذكاء",
        heroLine2: "لتصدّر مشاريع التكييف في عام 2027",
        subject: `دقيقة واحدة لتعزيز الظهور الرقمي لشركة ${company} في ${city} قبل موسم 2027`,
        body: `تحية طيبة،\n\nقبل انطلاق عقود ومشاريع العام الجديد، تمثل أشهر الشتاء المعتدلة أفضل فرصة لتجهيز قنوات استقطاب مشاريع التكييف المخفي (كونسيلد / دكت) وأنظمة التكييف المركزي VRF والأعمال الكهروميكانيكية MEP.\n\nعندما يبحث مالك فيلا أو مكتب استشاري عبر هاتفه في Google أو LinkedIn أو مساعدات الذكاء الاصطناعي، هل يظهر اسم ${company} في الصدارة داخل ${city}؟\n\nشاهدوا العرض الكامل (دقيقة واحدة باللغة العربية) أدناه لاكتشاف كيف تبني منصة ${brand} حضوركم المحلي مع ما يصل إلى 120 مقالاً تقنياً (SEO) وبدون أي عمولة.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    3: ({ brand, countryCode, city, company }) => ({
        heroBadge: `${brand.toUpperCase()} • تحية نهاية العام ومشاريع 2027`,
        heroLine1: "نتمنى لفريقكم ختام عام موفق",
        heroLine2: "وعاماً جديداً حافلاً بمشاريع التكييف الكبرى",
        subject: `تمنياتنا لفريق ${company} بعام 2027 حافل بمشاريع التكييف في ${city}`,
        body: `تحية طيبة،\n\nمع اقتراب نهاية العام، يسر فريقنا أن يتقدم إلى إدارة ومهندسي ${company} بأطيب التمنيات بعام 2027 مليء بالنجاح والمشاريع المربحة في أنظمة التكييف المخفي و VRF والأعمال الكهروميكانيكية ${arCountryLabel(countryCode)}.\n\nخبرتكم الميدانية وجودة تنفيذكم تستحق الظهور المباشر أمام العملاء. خصصوا 30 ثانية فقط لمشاهدة الفيديو القصير أدناه حول كيفية استقبال طلبات المشاريع مباشرة في ${city} بعمولة 0%.\n\nمع أطيب الأمنيات،\nفريق المستشارين في ${brand}`,
    }),
    4: ({ brand, city, company }) => ({
        heroBadge: `${brand.toUpperCase()} • اسم شركتكم وسمعتكم في الصدارة`,
        heroLine1: "جودة تنفيذكم الهندسي فريدة",
        heroLine2: "اجعلوا اسم شركتكم في الواجهة المباشرة",
        subject: `إبراز الهوية الهندسية لشركة ${company} مباشرة في ${city}`,
        body: `تحية طيبة،\n\nتبني كل شركة تكييف ومقاولات MEP سمعتها مشروعاً بعد مشروع، إلا أن منصات الوسطاء التقليدية تخفي اسم شركتكم خلف نماذج طلبات عامة.\n\nعلى منصة ${brand}، يتصدر اسم ${company} وشعاركم الرسمي وأرقام تواصلكم المباشرة نتائج البحث في ${city} عبر Google ومحركات الذكاء الاصطناعي، بعمولة 0%.\n\nشاهدوا العرض التوضيحي (دقيقة واحدة باللغة العربية) أدناه في الوقت المناسب لكم.\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    5: ({ brand, city, company }) => ({
        heroBadge: `الأسبوع الأخير من ديسمبر • قرار النمو يبدأ منكم`,
        heroLine1: "عام جديد، استراتيجية رقمية أقوى",
        heroLine2: "تواصل مباشر مع العملاء بدون وسطاء",
        subject: `قبل بداية العام الجديد: 30 ثانية لتطوير استراتيجية ${company} في ${city}`,
        body: `تحية طيبة،\n\nيمثل الأسبوع الأخير من شهر ديسمبر محطة مثالية لاتخاذ قرار استراتيجي لعام 2027: النمو الحقيقي لا يأتي من شراء طلبات مشتركة مع 5 منافسين، بل من امتلاك حضور رقمي مباشر لشركة ${company}.\n\nالظهور المباشر في كل مكان يبحث فيه العملاء عبر الجوال (Google وشبكات التواصل ومحركات الذكاء الاصطناعي) بعمولة 0% يمنحكم السيطرة الكاملة على مشاريعكم في ${city}.\n\nشاهدوا الملخص في 30 ثانية أدناه.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    6: ({ brand, countryCode, city, company }) => ({
        heroBadge: `استعداداً لعام 2027 • ابدأوا العام في المركز الأول محلياً`,
        heroLine1: "اختتموا العام بخطوة استراتيجية",
        heroLine2: "وابدأوا 2027 كمرجع التكييف المعتمد في مدينتكم",
        subject: `عشية العام الجديد: نتمنى لشركة ${company} موسماً استثنائياً في ${city}`,
        body: `تحية طيبة،\n\nعشية انطلاق عام 2027، يتمنى فريق ${brand} لشركة ${company} عاماً حافلاً بالعقود النوعية في أنظمة التكييف المخفي (كونسيلد / دكت) وأنظمة VRF والمشاريع التجارية والسكنية ${arCountryLabel(countryCode)}.\n\nخصصوا دقيقة واحدة لمشاهدة العرض الكامل أدناه وحجز موقعكم كخبير معتمد في ${city} بعمولة 0%.\n\nعام جديد موفق ومزدهر،\nفريق المستشارين في ${brand}`,
    }),
    7: ({ brand, city, company }) => ({
        heroBadge: `عام سعيد 2027 • استراتيجية نمو مباشر لشركات التكييف`,
        heroLine1: "عام ميلادي سعيد وموفق 2027",
        heroLine2: "استراتيجية جديدة بعمولة 0% وبدون وسطاء",
        subject: `عام سعيد 2027 لفريق ${company}! استراتيجية استقطاب مباشر في ${city}`,
        body: `عام سعيد وموفق 2027 لكافة فريق ${company}!\n\nشهر يناير هو الشهر الذي تضع فيه شركات التكييف و MEP الرائدة أساس نموها طوال العام: صفر عمولة، صفر طلبات مباعة لعدة منافسين، وحضور مباشر حيث يبحث ملاك العقارات والشركات في ${city}.\n\nشاهدوا الفيديو القصير (30 ثانية) أدناه لتفعيل ملف شركتكم المعتمد اليوم.\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    8: ({ brand, city, company }) => ({
        heroBadge: `شفافية كاملة 100% • عرض رقم الهاتف والموقع مباشرة`,
        heroLine1: "بدون إخفاء لأرقام التواصل",
        heroLine2: "العميل يتصل بفريقكم بشكل مباشر",
        subject: `رقم هاتف وموقع ${company} ظاهران مباشرة للعملاء في ${city}`,
        body: `تحية طيبة،\n\nأكثر ما يزعج شركات التكييف المحترفة هو المنصات التي تحجب أرقام هواتفها خلف وسطاء أو تحوّل المكالمات لفرض عمولات.\n\nعلى منصة ${brand}، يظهر رقم الهاتف الحقيقي والموقع الرسمي ونموذج طلب عرض السعر المباشر لشركة ${company} بوضوح تام لعملاء ${city} — مع عمولة 0%.\n\nشاهدوا العرض الكامل (دقيقة واحدة) أدناه للاطلاع على نموذج الصفحة الاحترافية.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    9: ({ brand, city, company }) => ({
        heroBadge: `عصر الجوال أولاً • GOOGLE و LINKEDIN و INSTAGRAM`,
        heroLine1: "جميع عملائكم يبحثون عبر الجوال",
        heroLine2: "كونوا حاضرين في كل قناة يبحثون فيها",
        subject: `Google وشبكات التواصل: ما مدى ظهور ${company} في ${city}؟`,
        body: `تحية طيبة،\n\nسواء كان المشروع تكييف فيلا سكنية بنظام مخفي (دكت) أو مشروع أبراج ومكاتب بنظام VRF، فإن أول خطوة يتخذها صانع القرار تبدأ من هاتفه الجوال عبر Google و LinkedIn و Instagram.\n\nأثناء انشغال فرقكم بالتنفيذ والتشغيل في المواقع، تتولى منصة ${brand} بناء هذا الحضور الرقمي المتكامل لشركة ${company} في ${city} بعمولة 0%.\n\nشاهدوا الفيديو القصير (30 ثانية) أدناه!\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    10: ({ brand, city, company }) => ({
        heroBadge: `ثورة البحث بالذكاء الاصطناعي • CHATGPT و PERPLEXITY و GOOGLE AI`,
        heroLine1: "العملاء يستشيرون الذكاء الاصطناعي اليوم",
        heroLine2: "هل يرشّح الذكاء الاصطناعي شركتكم في مدينتكم؟",
        subject: `عندما يسأل عميل ChatGPT عن أفضل شركة تكييف في ${city}، من يظهر؟`,
        body: `تحية طيبة،\n\nتغيّرت طريقة البحث خلال الأشهر الأخيرة بشكل جذري: ملاك الفلل والمطورون والمهندسون يسألون اليوم ChatGPT و Perplexity و Google AI مباشرة عن أفضل شركة لتنفيذ التكييف المخفي أو أنظمة VRF في ${city}.\n\nمحركات الذكاء الاصطناعي لا ترشّح إلا الشركات المعتمدة المدعومة بمحتوى تقني موثوق ومنظّم — وهو تماماً ما تبنيه منصة ${brand} لشركة ${company} بعمولة 0%.\n\nشاهدوا العرض الكامل (دقيقة واحدة) أدناه لتصدّر سوقكم المحلي.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    11: ({ brand, city, company }) => ({
        heroBadge: `محرك SEO محلي قوي • حتى 120 مقالاً تقنياً متخصصاً`,
        heroLine1: "ما يصل إلى 120 مقالاً محسّناً لـ GOOGLE",
        heroLine2: "مرتبطة مباشرة بملف شركتكم وتخصصاتكم",
        subject: `حتى 120 مقالاً تقنياً (SEO) في التكييف و VRF مرتبطة بشركة ${company}`,
        body: `تحية طيبة،\n\nتتقاضى وكالات التسويق التقليدية آلاف الدولارات شهرياً دون أن تدرك الفرق الهندسي بين التكييف المخفي (Concealed Ducted) وعزل مجاري الهواء SMACNA وأنظمة VRF عالية الكفاءة T3.\n\nعبر منصة ${brand}، تحصل ${company} على ما يصل إلى 120 مقالاً تقنياً محسّناً لمحركات البحث والذكاء الاصطناعي لاستقطاب الباحثين في ${city} — بعمولة 0% على كل عقد توقعونه.\n\nشاهدوا الفيديو القصير (30 ثانية) أدناه!\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    12: ({ brand, city, company }) => ({
        heroBadge: `الثقة والمصداقية الهندسية • شارة «خبير معتمد VERIFIED EXPERT»`,
        heroLine1: "احموا هوامش أرباحكم التجارية",
        heroLine2: "وتميزوا بوضوح عن العمالة غير المؤهلة",
        subject: `حماية هوامش ربح ${company} في ${city} عبر شارة الاعتماد الرسمي`,
        body: `تحية طيبة،\n\nأنتم تستثمرون في التراخيص الرسمية، الكوادر الهندسية والفنية المؤهلة، ومعدات التركيب والفحص المعتمدة — فلا ينبغي مقارنة عروضكم بعروض عشوائية منخفضة الجودة.\n\nتمنح شارة «خبير معتمد Verified Expert» على منصة ${brand} ثقة فورية لملاك العقارات والاستشاريين في كفاءة ${company} داخل ${city}، بعمولة 0%.\n\nشاهدوا العرض الكامل (دقيقة واحدة) أدناه.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    13: ({ brand, city, company }) => ({
        heroBadge: `تجهيز متكامل • بدون أي عبء إداري على فريقكم`,
        heroLine1: "أنتم تركزون على تنفيذ المشاريع",
        heroLine2: "ونحن نتولى بناء حضوركم الرقمي بالكامل",
        subject: `حضور رقمي متكامل لشركة ${company} في ${city} دون إضاعة وقتكم`,
        body: `تحية طيبة،\n\nيؤجل كثير من مديري شركات التكييف و MEP تطوير حضورهم الرقمي بسبب ضغط المشاريع اليومية. لذلك صممنا منصة ${brand} لتكون جاهزة وسلسة: إبراز تخصصات ${company} ومحتوى SEO المحلي في ${city} يتم إعداده باحترافية وبعمولة 0%.\n\nاكتشفوا السهولة والسرعة في فيديو 30 ثانية أدناه!\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    14: ({ brand, city, company }) => ({
        heroBadge: `الفلل الفاخرة والمشاريع التجارية • عقود التكييف المخفي و VRF`,
        heroLine1: "تكييف الفلل والقصور والأبراج التجارية",
        heroLine2: "استقطبوا المشاريع الأعلى قيمة بشكل مباشر",
        subject: `مشاريع الفلل (تكييف مخفي) والمباني التجارية (VRF) في ${city} — ${company}`,
        body: `تحية طيبة،\n\nالمشاريع الأعلى ربحية — من الفلل السكنية الحديثة المزودة بأنظمة تكييف مخفي وجريلات خطية، إلى المكاتب والمجمعات التجارية والفنادق بأنظمة VRF ووحدات المياه المبردة — يتم التخطيط لها واعتماد مقاوليها خلال هذه الفترة مع الملاك والاستشاريين.\n\nتربط منصة ${brand} شركة ${company} مباشرة بعملاء الأفراد والشركات B2B في ${city} بعمولة 0%.\n\nشاهدوا العرض الكامل (دقيقة واحدة) أدناه.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    15: ({ brand, city, company }) => ({
        heroBadge: `استراتيجية فبراير • تدفق مستمر للمشاريع طوال العام`,
        heroLine1: "نمو مستدام في عقود التكييف والصيانة",
        heroLine2: "بدون رسوم على كل طلب أو عمولات وساطة",
        subject: `بناء تدفق مستمر لمشاريع التكييف لشركة ${company} في ${city}`,
        body: `تحية طيبة،\n\nالانتظار حتى ذروة حرارة الصيف للتفكير في التسويق الرقمي يفوّت على شركات التكييف أهم عقود التأسيس والمشاريع الجديدة.\n\nبتثبيت حضور ${company} على Google ومحركات الذكاء الاصطناعي عبر ${brand} منذ بداية فبراير، تضمنون تدفقاً مستمراً لطلبات التكييف المخفي و VRF وعقود الصيانة السنوية في ${city} بعمولة 0%.\n\nشاهدوا الفيديو القصير (30 ثانية) أدناه!\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    16: ({ brand, city, company }) => ({
        heroBadge: `معدل تعاقد أعلى بـ 4 أضعاف • طلبات تواصل حصرية ومباشرة`,
        heroLine1: "عندما يختاركم العميل بالاسم مباشرة",
        heroLine2: "توقعون العقود دون حرب أسعار مع 5 منافسين",
        subject: `لماذا تحقق الطلبات المباشرة في ${city} معدل تعاقد أعلى بـ 4 أضعاف؟`,
        body: `تحية طيبة،\n\nعندما يتلقى العميل 5 اتصالات في نفس الساعة من منصة بيع طلبات، يتحول القرار إلى مضاربة على السعر الأرخص فقط. أما عندما يطّلع على الصفحة المعتمدة لشركة ${company} على ${brand} ويتواصل معكم مباشرة في ${city}، تكون الثقة قد بُنيت مسبقاً — وبعمولة 0%.\n\nشاهدوا الفرق بوضوح في عرض الدقيقة الواحدة أدناه.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    17: ({ brand, city, company }) => ({
        heroBadge: `التوقيت المثالي لنتائج SEO • تصدّروا البحث قبل مارس وأبريل`,
        heroLine1: "أرشفة GOOGLE والذكاء الاصطناعي تستغرق 3–4 أسابيع",
        heroLine2: "منتصف فبراير هو التوقيت الذهبي للانطلاق",
        subject: `تصدّر نتائج البحث في ${city} بحلول مارس: التوقيت الأمثل لشركة ${company}`,
        body: `تحية طيبة،\n\nنصيحة تقنية مهمة في محركات البحث: يستغرق Google ومحركات الذكاء الاصطناعي عادةً من 3 إلى 4 أسابيع لأرشفة الصفحات والمقالات المحلية الجديدة بكامل قوتها.\n\nتفعيل حساب ${company} على منصة ${brand} في منتصف فبراير يضعكم في صدارة نتائج البحث في ${city} مع بداية ارتفاع الطلب في مارس وأبريل — بعمولة 0%.\n\nشاهدوا الفيديو القصير (30 ثانية) أدناه!\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    18: ({ brand, city, company }) => ({
        heroBadge: `شبكة انتقائية معتمدة • عدد محدود من الشركات في كل مدينة`,
        heroLine1: "لسنا دليلاً عشوائياً مزدحماً",
        heroLine2: "رؤية حقيقية وطلبات نوعية لكل شريك معتمد",
        subject: `مقاعد محدودة للشركات المعتمدة في نطاق ${city} (${company})`,
        body: `تحية طيبة،\n\nالدليل الذي يضم مئات الشركات المتزاحمة في نفس المنطقة لا يحقق فائدة لأحد. لذلك تحدد منصة ${brand} عدد الشركات المعتمدة في كل مدينة بعناية، حتى تحصل ${company} في ${city} على طلبات مشاريع مباشرة وذات جدية عالية بعمولة 0%.\n\nشاهدوا العرض الكامل (دقيقة واحدة) أدناه واحجزوا مقعد شركتكم عبر الإنترنت.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    19: ({ brand, city, company }) => ({
        heroBadge: `أسبوعان قبل مارس • انطلاق موسم ذروة التبريد والتكييف`,
        heroLine1: "موسم المشاريع الصيفية يبدأ خلال أسبوعين",
        heroLine2: "تأكدوا من ظهور شركتكم أولاً أمام العملاء",
        subject: `أسبوعان على شهر مارس: هل ${company} في صدارة البحث في ${city}؟`,
        body: `تحية طيبة،\n\nيفصلنا أسبوعان فقط عن شهر مارس — وبمجرد أن تبدأ ذروة مشاريع التكييف والتركيبات، لا يتبقى أي وقت إضافي للعمل على التسويق والظهور الرقمي.\n\nخصصوا 30 ثانية الآن لمشاهدة كيف تثبّت منصة ${brand} حضور ${company} في Google والذكاء الاصطناعي داخل ${city} بعمولة 0%.\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    20: ({ brand, city, company }) => ({
        heroBadge: `منظومة B2C + B2B متكاملة • ملاك الفلل، المطورون واستشاريو MEP`,
        heroLine1: "ملاك العقارات والمكاتب الاستشارية الهندسية",
        heroLine2: "في منصة واحدة متخصصة في أنظمة التكييف",
        subject: `ربط ${company} مباشرة بملاك العقارات والمكاتب الاستشارية في ${city}`,
        body: `تحية طيبة،\n\nما يميز منصة ${brand} هو جمعها في مكان واحد بين ملاك الفلل والعقارات السكنية وبين صناع القرار في قطاع الأعمال (المطورين العقاريين، المهندسين المعماريين، واستشاريي MEP) الباحثين عن مقاولي تكييف مخفي و VRF موثوقين في ${city}.\n\nشاهدوا العرض الشامل (دقيقة واحدة) أدناه — تواصل مباشر 100% وعمولة 0%.\n\nمع خالص التحية،\nفريق المستشارين في ${brand}`,
    }),
    21: ({ brand, city, company }) => ({
        heroBadge: `الأسبوع الأخير من فبراير • ختام مرحلة التسجيل الشتوية`,
        heroLine1: "تُختتم مرحلة الإعداد الشتوية هذا الأسبوع",
        heroLine2: "تحققوا من توفر نطاق مدينتكم الآن",
        subject: `الأسبوع الأخير من فبراير: تثبيت نطاق ${city} لشركة ${company}`,
        body: `تحية طيبة،\n\nوصلنا إلى الأسبوع الأخير من شهر فبراير — واعتباراً من الأسبوع القادم في مارس يتركز كامل جهد فريقنا على توجيه طلبات موسم الربيع والصيف للشركات المعتمدة المسجلة على المنصة.\n\nإذا رغبتم في تثبيت موقع ${company} كمرجع معتمد للتكييف في ${city} بعمولة 0%، شاهدوا فيديو الـ 30 ثانية أدناه وسجلوا مباشرة عبر الإنترنت.\n\nمع خالص التقدير،\nفريق المستشارين في ${brand}`,
    }),
    22: ({ brand, countryCode, city, company }) => ({
        heroBadge: `ختام سلسلة الشتاء • نتمنى لكم موسماً قياسياً في 2027`,
        heroLine1: "جاهزون لموسم الربيع والصيف 2027",
        heroLine2: "0% عمولة • نمو مباشر لشركات التكييف و MEP",
        subject: `[رسالة ختام الشتاء] نتمنى لشركة ${company} موسماً حافلاً بالمشاريع في ${city}!`,
        body: `تحية طيبة،\n\nمع ختام شهر فبراير وانطلاق موسم النشاط القادم، نختتم بهذه الرسالة سلسلتنا التعريفية الشتوية، متمنين لإدارة وفريق ${company} موسماً حافلاً بالمشاريع الناجحة والمربحة في ${city} وكافة أنحاء المنطقة ${arCountryLabel(countryCode)}!\n\nمتى ما رغبتم في تفعيل ملفكم كخبير تكييف معتمد بعمولة 0% ومع ما يصل إلى 120 مقالاً تقنياً (SEO)، يبقى عرض الدقيقة الواحدة وبوابة التسجيل متاحين لكم أدناه.\n\nمع أطيب التمنيات بالتوفيق والنجاح،\nفريق المستشارين في ${brand}`,
    }),
};

export interface GeneratedProgramTemplateItem {
    id: string;
    stepNum: number;
    countryCode: string;
    countryLabelFr: string;
    flag: string;
    lang: string;
    languageLabel: string;
    brandName: string;
    waveKey: PeriodKey;
    isoDate: string;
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

export function buildAll220ProgramMetadata(): GeneratedProgramTemplateItem[] {
    const all: GeneratedProgramTemplateItem[] = [];

    for (const m of TEN_MARKETS) {
        const langLabel =
            m.lang === "fr"
                ? `Français — ${m.countryLabelFr} (${m.brandName})`
                : m.lang === "en"
                ? `English — ${m.countryLabelFr} (${m.brandName}/en)`
                : m.lang === "de"
                ? `Deutsch — ${m.countryLabelFr} (${m.brandName}/de)`
                : m.lang === "es"
                ? `Español — ${m.countryLabelFr} (${m.brandName}/es)`
                : m.lang === "it"
                ? `Italiano — ${m.countryLabelFr} (${m.brandName}/it)`
                : m.lang === "ar"
                ? `العربية — ${m.countryLabelFr} (${m.brandName}/ar)`
                : `Suomi — ${m.countryLabelFr} (${m.brandName}/fi)`;

        for (const step of TWENTY_TWO_STEPS) {
            const copyGen =
                m.lang === "ar"
                    ? AR_STEPS_BY_NUM[step.stepNum]
                    : step.copyByLang[m.lang];
            const generated = copyGen({
                brand: m.brandName,
                countryCode: m.countryCode,
                city: m.sampleCity,
                company: m.sampleCompany,
            });
            const cleanSubject = smoothGenericSectorGrammar(generated.subject, m.lang);
            const cleanBody = smoothGenericSectorGrammar(generated.body, m.lang);

            all.push({
                id: `${m.countryCode.toLowerCase()}_s${String(step.stepNum).padStart(2, "0")}`,
                stepNum: step.stepNum,
                countryCode: m.countryCode,
                countryLabelFr: m.countryLabelFr,
                flag: m.flag,
                lang: m.lang,
                languageLabel: langLabel,
                brandName: m.brandName,
                waveKey: step.periodKey,
                isoDate: step.isoDate,
                scheduledDate: `${step.dateLabelFr} • ${m.sendHourLabel}`,
                phaseBadge: `${step.phaseLabelFr} — ${m.countryLabelFr}`,
                recipientPoolCount: m.recipientPoolCount,
                defaultVideo: step.defaultVideo,
                heroBadge: generated.heroBadge,
                heroLine1: generated.heroLine1,
                heroLine2: generated.heroLine2,
                subject: cleanSubject,
                body: cleanBody,
                frenchMirror:
                    m.lang === "fr"
                        ? null
                        : `[${m.flag} ${m.countryLabelFr} — Envoi #${step.stepNum}/22 (${step.dateLabelFr})] ${step.frenchSummaryAngle} | Objet traduit : « ${cleanSubject} »`,
            });
        }
    }

    return all;
}

/**
 * Renders a personalized Subject + Body for a real recipient at send time:
 * - Subject NEVER locks onto a fixed city/region (always uses national/sector-wide wording).
 * - Body injects the recipient's real city ONLY if present in DB; otherwise cleanly falls back to generic sector wording (never a fake sample city like Lyon).
 */
export function renderPersonalizedProgramStep(params: {
    countryCode: string;
    stepNum: number;
    companyName?: string | null;
    cityName?: string | null;
}): { subject: string; body: string } | null {
    const m = TEN_MARKETS.find((x) => x.countryCode === params.countryCode);
    const step = TWENTY_TWO_STEPS.find((s) => s.stepNum === params.stepNum);
    if (!m || !step) return null;

    const copyGen =
        m.lang === "ar"
            ? AR_STEPS_BY_NUM[step.stepNum]
            : step.copyByLang[m.lang];
    const trimmedComp = (params.companyName || "").trim();
    const shortCompForSubject =
        trimmedComp && trimmedComp.length <= 42 ? trimmedComp : m.sampleCompany;
    const compForBody =
        trimmedComp && trimmedComp.length <= 68 ? trimmedComp : m.sampleCompany;
    const trimmedCity = (params.cityName || "").trim();

    // Subject is ALWAYS national/sector-neutral (never tied to a single city/region)
    const subjectGenerated = copyGen({
        brand: m.brandName,
        countryCode: m.countryCode,
        city: m.sampleCity,
        company: shortCompForSubject,
    });

    // Body uses real recipient city if present in DB, or generic sector wording if missing
    const bodyGenerated = copyGen({
        brand: m.brandName,
        countryCode: m.countryCode,
        city: trimmedCity || m.sampleCity,
        company: compForBody,
    });

    return {
        subject: smoothGenericSectorGrammar(subjectGenerated.subject, m.lang),
        body: smoothGenericSectorGrammar(bodyGenerated.body, m.lang),
    };
}
