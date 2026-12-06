import { NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { ensureAiSalesSeeded, resolveStrictBrandIdentity } from "@/lib/ai-sales/market-playbooks";

export const dynamic = "force-dynamic";

function renderCharterEmailHtml(params: {
    countryCode: string;
    lang: string;
    bodyText: string;
    useShort30s: boolean;
    srcTag: string;
}): { html: string; landingUrl: string; trackedUrl: string; brandName: string } {
    const id = resolveStrictBrandIdentity(params.countryCode, params.lang);
    const landingUrl = params.useShort30s ? id.shortVideoSiteUrl : id.fullVideoSiteUrl;
    const videoCtaLabel = params.useShort30s ? id.shortCtaLabel : id.fullCtaLabel;
    const trackedUrl = `https://www.gainable.fr/api/ai-sales/video-click?src=${encodeURIComponent(params.srcTag)}&dest=${encodeURIComponent(landingUrl)}`;
    const unsubscribeUrl = "https://www.gainable.fr/api/desinscription?email=exemple@entreprise-cvc.com";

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

    const html = `<!DOCTYPE html>
<html lang="${params.lang}" dir="${params.lang === "ar" ? "rtl" : "ltr"}">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:Arial,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1F2D3D;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F1F5F9;padding:24px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:10px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
          <tr>
            <td align="center" style="padding:22px 24px;background:#FFFFFF;border-bottom:3px solid #D59B2B;">
              <a href="${trackedUrl}" target="_blank" style="text-decoration:none;display:inline-block;">
                <img src="${id.logoUrl}" alt="${id.brandName}" width="185" style="display:block;border:0;max-width:185px;height:auto;" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px;text-align:${params.lang === "ar" ? "right" : "left"};">
              ${paragraphsHtml}

              <div style="margin:24px 0;border:2px solid #E2E8F0;border-radius:12px;overflow:hidden;background:#1F2D3D;text-align:center;box-shadow:0 8px 20px rgba(31,45,61,0.12);">
                <a href="${trackedUrl}" target="_blank" style="text-decoration:none;display:block;">
                  <img src="${id.posterUrl}" alt="${videoCtaLabel}" width="540" style="width:100%;max-width:540px;height:auto;display:block;border:0;" />
                  <div style="padding:13px 16px;background:#1F2D3D;color:#FFFFFF;font-weight:700;font-size:14px;border-top:2px solid #D59B2B;">
                    <span style="color:#D59B2B;">${videoCtaLabel}</span>
                  </div>
                </a>
              </div>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;">
                <tr>
                  <td align="center">
                    <a href="${trackedUrl}" target="_blank" style="display:inline-block;padding:14px 26px;background-color:#D59B2B;color:#FFFFFF;font-weight:700;font-size:15px;text-decoration:none;border-radius:6px;">
                      ${id.primaryButtonLabel}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;background-color:#1F2D3D;color:#FFFFFF;text-align:center;font-size:12px;line-height:1.6;">
              <p style="margin:0 0 6px 0;color:#FFFFFF;font-weight:700;font-size:13px;">${id.brandName}</p>
              <p style="margin:0 0 10px 0;color:#CBD5E1;">${id.footerTagline}</p>
              <p style="margin:0;color:#94A3B8;font-size:11px;">
                EXCEED DIGITAL SAS • <a href="${id.siteUrl}" style="color:#D59B2B;text-decoration:none;">${id.siteUrl}</a> •
                <a href="${unsubscribeUrl}" style="color:#CBD5E1;text-decoration:underline;">${id.unsubscribeLabel}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    return { html, landingUrl, trackedUrl, brandName: id.brandName };
}

const RAW_PROGRAM = [
    {
        id: "fr_dec_fetes",
        countryCode: "FR",
        flag: "🇫🇷",
        lang: "fr",
        languageLabel: "Français (Gainable.fr)",
        scheduledDate: "Mardi 15 Décembre & Mardi 22 Décembre • 08h45",
        phaseBadge: "Décembre — Bonnes Fêtes & Mois Calmes CVC",
        defaultVideo: "short" as const,
        subject: "Bonnes fêtes à l'équipe {{Nom_Societe}} & vos chantiers sur {{Ville}}",
        body: `Bonjour,\n\nAvant que l'année ne se termine, toute notre équipe tenait à vous souhaiter d'excellentes fêtes de fin d'année ainsi qu'une nouvelle année remplie de beaux chantiers en gainable, VRV et multi-split sur {{Ville}}.\n\nDécembre et janvier sont souvent des mois un peu plus calmes en installation clim, et c'est justement le seul moment où l'on a enfin quelques minutes pour lever la tête du guidon. Aujourd'hui, particuliers, architectes et pros cherchent tout sur leur téléphone : Google, Facebook, Instagram, LinkedIn et même désormais les agents IA qui recommandent directement les entreprises les mieux référencées.\n\nVotre savoir-faire technique sur le terrain est unique, et nous sommes là pour vous conseiller afin d'en faire la référence n°1 sur {{Ville}} avec 0 % de commission sur vos devis.\n\nAvez-vous 5 minutes d'ici les fêtes pour qu'on fasse le point en toute simplicité sur votre visibilité autour de {{Ville}} ?\n\nTrès belles fêtes de fin d'année,\nL'équipe Conseil Gainable.fr`,
        frenchMirror: null,
    },
    {
        id: "fr_jan_strategie",
        countryCode: "FR",
        flag: "🇫🇷",
        lang: "fr",
        languageLabel: "Français (Gainable.fr)",
        scheduledDate: "Mardi 05 Janvier & Vendredi 08 Janvier • 08h45",
        phaseBadge: "Janvier — Nouvelle Année, Nouvelle Stratégie",
        defaultVideo: "presentation" as const,
        subject: "Nouvelle année, nouvelle stratégie CVC sur {{Ville}} — {{Nom_Societe}}",
        body: `Bonjour et meilleurs vœux de réussite et de beaux chantiers pour cette nouvelle année !\n\nChaque début d'année, il y a deux types d'installateurs CVC : ceux qui attendent que le téléphone recommence à sonner au printemps, et ceux qui décident que le changement vient d'eux, pas de quelqu'un d'autre. Votre entreprise {{Nom_Societe}} a sa propre exigence terrain en climatisation gainable, split et PAC : personne d'autre ne la mettra en valeur à votre place.\n\nNouvelle année, nouvelle stratégie : sans payer un centime de commission ni acheter des leads revendus à 5 concurrents, Gainable.fr positionne votre vitrine vérifiée et vos réalisations partout où vos clients vous cherchent sur leur téléphone (Google et moteurs IA). Nous sommes là pour vous accompagner pas à pas pendant cette période calme d'hiver.\n\nSouhaitez-vous qu'on échange quelques minutes cette semaine pour bloquer le secteur de {{Ville}} pour cette nouvelle année ?\n\nL'équipe Conseil Gainable.fr`,
        frenchMirror: null,
    },
    {
        id: "fr_jan_ia_mobile",
        countryCode: "FR",
        flag: "🇫🇷",
        lang: "fr",
        languageLabel: "Français (Gainable.fr)",
        scheduledDate: "Mardi 12 Janvier & Mardi 19 Janvier • 08h45",
        phaseBadge: "Mi-Janvier — Smartphone, Réseaux & Agents IA",
        defaultVideo: "short" as const,
        subject: "Google, réseaux & IA : qui sort en n°1 en clim sur {{Ville}} ?",
        body: `Bonjour,\n\nLe comportement des clients a changé à une vitesse folle : qu'il s'agisse d'une villa en gainable Airzone, d'un remplacement multi-split ou d'un plateau tertiaire en VRV, tout démarre sur un téléphone portable — sur Google, Facebook, Instagram, LinkedIn, et désormais via les agents IA à qui les clients demandent directement "Quel est le meilleur climaticien à {{Ville}} ?".\n\nQuand on gère ses chantiers et ses mises en service, impossible d'être partout tout seul. C'est notre rôle de vous conseiller et de propulser {{Nom_Societe}} comme LA référence vérifiée sur {{Ville}}, avec jusqu'à 120 articles SEO dédiés à votre activité et toujours 0 % de commission sur vos travaux.\n\nProfite-t-on du calme de janvier pour regarder ensemble comment positionner {{Nom_Societe}} en tête sur {{Ville}} ?\n\nL'équipe Conseil Gainable.fr`,
        frenchMirror: null,
    },
    {
        id: "fr_fev_printemps",
        countryCode: "FR",
        flag: "🇫🇷",
        lang: "fr",
        languageLabel: "Français (Gainable.fr)",
        scheduledDate: "Mardi 02 Février → Jeudi 25 Février • 08h45",
        phaseBadge: "Février — Verrouiller son secteur avant le Printemps",
        defaultVideo: "presentation" as const,
        subject: "Anticiper vos chantiers gainable & PAC du printemps sur {{Ville}}",
        body: `Bonjour,\n\nFévrier est le moment stratégique idéal en génie climatique : dans quelques semaines, les premières demandes de devis en climatisation gainable, splits et PAC vont repartir, et vous n'aurez plus une minute à consacrer à votre communication.\n\nCeux qui raflent les plus beaux chantiers en direct (sans subir les baisses d'activité ni brader leurs marges face à 5 concurrents) sont ceux qui ont verrouillé leur visibilité Google et IA dès février. Votre savoir-faire est unique sur {{Ville}} : faisons-en la référence locale incontournable avant le coup de feu de mars.\n\nDois-je réserver le secteur de {{Ville}} pour {{Nom_Societe}} avant la clôture des inscriptions d'hiver ?\n\nL'équipe Conseil Gainable.fr`,
        frenchMirror: null,
    },
    {
        id: "ch_gainable",
        countryCode: "CH",
        flag: "🇨🇭",
        lang: "fr",
        languageLabel: "Français Suisse (Gainable.ch)",
        scheduledDate: "Jeudi 17 Décembre, Mardi 05 Janvier & Mardi 02 Février • 09h00",
        phaseBadge: "Suisse — Charte Gainable.ch (0% commission)",
        defaultVideo: "short" as const,
        subject: "Belles fêtes, nouvelle stratégie CVC & chantiers sur {{Ville}} — Gainable.ch",
        body: `Bonjour,\n\nEn cette période de fin et de début d'année, toute notre équipe vous souhaite de très belles fêtes ainsi qu'une année riche en beaux projets CVC, climatisation gainable, VRV et pompes à chaleur sur {{Ville}}.\n\nCes mois d'hiver plus calmes offrent le recul idéal pour préparer la suite : votre savoir-faire technique est unique, et la décision de passer un cap ne dépend que de vous. Aujourd'hui en Suisse, propriétaires, régies et architectes cherchent tout sur smartphone — sur Google, LinkedIn, les réseaux sociaux et désormais via les agents IA. Il faut être visible partout, et nous sommes là pour vous conseiller.\n\nSur Gainable.ch, {{Nom_Societe}} devient l'entreprise vérifiée de référence dans votre canton avec 0 % de commission sur vos soumissions et un contact 100 % direct.\n\nProfitons-nous de cette période plus calme pour positionner {{Nom_Societe}} en référence sur {{Ville}} ?\n\nL'équipe Conseil Gainable.ch`,
        frenchMirror: null,
    },
    {
        id: "be_gainable",
        countryCode: "BE",
        flag: "🇧🇪",
        lang: "fr",
        languageLabel: "Français Belgique (Gainable.be)",
        scheduledDate: "Jeudi 17 Décembre, Mardi 05 Janvier & Mardi 02 Février • 09h00",
        phaseBadge: "Belgique — Charte Gainable.be (HVAC & PAC)",
        defaultVideo: "short" as const,
        subject: "Bonnes fêtes & nouvelle stratégie HVAC sans commission sur {{Ville}}",
        body: `Bonjour,\n\nNous vous souhaitons d'excellentes fêtes et une nouvelle année pleine de beaux chantiers en climatisation gainable, systèmes VRV, multi-splits et pompes à chaleur sur {{Ville}} !\n\nL'hiver est souvent plus calme côté airco et installation HVAC, ce qui laisse enfin le temps de préparer sa stratégie : votre expertise terrain est unique et le changement vient de vous, pas de quelqu'un d'autre. Alors que particuliers et pros passent leur journée sur smartphone (Google, Facebook, Instagram, LinkedIn et maintenant les agents IA), il est devenu indispensable d'être visible partout.\n\nNotre rôle sur Gainable.be est de vous conseiller et de faire de {{Nom_Societe}} la référence HVAC vérifiée sur {{Ville}}, avec 0 % de commission et zéro revente de devis à 5 concurrents.\n\nAvez-vous quelques minutes cette semaine pour voir comment sécuriser votre zone autour de {{Ville}} avant le printemps ?\n\nL'équipe Conseil Gainable.be`,
        frenchMirror: null,
    },
    {
        id: "de_ducted",
        countryCode: "DE",
        flag: "🇩🇪",
        lang: "de",
        languageLabel: "Deutsch (DuctedExpert.com/de)",
        scheduledDate: "Dès Mardi 08/12 puis 15/12, 05/01, 19/01 & 09/02 • 09h00",
        phaseBadge: "Allemagne — DuctedExpert.com (Klimatechnik & Wärmepumpen)",
        defaultVideo: "short" as const,
        subject: "Frohe Festtage & neue Strategie für volle Auftragsbücher in {{Ville}}",
        body: `Sehr geehrte Damen und Herren,\n\nwir wünschen Ihnen und Ihrem Team von {{Nom_Societe}} frohe Festtage und ein erfolgreiches neues Jahr voller spannender Projekte im Bereich Kanal-Klimaanlagen, VRF/VRV-Systeme, Multi-Split und Wärmepumpen!\n\nDie ruhigeren Wintermonate bis Ende Februar sind der ideale Zeitpunkt für die Weichenstellung: Ihr handwerkliches Know-how ist einzigartig, und Veränderung beginnt immer bei der eigenen Strategie. Heute suchen Privat- und Gewerbekunden überall auf dem Smartphone — über Google, Facebook, Instagram, LinkedIn und zunehmend über KI-Assistenten. Wir stehen Ihnen beratend zur Seite, damit Sie überall dort präsent sind, ohne Zeit auf der Baustelle zu verlieren.\n\nMit DuctedExpert.com werden Sie zum geprüften Referenzbetrieb in {{Ville}} — mit 0 % Provision und 100 % direkten Kundenanfragen.\n\nWollen wir die ruhigere Winterphase nutzen, um {{Nom_Societe}} als Nr. 1 in {{Ville}} aufzustellen?\n\nMit freundlichen Grüßen\nIhr Beratungsteam von DuctedExpert.com`,
        frenchMirror:
            "Objet : Bonnes fêtes & nouvelle stratégie pour remplir votre carnet de commandes à {{Ville}} — Vœux de belles fêtes et de projets Kanal-Klimaanlagen (gainable), VRF/VRV, multi-split et pompes à chaleur. Profiter des mois calmes jusqu'à fin février : votre savoir-faire est unique, le changement part de vous. Omniprésence mobile (Google, FB, Insta, LinkedIn & assistants IA) gérée avec notre conseil à 0 % de commission sur DuctedExpert.com/de.",
    },
    {
        id: "fi_ducted",
        countryCode: "FI",
        flag: "🇫🇮",
        lang: "fi",
        languageLabel: "Suomi / Finnois (DuctedExpert.com/fi)",
        scheduledDate: "Dès Mardi 08/12 puis 15/12, 05/01, 19/01 & 09/02 • 09h00",
        phaseBadge: "Finlande — DuctedExpert.com (LVI, ILP & Kanavoitu)",
        defaultVideo: "short" as const,
        subject: "Hyvää juhlakautta & uusi strategia LVI-urakoihin alueella {{Ville}}",
        body: `Hei,\n\nToivotamme koko {{Nom_Societe}} -tiimille hyvää juhlakautta ja menestyksekästä uutta vuotta täynnä kannattavia ilmalämpöpumppu-, VILP-, multi-split-, VRF- ja kanavoidun ilmastoinnin urakoita!\n\nRauhallisemmat talvikuukaudet helmikuun loppuun asti ovat paras hetki rakentaa uutta strategiaa: teidän ammattitaitonne on ainutlaatuista, ja muutos lähtee omasta päätöksestä. Nykyään asiakkaat etsivät tekijän puhelimella — Googlessa, Facebookissa, Instagramissa, LinkedInissä ja yhä useammin tekoälyhakujen kautta. Olemme täällä neuvomassa ja hoitamassa näkyvyyden puolestanne.\n\nDuctedExpert.com nostaa yrityksenne alueen {{Ville}} ykkösreferenssiksi täysin 0 % komissiolla ilman jaettuja liidejä.\n\nHyödynnetäänkö talven rauhallisempi hetki ja varmistetaan {{Nom_Societe}} -yritykselle alueen {{Ville}} kärkipaikka ennen kevättä?\n\nYstävällisin terveisin,\nDuctedExpert.com Neuvontatiimi`,
        frenchMirror:
            "Objet : Bonnes fêtes & nouvelle stratégie chantiers LVI sur {{Ville}} — Vœux de belles fêtes et chantiers PAC air-air (ILP), air-eau (VILP), multi-split, VRF et clim gainable. Profiter des mois calmes d'hiver jusqu'à fin février pour être visible sur téléphone, Google, réseaux sociaux et IA avec notre accompagnement conseil à 0 % de commission sur DuctedExpert.com/fi.",
    },
    {
        id: "es_ducted",
        countryCode: "ES",
        flag: "🇪🇸",
        lang: "es",
        languageLabel: "Español (DuctedExpert.com/es)",
        scheduledDate: "Dès Mardi 08/12 puis 15/12, 05/01, 19/01 & 09/02 • 10h00",
        phaseBadge: "Espagne — DuctedExpert.com (Conductos, VRV & Aerotermia)",
        defaultVideo: "short" as const,
        subject: "Felices fiestas y nueva estrategia de obras HVAC en {{Ville}}",
        body: `Hola,\n\nTodo nuestro equipo os desea unas felices fiestas y un nuevo año lleno de grandes instalaciones de climatización por conductos, sistemas VRV/VRF, multi-split y aerotermia en {{Ville}}.\n\nLos meses más tranquilos de invierno hasta finales de febrero son el momento perfecto para parar un minuto y planificar: vuestro oficio y experiencia son únicos, y el cambio empieza por vosotros mismos. Hoy particulares, arquitectos y empresas lo buscan todo desde el móvil — en Google, Facebook, Instagram, LinkedIn y ahora también en los agentes de Inteligencia Artificial. Hay que estar en todas partes, y estamos aquí para asesoraros.\n\nCon DuctedExpert.com convertimos a {{Nom_Societe}} en el instalador verificado de referencia en {{Ville}}, con 0 % de comisión y contactos 100 % directos.\n\n¿Aprovechamos estas semanas más tranquilas para posicionar a {{Nom_Societe}} como referente en {{Ville}} antes de primavera?\n\nUn cordial saludo,\nEquipo Asesor de DuctedExpert.com`,
        frenchMirror:
            "Objet : Joyeuses fêtes et nouvelle stratégie chantiers CVC à {{Ville}} — Vœux de belles fêtes et installations en gainable (conductos), VRV/VRF, multi-split et aérothermie. Profiter des semaines calmes jusqu'à fin février : votre métier est unique, le changement part de vous. Visibilité mobile, Google, réseaux et agents IA à 0 % de commission sur DuctedExpert.com/es.",
    },
    {
        id: "en_ducted",
        countryCode: "GB",
        flag: "🇬🇧",
        lang: "en",
        languageLabel: "English — UK / USA / Canada (DuctedExpert.com/en)",
        scheduledDate: "Dès Mardi 08/12 puis 15/12, 05/01, 19/01 & 09/02 • 09h30",
        phaseBadge: "Anglais (UK / US / CA) — DuctedExpert.com (Ducted AC & VRF)",
        defaultVideo: "short" as const,
        subject: "Happy Holidays & a new HVAC growth strategy for {{Ville}}",
        body: `Hi there,\n\nWishing you and the entire team at {{Nom_Societe}} happy holidays and a prosperous New Year packed with high-margin concealed ducted AC, VRF/VRV, multi-split, and heat pump installations!\n\nThe quieter winter months through late February are the best window to step back and plan ahead: what makes your craftsmanship unique comes from you, and real change starts with a new strategy for the new year. Today, homeowners, builders, and facility managers search everywhere on their phones — Google, Facebook, Instagram, LinkedIn, and now AI search assistants. You need to be visible everywhere, and we are here to advise and handle that visibility for you.\n\nDuctedExpert.com positions {{Nom_Societe}} as the go-to verified HVAC reference in {{Ville}} with 0% commission and zero shared leads.\n\nShall we use this calmer winter window to lock in {{Ville}} for {{Nom_Societe}} ahead of the spring rush?\n\nWarm regards,\nThe DuctedExpert.com Advisory Team`,
        frenchMirror:
            "Objet : Bonnes fêtes & nouvelle stratégie de croissance HVAC sur {{Ville}} — Vœux de belles fêtes et chantiers à forte marge en clim gainable, VRF/VRV, multi-split et PAC. Profiter de la fenêtre calme jusqu'à fin février pour être visible sur mobile, Google, Facebook, Insta, LinkedIn et assistants IA à 0 % de commission sur DuctedExpert.com/en.",
    },
    {
        id: "it_ducted",
        countryCode: "IT",
        flag: "🇮🇹",
        lang: "it",
        languageLabel: "Italiano (DuctedExpert.com/it)",
        scheduledDate: "Dès Mardi 08/12 puis 15/12, 05/01, 19/01 & 09/02 • 09h30",
        phaseBadge: "Italie — DuctedExpert.com (Canalizzato, VRV & Pompe di Calore)",
        defaultVideo: "short" as const,
        subject: "Buone feste e nuova strategia impianti HVAC a {{Ville}}",
        body: `Buongiorno,\n\nAuguriamo a Lei e a tutto il team di {{Nom_Societe}} buone feste e un nuovo anno ricco di ottimi cantieri in climatizzazione canalizzata, sistemi VRV/VRF, multi-split e pompe di calore a {{Ville}}!\n\nI mesi invernali più tranquilli fino a fine febbraio sono il momento ideale per pianificare: la Vostra competenza tecnica è unica e il vero cambiamento parte da una nuova strategia. Oggi privati e professionisti cercano tutto dallo smartphone — su Google, Facebook, Instagram, LinkedIn e ora anche tramite gli agenti IA. Bisogna essere presenti ovunque, e noi siamo qui per consigliarVi.\n\nCon DuctedExpert.com diventate il punto di riferimento verificato a {{Ville}} con 0% di commissioni e richieste 100% dirette.\n\nApprofittiamo di questo periodo più calmo per posizionare {{Nom_Societe}} al primo posto su {{Ville}} prima della primavera?\n\nCordiali saluti,\nIl Team Consulenza DuctedExpert.com`,
        frenchMirror:
            "Objet : Bonnes fêtes et nouvelle stratégie chantiers HVAC à {{Ville}} — Vœux de bonnes fêtes et beaux chantiers en clim gainable (canalizzata), VRV/VRF, multi-split et PAC. Profiter du calme hivernal jusqu'à fin février pour être partout sur smartphone, Google, réseaux sociaux et agents IA à 0 % de commission sur DuctedExpert.com/it.",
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

        const templates = RAW_PROGRAM.map((tpl) => {
            const sampleBody = tpl.body
                .replace(/\{\{Nom_Societe\}\}/g, "Clim & Confort Pro")
                .replace(/\{\{Ville\}\}/g, tpl.countryCode === "CH" ? "Lausanne" : tpl.countryCode === "BE" ? "Liège" : tpl.countryCode === "DE" ? "München" : tpl.countryCode === "FI" ? "Helsinki" : tpl.countryCode === "ES" ? "Madrid" : tpl.countryCode === "GB" ? "Manchester" : tpl.countryCode === "IT" ? "Milano" : "Lyon");

            const shortRender = renderCharterEmailHtml({
                countryCode: tpl.countryCode,
                lang: tpl.lang,
                bodyText: sampleBody,
                useShort30s: true,
                srcTag: `${tpl.id}_short`,
            });
            const fullRender = renderCharterEmailHtml({
                countryCode: tpl.countryCode,
                lang: tpl.lang,
                bodyText: sampleBody,
                useShort30s: false,
                srcTag: `${tpl.id}_1min`,
            });

            const templateClicks =
                (clicksBySrc[`${tpl.id}_short`] || 0) + (clicksBySrc[`${tpl.id}_1min`] || 0);

            return {
                ...tpl,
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
