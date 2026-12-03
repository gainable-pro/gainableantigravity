import dns from "dns/promises";
import fs from "fs";
import path from "path";
import * as cheerio from "cheerio";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";

export interface RawDiscoveredCompany {
    name: string;
    sirenOrRegNum?: string | null;
    managerName?: string | null;
    managerRole?: string | null;
    email?: string | null;
    phone?: string | null;
    websiteUrl?: string | null;
    facebookPageUrl?: string | null;
    googlePlaceId?: string | null;
    sourceCvcBaseId?: string | null;
    countryCode: string;
    city?: string | null;
    postalCode?: string | null;
    departmentOrRegion?: string | null;
    address?: string | null;
    googleRating?: number | null;
    googleReviewsCount?: number | null;
    discoveredVia: string;
}

export interface AuditedCompanyResult {
    email: string | null;
    emailVerified: boolean;
    hasWebsite: boolean;
    hasFacebookOnly: boolean;
    facebookPageUrl: string | null;
    mobileSpeedScore: number | null;
    installedBrands: string[];
    certifications: string[];
    seoAudit: {
        ssl: boolean;
        responseTimeMs: number | null;
        hasMobileViewport: boolean;
        titleTag: string | null;
        h1Tag: string | null;
        mentionsCityInTitle: boolean;
    };
    evidences: Array<{
        label: string;
        value: string;
        sourceUrl: string;
        agentCode: string;
        verifiedAt: string;
    }>;
    sanitizedSnippet: string;
}

const KNOWN_HVAC_BRANDS = [
    "Daikin",
    "Mitsubishi",
    "Atlantic",
    "Toshiba",
    "Hitachi",
    "Panasonic",
    "Airzone",
    "Heiwa",
    "LG",
    "Fujitsu",
    "Samsung",
    "Carrier",
    "Viessmann",
    "Bosch",
    "Thermor",
];

const KNOWN_CERTIFICATIONS = [
    "RGE",
    "QualiPAC",
    "Qualibat",
    "Qualifélec",
    "Attestation de capacité",
    "Fluides frigorigènes",
    "RITE",
    "F-Gas",
    "TUKES",
    "Minergie",
    "RBQ",
    "CMMTQ",
    "REFCOM",
    "MCS",
    "EPA 608",
    "NATE",
];

const JUNK_EMAIL_PATTERNS = [
    "sentry",
    "wixpress",
    "example.com",
    "domain.com",
    "votremail",
    "email.com",
    ".png",
    ".jpg",
    ".webp",
    ".svg",
    "noreply",
    "no-reply",
    "wordpress",
    "protection@",
];

export function extractCanonicalDomain(rawUrl?: string | null): string | null {
    if (!rawUrl) return null;
    try {
        const withProto = rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`;
        const u = new URL(withProto);
        const host = u.hostname.toLowerCase().replace(/^www\./, "");
        if (
            host.includes("facebook.com") ||
            host.includes("instagram.com") ||
            host.includes("linkedin.com") ||
            host.includes("pagesjaunes.fr") ||
            host.includes("societe.com")
        ) {
            return null;
        }
        return host || null;
    } catch {
        return null;
    }
}

function loadLegacyUnsubscribedSet(): Set<string> {
    try {
        const p = path.join(process.cwd(), "data", "unsubscribed_emails.json");
        if (fs.existsSync(p)) {
            const arr = JSON.parse(fs.readFileSync(p, "utf-8"));
            if (Array.isArray(arr)) {
                return new Set(arr.map((e) => String(e).trim().toLowerCase()));
            }
        }
    } catch {}
    return new Set();
}

/**
 * 4-Layer Anti-Collision Shield:
 * 1. Existing Gainable / DuctedExpert clients (`Expert` table)
 * 2. Prospects already tracked by your human sales reps (`CommercialProspect` table)
 * 3. Unsubscribed / Opposition list (`unsubscribed_emails.json` + `AiSalesSuppressionEntry`)
 * 4. Cross-brand 90-day cooldown (`AiSalesCompany`)
 */
export async function checkDeduplicationShield(
    cand: RawDiscoveredCompany,
    cooldownDays = 90
): Promise<{ blocked: boolean; reason?: string; existingExpertId?: string; humanProspectId?: string }> {
    const cleanEmail = cand.email?.trim().toLowerCase() || null;
    const domain = extractCanonicalDomain(cand.websiteUrl);
    const cleanSiren = cand.sirenOrRegNum?.replace(/\s+/g, "") || null;
    const unsubSet = loadLegacyUnsubscribedSet();

    if (cleanEmail && unsubSet.has(cleanEmail)) {
        return { blocked: true, reason: "DESINSCRIT_LISTE_OPPOSITION" };
    }

    // 1. Check Suppression DB
    const supOr: any[] = [];
    if (cleanEmail) supOr.push({ email: cleanEmail });
    if (domain) supOr.push({ domain });
    if (cleanSiren) supOr.push({ siren: cleanSiren });
    if (supOr.length > 0) {
        const sup = await prisma.aiSalesSuppressionEntry.findFirst({ where: { OR: supOr } });
        if (sup) return { blocked: true, reason: `EXCLUSION_${sup.reason}` };
    }

    // 2. Check Existing Clients (`Expert`)
    const expertOr: any[] = [
        { nom_entreprise: { equals: cand.name.trim(), mode: "insensitive" } },
    ];
    if (cleanSiren) expertOr.push({ siret: { startsWith: cleanSiren } });
    if (domain) expertOr.push({ site_web: { contains: domain, mode: "insensitive" } });
    const existingExpert = await prisma.expert.findFirst({
        where: { OR: expertOr },
        select: { id: true, nom_entreprise: true },
    });
    if (existingExpert) {
        return {
            blocked: true,
            reason: "CLIENT_DEJA_INSCRIT_EXPERT",
            existingExpertId: existingExpert.id,
        };
    }

    // 3. Check Human Sales Reps' CRM (`CommercialProspect`)
    const repOr: any[] = [
        { nomEntreprise: { equals: cand.name.trim(), mode: "insensitive" } },
    ];
    if (cleanEmail) repOr.push({ email: { equals: cleanEmail, mode: "insensitive" } });
    if (cleanSiren) repOr.push({ siret: { startsWith: cleanSiren } });
    if (domain) repOr.push({ siteWeb: { contains: domain, mode: "insensitive" } });
    const humanProspect = await prisma.commercialProspect.findFirst({
        where: { OR: repOr },
        select: { id: true },
    });
    if (humanProspect) {
        return {
            blocked: true,
            reason: "DEJA_SUIVI_PAR_COMMERCIAL_HUMAIN",
            humanProspectId: humanProspect.id,
        };
    }

    // 4. Check Cross-Brand Cooldown
    const compOr: any[] = [];
    if (domain) compOr.push({ canonicalDomain: domain });
    if (cleanSiren) compOr.push({ sirenOrRegNum: cleanSiren });
    if (compOr.length > 0) {
        const existingAiComp = await prisma.aiSalesCompany.findFirst({ where: { OR: compOr } });
        if (existingAiComp?.doNotContact) {
            return { blocked: true, reason: existingAiComp.exclusionReason || "NE_PLUS_CONTACTER" };
        }
        if (existingAiComp?.lastContactedAt) {
            const cutoff = new Date(Date.now() - cooldownDays * 24 * 3600 * 1000);
            if (existingAiComp.lastContactedAt > cutoff) {
                return { blocked: true, reason: `COOLDOWN_INTER_MARQUES_${cooldownDays}J` };
            }
        }
    }

    return { blocked: false };
}

function normalizeTargetCities(rawCities: string[], countryCode: string, fallback: string[]): string[] {
    const splitItems = rawCities
        .flatMap((entry) => String(entry || "").split(/[,;\n]+|\s{2,}/))
        .flatMap((token) => {
            const clean = token.trim();
            if (
                countryCode === "MA" &&
                /\b(casablanca|rabat|marrakech|tanger|agadir|fes|fès|meknes|meknès|kenitra|tetouan|oujda|mohammedia)\b/i.test(
                    clean
                ) &&
                clean.includes(" ") &&
                !/^(el\s+jadida|beni\s+mellal|ait\s+melloul|dar\s+bouazza)$/i.test(clean)
            ) {
                return clean.split(/\s+/);
            }
            return [clean];
        })
        .map((c) => c.trim())
        .filter((c) => c.length >= 2);

    return splitItems.length > 0 ? Array.from(new Set(splitItems)) : fallback;
}

/**
 * Multi-Source Hunter (Pôle 1 : Agents 01, 02, 03B Facebook Pro, 04 INSEE 4322B, 05 Décideurs)
 */
export async function discoverCandidateCompanies(params: {
    countryCode: string;
    cities: string[];
    sources: string[];
    limit: number;
    excludedNames?: string[];
    campaignId?: string;
    brandSlug?: string;
}): Promise<RawDiscoveredCompany[]> {
    const { countryCode, cities, sources, limit, excludedNames = [], campaignId, brandSlug } = params;
    const discovered: RawDiscoveredCompany[] = [];
    const seenKeys = new Set<string>();

    const pushUnique = (item: RawDiscoveredCompany) => {
        const key = (
            item.sirenOrRegNum ||
            extractCanonicalDomain(item.websiteUrl) ||
            item.facebookPageUrl ||
            `${item.name.toLowerCase().trim()}:${item.city?.toLowerCase() || ""}`
        ).toLowerCase();
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        discovered.push(item);
    };

    const defaultCityByCountry: Record<string, string[]> = {
        FR: ["Marseille", "Lyon"],
        MA: ["Casablanca", "Rabat"],
        BE: ["Bruxelles", "Liège"],
        CH: ["Genève", "Lausanne"],
        ES: ["Madrid", "Barcelona"],
        IT: ["Milano", "Roma"],
        FI: ["Helsinki", "Tampere"],
        DE: ["München", "Frankfurt"],
        GB: ["London", "Manchester"],
        US: ["Miami", "Dallas"],
        CA_QC: ["Montréal", "Québec"],
        AE_QA: ["Dubai", "Doha"],
    };
    const targetCities = normalizeTargetCities(
        cities,
        countryCode,
        defaultCityByCountry[countryCode] || ["Marseille"]
    );

    // SOURCE A (OPTIONAL ONLY): Internal 34,165 French CVC Database — ONLY used if explicitly checked by Admin!
    if (countryCode === "FR" && sources.includes("CVC_BASE_37K")) {
        const locationFilters = targetCities.flatMap((raw) => {
            const term = raw.trim();
            if (!term) return [];
            return [
                { ville: { contains: term, mode: "insensitive" as const } },
                { departement: { contains: term, mode: "insensitive" as const } },
                ...( /^\d{2,5}$/.test(term) ? [{ codePostal: { startsWith: term } }] : []),
            ];
        });

        const baseWhere = locationFilters.length > 0 ? { OR: locationFilters } : {};

        // Prioritize companies that ALREADY have a direct email so EMAIL drafts are ready to send!
        const rowsWithEmail = await prisma.cvcCompanyBase.findMany({
            where: { ...baseWhere, email: { not: null } },
            take: Math.min(limit * 2, 40),
        });
        const rowsSupplement =
            rowsWithEmail.length < limit * 2
                ? await prisma.cvcCompanyBase.findMany({
                      where: { ...baseWhere, email: null },
                      take: Math.min(limit * 2 - rowsWithEmail.length, 25),
                  })
                : [];

        for (const r of [...rowsWithEmail, ...rowsSupplement]) {
            const site = r.siteWeb?.trim() || null;
            const isFb = site ? site.toLowerCase().includes("facebook.com") : false;
            pushUnique({
                name: r.nomEntreprise,
                sirenOrRegNum: r.siren || r.siret?.slice(0, 9) || null,
                managerName: r.nomGerant || null,
                managerRole: r.nomGerant ? "Gérant / Dirigeant" : null,
                email: r.email || null,
                phone: r.telephone || null,
                websiteUrl: isFb ? null : site,
                facebookPageUrl: isFb ? site : null,
                sourceCvcBaseId: r.id,
                countryCode: "FR",
                city: r.ville,
                postalCode: r.codePostal,
                departmentOrRegion: r.region || r.departement,
                address: r.adresse,
                googleRating: r.noteGoogle,
                googleReviewsCount: r.nombreAvis,
                discoveredVia: isFb ? "agent_03b_facebook_clim (Base CVC)" : "agent_02_cvc_base_37k",
            });
        }
    }

    // SOURCE B: Official Free French Government API `recherche-entreprises.api.gouv.fr` (Code NAF 43.22B Climatisation + Dirigeants!)
    if (countryCode === "FR" && sources.includes("INSEE_4322B") && discovered.length < limit * 2) {
        for (const city of targetCities.slice(0, 3)) {
            try {
                const url = `https://recherche-entreprises.api.gouv.fr/search?activite_principale=43.22B&etat_administratif=A&q=${encodeURIComponent(city)}&per_page=15`;
                const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
                if (res.ok) {
                    const data = await res.json();
                    for (const item of data.results || []) {
                        const dir = Array.isArray(item.dirigeants) && item.dirigeants[0] ? item.dirigeants[0] : null;
                        const fullManager = dir
                            ? `${dir.prenoms || ""} ${dir.nom || ""}`.trim()
                            : null;
                        pushUnique({
                            name: item.nom_raison_sociale || item.nom_complet || "Entreprise CVC",
                            sirenOrRegNum: item.siren || null,
                            managerName: fullManager || null,
                            managerRole: dir?.qualite || "Dirigeant",
                            countryCode: "FR",
                            city: item.siege?.libelle_commune || city,
                            postalCode: item.siege?.code_postal || null,
                            departmentOrRegion: item.siege?.departement || null,
                            address: item.siege?.adresse || null,
                            discoveredVia: "agent_04_insee_4322b",
                        });
                    }
                }
            } catch {
                // Non-blocking if government API times out
            }
        }
    }

    // SOURCE C: Official Google Places API (New) if GOOGLE_PLACES_API_KEY is configured (works across all 12 countries + detects Facebook-only HVAC installers!)
    const placesKey = process.env.GOOGLE_PLACES_API_KEY;
    if (placesKey && (sources.includes("GOOGLE_MAPS") || sources.includes("FACEBOOK_PAGES"))) {
        const queryWord =
            countryCode === "ES"
                ? "instalador climatización por conductos aerotermia"
                : countryCode === "IT"
                  ? "installazione climatizzazione canalizzata pompe di calore"
                  : countryCode === "DE"
                    ? "Klimaanlagen Wärmepumpen Fachbetrieb"
                    : countryCode === "FI"
                      ? "ilmalämpöpumppu ilmastointi asennus"
                      : countryCode === "CA_QC"
                        ? "installation thermopompe centrale climatisation"
                        : countryCode === "GB" || countryCode === "US" || countryCode === "AE_QA"
                          ? "ducted air conditioning HVAC contractor"
                          : "installation climatisation gainable pompe à chaleur";

        for (const city of targetCities.slice(0, 3)) {
            try {
                const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Goog-Api-Key": placesKey,
                        "X-Goog-FieldMask":
                            "places.id,places.displayName,places.formattedAddress,places.websiteUri,places.internationalPhoneNumber,places.rating,places.userRatingCount",
                    },
                    body: JSON.stringify({ textQuery: `${queryWord} ${city}`, maxResultCount: 15 }),
                    signal: AbortSignal.timeout(6000),
                });
                if (res.ok) {
                    const data = await res.json();
                    for (const p of data.places || []) {
                        const siteUri: string | null = p.websiteUri || null;
                        const isFb = siteUri ? siteUri.toLowerCase().includes("facebook.com") : false;
                        pushUnique({
                            name: p.displayName?.text || "HVAC Contractor",
                            googlePlaceId: p.id,
                            phone: p.internationalPhoneNumber || null,
                            websiteUrl: isFb ? null : siteUri,
                            facebookPageUrl: isFb ? siteUri : null,
                            countryCode,
                            city,
                            address: p.formattedAddress || null,
                            googleRating: p.rating || null,
                            googleReviewsCount: p.userRatingCount || null,
                            discoveredVia: isFb
                                ? "agent_03b_facebook_clim (Google Maps FB)"
                                : "agent_02_google_maps",
                        });
                    }
                }
            } catch {}
        }
    }

    // SOURCE D: Agent 03B — Public Facebook Pro HVAC Pages via Serper SERP API (if SERPER_API_KEY configured)
    const serperKey = process.env.SERPER_API_KEY;
    if (serperKey && sources.includes("FACEBOOK_PAGES")) {
        for (const city of targetCities.slice(0, 2)) {
            try {
                const q = `site:facebook.com "climatisation" "${city}"`;
                const r = await fetch("https://google.serper.dev/search", {
                    method: "POST",
                    headers: { "X-API-KEY": serperKey, "Content-Type": "application/json" },
                    body: JSON.stringify({ q, num: 10 }),
                    signal: AbortSignal.timeout(5000),
                });
                if (r.ok) {
                    const d = await r.json();
                    for (const org of d.organic || []) {
                        if (org.link && org.link.includes("facebook.com/")) {
                            const cleanTitle = String(org.title || "")
                                .replace(/\s*[-|]\s*Facebook.*$/i, "")
                                .trim();
                            const snippetEmail = String(org.snippet || "").match(
                                /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
                            );
                            if (cleanTitle.length > 2) {
                                pushUnique({
                                    name: cleanTitle,
                                    facebookPageUrl: org.link,
                                    email: snippetEmail ? snippetEmail[0].toLowerCase() : null,
                                    countryCode,
                                    city,
                                    discoveredVia: "agent_03b_facebook_clim (SERP FB)",
                                });
                            }
                        }
                    }
                }
            } catch {}
        }
    }

    // SOURCE E: Live Cloud Web & Facebook Pro Search via Official OpenAI `web_search_preview`
    // Hunts live on the open web across ALL 12 countries (including France & Morocco, 0% static base)!
    const openaiKey = process.env.OPENAI_API_KEY;
    if (
        openaiKey &&
        (sources.includes("LIVE_WEB_SEARCH") ||
            sources.includes("FACEBOOK_PAGES") ||
            sources.includes("GOOGLE_MAPS") ||
            countryCode !== "FR" ||
            discovered.length < limit)
    ) {
        const countrySearchLabel: Record<string, string> = {
            MA: "Maroc (entreprises d'installation climatisation, gainable, VRV, génie climatique, froid et climatisation)",
            FR: "France (installateurs climatisation, pompe à chaleur, gainable, petites sociétés clim et pages Facebook Pro)",
            BE: "Belgique (installateurs climatisation, HVAC, pompe à chaleur)",
            CH: "Suisse romande (installateurs climatisation, ventilation, CVC, pompe à chaleur)",
            ES: "España (empresas instaladoras de climatización por conductos, aerotermia, aire acondicionado)",
            IT: "Italia (aziende installazione climatizzazione canalizzata, pompe di calore, termoidraulica)",
            DE: "Deutschland (Klimatechnik, Klimaanlagen, Wärmepumpen Fachbetrieb)",
            FI: "Suomi Finland (ilmalämpöpumppu, ilmanvaihto, LVI asennus)",
            GB: "United Kingdom (ducted air conditioning & HVAC installation contractors)",
            US: "United States (HVAC & ducted air conditioning installation contractors)",
            CA_QC: "Québec Canada (installateurs thermopompe centrale, climatisation et chauffage)",
            AE_QA: "UAE & Qatar (MEP & concealed ducted air conditioning HVAC contractors)",
        };

        const citiesLabel = targetCities.slice(0, 5).join(", ");
        const avoidClause =
            excludedNames.length > 0
                ? `\nIMPORTANT : N'inclus AUCUNE de ces entreprises déjà analysées : ${excludedNames.slice(0, 30).join(", ")}.`
                : "";
        const fbInstruction = sources.includes("FACEBOOK_PAGES")
            ? "Inclus à la fois des entreprises ayant un site web ET de petites sociétés d'installation de climatisation ayant une page Facebook Pro (facebook.com/...)."
            : "Privilégie les entreprises disposant d'un site web officiel actif et d'un email ou téléphone de contact.";

        const tSearch = Date.now();
        try {
            const client = new OpenAI({ apiKey: openaiKey });
            const targetCount = Math.min(Math.max(limit + 3, 5), 8);
            const webRes = await client.responses.create({
                model: "gpt-4o-mini",
                tools: [{ type: "web_search_preview" }],
                input: `Recherche sur le web ${targetCount} entreprises RÉELLES et actives spécialisées en installation de climatisation / CVC dans le marché : ${countrySearchLabel[countryCode] || countryCode}, situées dans les villes : ${citiesLabel}.
${fbInstruction}
Exclus strictement les annuaires (PagesJaunes, Telecontact, Kerix, Yelp, StarOfService, Gainable, DuctedExpert) et les fabricants mondiaux (Daikin officiel, Carrier officiel) : ne retourne QUE des installateurs / intégrateurs CVC locaux.${avoidClause}

Réponds UNIQUEMENT par un tableau JSON strict (sans texte avant ni après) au format :
[
  {
    "name": "Nom exact de l'entreprise",
    "city": "Ville",
    "managerName": "Nom du gérant si visible ou null",
    "websiteUrl": "https://... ou null",
    "facebookPageUrl": "https://www.facebook.com/... ou null",
    "email": "email professionnel trouvé ou null",
    "phone": "téléphone trouvé ou null"
  }
]`,
            });

            const rawOut = (webRes.output_text || "").trim();
            const jsonMatch = rawOut.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                const parsedList = JSON.parse(jsonMatch[0]);
                if (Array.isArray(parsedList)) {
                    for (const item of parsedList) {
                        if (!item?.name || String(item.name).trim().length < 2) continue;
                        const wUrl = item.websiteUrl && String(item.websiteUrl).startsWith("http")
                            ? String(item.websiteUrl).trim()
                            : null;
                        const fbUrl =
                            item.facebookPageUrl && String(item.facebookPageUrl).includes("facebook.com")
                                ? String(item.facebookPageUrl).trim()
                                : wUrl && wUrl.toLowerCase().includes("facebook.com")
                                  ? wUrl
                                  : null;
                        const cleanWeb = fbUrl && wUrl === fbUrl ? null : wUrl;

                        // Filter out directories just in case
                        if (
                            cleanWeb &&
                            /(telecontact|kerix|pagesjaunes|yelp|tripadvisor|wikipedia|linkedin\.com|gainable\.|ductedexpert\.)/i.test(
                                cleanWeb
                            )
                        ) {
                            continue;
                        }

                        pushUnique({
                            name: String(item.name).trim().slice(0, 100),
                            managerName: item.managerName ? String(item.managerName).trim() : null,
                            email:
                                item.email && String(item.email).includes("@")
                                    ? String(item.email).trim().toLowerCase()
                                    : null,
                            phone: item.phone ? String(item.phone).trim() : null,
                            websiteUrl: cleanWeb,
                            facebookPageUrl: fbUrl,
                            countryCode,
                            city: item.city ? String(item.city).trim() : targetCities[0] || null,
                            discoveredVia: fbUrl && !cleanWeb
                                ? "agent_03b_facebook_clim (Recherche Web Live)"
                                : "agent_01_google_serp (Recherche Web Live)",
                        });
                    }
                }
            }

            // Log telemetry run for Pôle 1 Chasseur
            const searchAgent = await prisma.aiSalesAgentConfig.findUnique({
                where: {
                    code: sources.includes("FACEBOOK_PAGES")
                        ? "agent_03b_facebook_clim"
                        : "agent_01_google_serp",
                },
            });
            if (searchAgent) {
                const searchCostEur = 0.012;
                await Promise.all([
                    prisma.aiSalesAgentRun.create({
                        data: {
                            agentId: searchAgent.id,
                            campaignId,
                            brandSlug,
                            missionSummary: `Chasse Web & Facebook Live (${countryCode} — ${citiesLabel}) : ${discovered.length} entreprises trouvées`,
                            status: "SUCCEEDED",
                            toolsUsed: ["openai_web_search_live", "anti_directory_filter"],
                            sourcesConsulted: discovered
                                .map((d) => d.websiteUrl || d.facebookPageUrl || d.name)
                                .slice(0, 6),
                            justificationFr: `Recherche temps réel d'installateurs climatisation sur ${citiesLabel} (${countryCode}).`,
                            costEur: searchCostEur,
                            durationMs: Date.now() - tSearch,
                            executedOn: "CLOUD",
                        },
                    }),
                    prisma.aiSalesAgentConfig.update({
                        where: { id: searchAgent.id },
                        data: {
                            missionsCount: { increment: 1 },
                            spentTodayEur: { increment: searchCostEur },
                            lastRunAt: new Date(),
                        },
                    }),
                ]);
            }
        } catch (err) {
            console.error("[AI Sales Live Web Search Error]", err);
        }
    }

    return discovered.slice(0, Math.max(limit * 2, 8));
}

/**
 * Strips hidden DOM elements, scripts, styles & prompt-injection traps before passing text to any LLM!
 */
function sanitizeUntrustedHtml(rawHtml: string): {
    cleanText: string;
    titleTag: string | null;
    h1Tag: string | null;
    hasMobileViewport: boolean;
    extractedEmails: string[];
    facebookLink: string | null;
} {
    const $ = cheerio.load(rawHtml);

    // Prompt-Injection Firewall: remove scripts, styles, comments, and invisible hidden text traps
    $("script, style, noscript, iframe, svg, template").remove();
    $("[style]").each((_, el) => {
        const st = ($(el).attr("style") || "").toLowerCase();
        if (
            st.includes("display:none") ||
            st.includes("display: none") ||
            st.includes("visibility:hidden") ||
            st.includes("opacity:0") ||
            st.includes("font-size:0")
        ) {
            $(el).remove();
        }
    });

    const titleTag = $("title").first().text().trim() || null;
    const h1Tag = $("h1").first().text().trim() || null;
    const hasMobileViewport = $('meta[name="viewport"]').length > 0;

    let facebookLink: string | null = null;
    const emailSet = new Set<string>();

    $("a[href]").each((_, el) => {
        const href = ($(el).attr("href") || "").trim();
        if (href.startsWith("mailto:")) {
            const em = href.replace(/^mailto:/i, "").split("?")[0].trim().toLowerCase();
            if (em.includes("@")) emailSet.add(em);
        }
        if (!facebookLink && href.toLowerCase().includes("facebook.com/") && !href.includes("sharer")) {
            facebookLink = href;
        }
    });

    const bodyText = $("body").text().replace(/\s+/g, " ").trim();
    const regexEmails = bodyText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,8}/g) || [];
    for (const rawEm of regexEmails) {
        const clean = rawEm.toLowerCase();
        if (!JUNK_EMAIL_PATTERNS.some((bad) => clean.includes(bad))) {
            emailSet.add(clean);
        }
    }

    return {
        cleanText: bodyText.slice(0, 3500),
        titleTag,
        h1Tag,
        hasMobileViewport,
        extractedEmails: Array.from(emailSet),
        facebookLink,
    };
}

async function verifyEmailDomainMx(email: string | null): Promise<boolean> {
    if (!email || !email.includes("@")) return false;
    const domain = email.split("@")[1]?.trim().toLowerCase();
    if (!domain) return false;
    try {
        const mx = await dns.resolveMx(domain);
        return Array.isArray(mx) && mx.length > 0;
    } catch {
        return false;
    }
}

/**
 * Pôle 2 — Safe Website, Facebook-Only & Local SEO Auditor + Free Email/MX Enricher (Agents 06, 07, 08)
 */
export async function auditAndEnrichCompany(
    cand: RawDiscoveredCompany
): Promise<AuditedCompanyResult> {
    const nowIso = new Date().toISOString();
    const evidences: AuditedCompanyResult["evidences"] = [];

    if (!cand.sourceCvcBaseId) {
        evidences.push({
            label: "🌐 Chasse Web en ligne temps réel (0% base statique)",
            value: `${cand.name} (${cand.city || cand.countryCode}) — via ${cand.discoveredVia}`,
            sourceUrl:
                cand.websiteUrl ||
                cand.facebookPageUrl ||
                `https://www.google.com/search?q=${encodeURIComponent(cand.name + " " + (cand.city || ""))}`,
            agentCode: cand.discoveredVia.includes("facebook")
                ? "agent_03b_facebook_clim"
                : "agent_01_google_serp",
            verifiedAt: nowIso,
        });
    }

    if (cand.sirenOrRegNum) {
        evidences.push({
            label: "Immatriculation légale vérifiée",
            value: cand.sirenOrRegNum,
            sourceUrl:
                cand.countryCode === "FR"
                    ? `https://annuaire-entreprises.data.gouv.fr/entreprise/${cand.sirenOrRegNum}`
                    : "Registre officiel",
            agentCode: "agent_04_directories",
            verifiedAt: nowIso,
        });
    }

    if (cand.managerName) {
        evidences.push({
            label: "Dirigeant identifié",
            value: cand.managerName,
            sourceUrl: cand.sirenOrRegNum
                ? `https://annuaire-entreprises.data.gouv.fr/entreprise/${cand.sirenOrRegNum}`
                : "Source publique",
            agentCode: "agent_05_decision_makers",
            verifiedAt: nowIso,
        });
    }

    if (cand.googleRating && cand.googleReviewsCount) {
        evidences.push({
            label: "Réputation Google Maps",
            value: `${cand.googleRating}/5 (${cand.googleReviewsCount} avis)`,
            sourceUrl: `https://www.google.com/maps/search/${encodeURIComponent(cand.name + " " + (cand.city || ""))}`,
            agentCode: "agent_02_google_maps",
            verifiedAt: nowIso,
        });
    }

    let finalEmail = cand.email?.trim().toLowerCase() || null;
    let facebookPageUrl = cand.facebookPageUrl || null;
    let hasWebsite = false;
    let responseTimeMs: number | null = null;
    let ssl = false;
    let hasMobileViewport = false;
    let titleTag: string | null = null;
    let h1Tag: string | null = null;
    let mentionsCityInTitle = false;
    let sanitizedSnippet = "";
    const installedBrands: string[] = [];
    const certifications: string[] = [];

    if (cand.websiteUrl) {
        const targetUrl = cand.websiteUrl.startsWith("http")
            ? cand.websiteUrl
            : `https://${cand.websiteUrl}`;
        ssl = targetUrl.startsWith("https://");

        try {
            const t0 = Date.now();
            const res = await fetch(targetUrl, {
                headers: {
                    "User-Agent": "Mozilla/5.0 (compatible; GainablePartnerAudit/1.0; +https://www.gainable.fr)",
                },
                redirect: "follow",
                signal: AbortSignal.timeout(3200),
            });
            responseTimeMs = Date.now() - t0;

            if (res.ok) {
                hasWebsite = true;
                ssl = res.url.startsWith("https://");
                const html = await res.text();
                const parsed = sanitizeUntrustedHtml(html);
                sanitizedSnippet = parsed.cleanText;
                titleTag = parsed.titleTag;
                h1Tag = parsed.h1Tag;
                hasMobileViewport = parsed.hasMobileViewport;

                if (!facebookPageUrl && parsed.facebookLink) {
                    facebookPageUrl = parsed.facebookLink;
                }
                if (!finalEmail && parsed.extractedEmails.length > 0) {
                    finalEmail = parsed.extractedEmails[0];
                }

                // If still no email on homepage, try /contact or /mentions-legales quickly
                if (!finalEmail) {
                    const baseOrigin = new URL(res.url).origin;
                    for (const subPath of ["/contact", "/mentions-legales"]) {
                        try {
                            const subRes = await fetch(`${baseOrigin}${subPath}`, {
                                signal: AbortSignal.timeout(1800),
                            });
                            if (subRes.ok) {
                                const subParsed = sanitizeUntrustedHtml(await subRes.text());
                                if (subParsed.extractedEmails.length > 0) {
                                    finalEmail = subParsed.extractedEmails[0];
                                    break;
                                }
                            }
                        } catch {}
                    }
                }

                const lowerText = sanitizedSnippet.toLowerCase();
                for (const b of KNOWN_HVAC_BRANDS) {
                    if (lowerText.includes(b.toLowerCase())) installedBrands.push(b);
                }
                for (const c of KNOWN_CERTIFICATIONS) {
                    if (lowerText.includes(c.toLowerCase())) certifications.push(c);
                }

                if (cand.city && titleTag) {
                    mentionsCityInTitle = titleTag.toLowerCase().includes(cand.city.toLowerCase());
                }

                evidences.push({
                    label: "Audit technique site web",
                    value: `Temps serveur ${responseTimeMs}ms • SSL: ${ssl ? "Oui" : "Non"} • Ville dans <title>: ${mentionsCityInTitle ? "Oui" : "Non"}`,
                    sourceUrl: res.url,
                    agentCode: "agent_08_seo_auditor",
                    verifiedAt: nowIso,
                });

                if (installedBrands.length > 0) {
                    evidences.push({
                        label: "Marques CVC détectées sur le site",
                        value: installedBrands.join(", "),
                        sourceUrl: res.url,
                        agentCode: "agent_07_website_analyzer",
                        verifiedAt: nowIso,
                    });
                }
            }
        } catch {
            hasWebsite = false;
        }
    }

    const hasFacebookOnly = !hasWebsite && !!facebookPageUrl;
    if (hasFacebookOnly && facebookPageUrl) {
        evidences.push({
            label: "Présence Page Facebook Pro sans site web dédié",
            value: "Vitrine uniquement sur Facebook (invisible sur les recherches Google locales)",
            sourceUrl: facebookPageUrl,
            agentCode: "agent_03b_facebook_clim",
            verifiedAt: nowIso,
        });
    } else if (!hasWebsite && !facebookPageUrl) {
        evidences.push({
            label: "Absence de site Internet dédié",
            value: "Aucun site web indexé pour capter les demandes Google dans sa ville",
            sourceUrl: `https://www.google.com/search?q=${encodeURIComponent(cand.name + " " + (cand.city || ""))}`,
            agentCode: "agent_08_seo_auditor",
            verifiedAt: nowIso,
        });
    }

    const emailVerified = await verifyEmailDomainMx(finalEmail);
    if (finalEmail && emailVerified) {
        evidences.push({
            label: "Email professionnel & serveur MX vérifiés",
            value: finalEmail,
            sourceUrl: `dns://${finalEmail.split("@")[1]}`,
            agentCode: "agent_06_enrichment",
            verifiedAt: nowIso,
        });
    }

    const estimatedSpeedScore = !hasWebsite
        ? null
        : responseTimeMs && responseTimeMs > 2500
          ? 42
          : responseTimeMs && responseTimeMs > 1200
            ? 64
            : 82;

    return {
        email: finalEmail,
        emailVerified,
        hasWebsite,
        hasFacebookOnly,
        facebookPageUrl,
        mobileSpeedScore: estimatedSpeedScore,
        installedBrands,
        certifications,
        seoAudit: {
            ssl,
            responseTimeMs,
            hasMobileViewport,
            titleTag,
            h1Tag,
            mentionsCityInTitle,
        },
        evidences,
        sanitizedSnippet,
    };
}
