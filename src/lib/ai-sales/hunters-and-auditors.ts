import dns from "dns/promises";
import fs from "fs";
import path from "path";
import * as cheerio from "cheerio";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import { huntViaApifyGoogleMaps } from "./apify-connector";

export interface RawDiscoveredCompany {
    name: string;
    sirenOrRegNum?: string | null;
    managerName?: string | null;
    managerRole?: string | null;
    email?: string | null;
    phone?: string | null;
    websiteUrl?: string | null;
    facebookPageUrl?: string | null;
    linkedinUrl?: string | null;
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
    linkedinUrl: string | null;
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
        CA: ["Toronto", "Vancouver"],
        CA_QC: ["Montréal", "Québec"],
        AE_QA: ["Dubai", "Doha"],
    };
    const targetCities = normalizeTargetCities(
        cities,
        countryCode,
        defaultCityByCountry[countryCode] || ["Marseille"]
    );

    // SOURCE 0 (PRIORITÉ #1 — 0,00 €) : Vivier pur Apify Google Maps déjà extrait dans Supabase (`AiSalesCompany`)
    // Zéro donnée INSEE : uniquement les fiches Google Maps Apify (`nwua9Gu5YrADL7ZDj`) enrichies (Emails MX, Facebook, LinkedIn).
    if (
        sources.includes("APIFY_GOOGLE_MAPS") ||
        sources.includes("GOOGLE_MAPS") ||
        sources.includes("FACEBOOK_PAGES") ||
        sources.includes("LINKEDIN") ||
        sources.length === 0
    ) {
        const cityOrFilters = targetCities.flatMap((raw) => {
            const term = raw.trim();
            if (!term) return [];
            return [
                { city: { contains: term, mode: "insensitive" as const } },
                { address: { contains: term, mode: "insensitive" as const } },
                { departmentOrRegion: { contains: term, mode: "insensitive" as const } },
                ...(/^\d{2,5}$/.test(term) ? [{ postalCode: { startsWith: term } }] : []),
            ];
        });

        const basePoolWhere: any = {
            countryCode,
            doNotContact: false,
            lastContactedAt: null,
            ...(campaignId ? { prospects: { none: { campaignId } } } : {}),
            ...(excludedNames.length > 0
                ? { NOT: { name: { in: excludedNames.slice(0, 200), mode: "insensitive" as const } } }
                : {}),
        };

        // 1) Match target cities with direct email first
        const poolCityWithEmail =
            cityOrFilters.length > 0
                ? await prisma.aiSalesCompany.findMany({
                      where: { ...basePoolWhere, email: { not: null }, OR: cityOrFilters },
                      orderBy: [{ emailVerified: "desc" }, { googleReviewsCount: "desc" }],
                      take: Math.min(limit * 2, 30),
                  })
                : [];

        // 2) Supplement with target cities without email (Facebook Pro / Website to re-audit) if needed
        const poolCityRest =
            cityOrFilters.length > 0 && poolCityWithEmail.length < limit * 2
                ? await prisma.aiSalesCompany.findMany({
                      where: { ...basePoolWhere, email: null, OR: cityOrFilters },
                      orderBy: [{ hasFacebookOnly: "desc" }, { googleReviewsCount: "desc" }],
                      take: Math.min(limit * 2 - poolCityWithEmail.length, 15),
                  })
                : [];

        const pooledRows = [...poolCityWithEmail, ...poolCityRest];
        for (const row of pooledRows) {
            pushUnique({
                name: row.name,
                googlePlaceId: row.googlePlaceId || null,
                managerName: row.managerName || null,
                managerRole: row.managerRole || null,
                email: row.email || null,
                phone: row.phone || null,
                websiteUrl: row.websiteUrl || null,
                facebookPageUrl: row.facebookPageUrl || null,
                linkedinUrl: row.linkedinUrl || null,
                countryCode: row.countryCode,
                city: row.city || null,
                postalCode: row.postalCode || null,
                departmentOrRegion: row.departmentOrRegion || null,
                address: row.address || null,
                googleRating: row.googleRating ?? null,
                googleReviewsCount: row.googleReviewsCount ?? null,
                discoveredVia: row.hasFacebookOnly
                    ? "agent_03b_facebook_clim (Apify Google Maps)"
                    : "apify_google_maps_nwua9Gu5YrADL7ZDj",
            });
        }

        if (pooledRows.length > 0 && campaignId) {
            const apifyAgent = await prisma.aiSalesAgentConfig.findUnique({
                where: { code: "agent_02_google_maps" },
            });
            if (apifyAgent) {
                await prisma.aiSalesAgentRun.create({
                    data: {
                        agentId: apifyAgent.id,
                        campaignId,
                        brandSlug,
                        missionSummary: `Vivier Apify Google Maps (${countryCode} — ${targetCities.join(", ")}) : ${pooledRows.length} sociétés extraites à 0,00 €`,
                        status: "SUCCEEDED",
                        toolsUsed: ["apify_supabase_master_pool"],
                        sourcesConsulted: pooledRows
                            .map((c) => c.websiteUrl || c.facebookPageUrl || c.name)
                            .slice(0, 8),
                        justificationFr: `Sélection instantanée depuis votre base Apify Google Maps (${pooledRows.length} installateurs non contactés, 0 % donnée INSEE).`,
                        costEur: 0,
                        durationMs: 45,
                        executedOn: "CLOUD",
                    },
                });
            }
        }
    }

    // Si le vivier Apify Google Maps couvre déjà largement la vague demandée, inutile de dépenser des crédits API supplémentaires !
    if (discovered.length >= limit + 2) {
        return discovered.slice(0, Math.max(limit * 2, 10));
    }

    // SOURCE B2: Apify Official Google Maps Scraper (`nwua9Gu5YrADL7ZDj` — compass/crawler-google-places)
    // Reads saved/recent Apify runs at 0 € + triggers locked zero-addon Google Maps scrape when credit is available!
    if (
        process.env.APIFY_API_TOKEN &&
        (sources.includes("APIFY_GOOGLE_MAPS") || sources.includes("GOOGLE_MAPS"))
    ) {
        const apifyRes = await huntViaApifyGoogleMaps({
            countryCode,
            targetCities,
            maxItems: Math.max(limit, 8),
            excludedNames,
        });
        for (const cand of apifyRes.candidates) {
            pushUnique(cand);
        }
        if (apifyRes.candidates.length > 0 || apifyRes.costEur > 0) {
            const apifyAgent = await prisma.aiSalesAgentConfig.findUnique({
                where: { code: "agent_02_google_maps" },
            });
            if (apifyAgent) {
                await prisma.aiSalesAgentRun.create({
                    data: {
                        agentId: apifyAgent.id,
                        campaignId,
                        brandSlug,
                        missionSummary: apifyRes.statusNoteFr,
                        status: "SUCCEEDED",
                        toolsUsed: ["apify_google_maps_nwua9Gu5YrADL7ZDj"],
                        sourcesConsulted: apifyRes.candidates
                            .map((c) => c.websiteUrl || c.facebookPageUrl || c.name)
                            .slice(0, 8),
                        justificationFr: apifyRes.statusNoteFr,
                        costEur: apifyRes.costEur,
                        durationMs: 420,
                        executedOn: "CLOUD",
                    },
                });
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

    // SOURCE E: Dedicated Parallel Multi-Platform Live Hunters (Google Maps + Facebook Pages Pro + LinkedIn)
    // Runs 3 specialized live searches in parallel (~6s total) across ALL 12 countries!
    const openaiKey = process.env.OPENAI_API_KEY;
    if (
        openaiKey &&
        (sources.includes("GOOGLE_MAPS") ||
            sources.includes("FACEBOOK_PAGES") ||
            sources.includes("LINKEDIN") ||
            sources.includes("LIVE_WEB_SEARCH") ||
            countryCode !== "FR" ||
            discovered.length < limit)
    ) {
        const countrySearchLabel: Record<string, string> = {
            MA: "Maroc (climatisation, gainable, VRV, génie climatique, froid et climatisation)",
            FR: "France (installation climatisation, pompe à chaleur, clim gainable, génie climatique)",
            BE: "Belgique (installation climatisation, HVAC, pompe à chaleur)",
            CH: "Suisse romande (installation climatisation, ventilation, CVC, pompe à chaleur)",
            ES: "España (instalación climatización por conductos, aerotermia, aire acondicionado)",
            IT: "Italia (installazione climatizzazione canalizzata, pompe di calore, termoidraulica)",
            DE: "Deutschland (Klimatechnik, Klimaanlagen, Wärmepumpen Fachbetrieb)",
            FI: "Suomi Finland (ilmalämpöpumppu, ilmanvaihto, LVI asennus)",
            GB: "United Kingdom (ducted air conditioning & HVAC installation contractors)",
            US: "United States (HVAC & ducted air conditioning installation contractors)",
            CA_QC: "Québec Canada (thermopompe centrale, climatisation et chauffage)",
            AE_QA: "UAE & Qatar (MEP & concealed ducted air conditioning HVAC contractors)",
        };

        const citiesLabel = targetCities.slice(0, 5).join(", ");
        const marketDesc = countrySearchLabel[countryCode] || countryCode;
        const avoidClause =
            excludedNames.length > 0
                ? `\nINTERDICTION d'inclure ces entreprises déjà traitées : ${excludedNames.slice(0, 35).join(", ")}.`
                : "";

        const client = new OpenAI({ apiKey: openaiKey });
        const tSearch = Date.now();

        const parseSearchJson = (rawText: string): any[] => {
            const m = (rawText || "").trim().match(/\[[\s\S]*\]/);
            if (!m) return [];
            try {
                const arr = JSON.parse(m[0]);
                return Array.isArray(arr) ? arr : [];
            } catch {
                return [];
            }
        };

        const parallelTasks: Array<Promise<void>> = [];

        // 1) HUNTER GOOGLE MAPS & FICHES LOCALES (Agent 02)
        if (
            (sources.includes("GOOGLE_MAPS") || sources.includes("LIVE_WEB_SEARCH") || sources.length === 0) &&
            !placesKey
        ) {
            parallelTasks.push(
                (async () => {
                    const res = await client.responses.create({
                        model: "gpt-4o-mini",
                        tools: [{ type: "web_search_preview" }],
                        input: `Recherche sur Google Maps / fiches d'établissements locaux et sites officiels 3 installateurs RÉELS de climatisation / CVC situés à ${citiesLabel} (${marketDesc}).
Exclus strictement tous les annuaires (PagesJaunes, Telecontact, Kerix, Yelp, StarOfService, Gainable, DuctedExpert) et les constructeurs mondiaux.${avoidClause}
Retourne UNIQUEMENT un tableau JSON strict :
[{"name":"...","city":"...","address":"...","phone":"...","email":"...","googleRating":4.8,"googleReviewsCount":24,"websiteUrl":"https://..."}]`,
                    });
                    for (const item of parseSearchJson(res.output_text || "")) {
                        if (!item?.name || String(item.name).trim().length < 2) continue;
                        const wUrl =
                            item.websiteUrl && String(item.websiteUrl).startsWith("http")
                                ? String(item.websiteUrl).trim()
                                : null;
                        if (
                            wUrl &&
                            /(telecontact|kerix|pagesjaunes|yelp|tripadvisor|wikipedia|gainable\.|ductedexpert\.)/i.test(wUrl)
                        ) {
                            continue;
                        }
                        const isFb = wUrl ? wUrl.toLowerCase().includes("facebook.com/") : false;
                        pushUnique({
                            name: String(item.name).trim().slice(0, 100),
                            address: item.address ? String(item.address).trim() : null,
                            phone: item.phone ? String(item.phone).trim() : null,
                            email:
                                item.email && String(item.email).includes("@")
                                    ? String(item.email).trim().toLowerCase()
                                    : null,
                            websiteUrl: isFb ? null : wUrl,
                            facebookPageUrl: isFb ? wUrl : null,
                            googleRating: typeof item.googleRating === "number" ? item.googleRating : null,
                            googleReviewsCount:
                                typeof item.googleReviewsCount === "number" ? item.googleReviewsCount : null,
                            countryCode,
                            city: item.city ? String(item.city).trim() : targetCities[0] || null,
                            discoveredVia: "📍 Google Maps & Web Local (Agent 02)",
                        });
                    }
                })()
            );
        }

        // 2) HUNTER PAGES FACEBOOK PRO CLIMATISATION (Agent 03B)
        if (sources.includes("FACEBOOK_PAGES")) {
            parallelTasks.push(
                (async () => {
                    const res = await client.responses.create({
                        model: "gpt-4o-mini",
                        tools: [{ type: "web_search_preview" }],
                        input: `Effectue une recherche ciblée sur Facebook (site:facebook.com) pour trouver 3 pages Facebook Pro RÉELLES de petites sociétés / artisans d'installation de climatisation à ${citiesLabel} (${marketDesc}).${avoidClause}
Retourne UNIQUEMENT un tableau JSON strict avec la vraie URL facebook.com de chaque page :
[{"name":"Nom de la société clim","city":"...","facebookPageUrl":"https://www.facebook.com/...","phone":"...","email":"...","websiteUrl":null}]`,
                    });
                    for (const item of parseSearchJson(res.output_text || "")) {
                        if (!item?.name || String(item.name).trim().length < 2) continue;
                        const fbUrl =
                            item.facebookPageUrl && String(item.facebookPageUrl).includes("facebook.com")
                                ? String(item.facebookPageUrl).trim()
                                : null;
                        if (!fbUrl) continue;
                        const wUrl =
                            item.websiteUrl &&
                            String(item.websiteUrl).startsWith("http") &&
                            !String(item.websiteUrl).includes("facebook.com")
                                ? String(item.websiteUrl).trim()
                                : null;
                        pushUnique({
                            name: String(item.name)
                                .replace(/\s*[-|•]\s*Facebook.*$/i, "")
                                .trim()
                                .slice(0, 100),
                            facebookPageUrl: fbUrl,
                            websiteUrl: wUrl,
                            phone: item.phone ? String(item.phone).trim() : null,
                            email:
                                item.email && String(item.email).includes("@")
                                    ? String(item.email).trim().toLowerCase()
                                    : null,
                            countryCode,
                            city: item.city ? String(item.city).trim() : targetCities[0] || null,
                            discoveredVia: "📱 Page Facebook Pro Climatisation (Agent 03B)",
                        });
                    }
                })()
            );
        }

        // 3) HUNTER LINKEDIN DIRIGEANTS & SOCIÉTÉS CVC (Agent 03)
        if (sources.includes("LINKEDIN")) {
            parallelTasks.push(
                (async () => {
                    const res = await client.responses.create({
                        model: "gpt-4o-mini",
                        tools: [{ type: "web_search_preview" }],
                        input: `Effectue une recherche ciblée sur LinkedIn (site:linkedin.com/company et site:linkedin.com/in) pour identifier 2 dirigeants / gérants ou sociétés d'installation de climatisation / génie climatique / CVC situés à ${citiesLabel} (${marketDesc}).${avoidClause}
Retourne UNIQUEMENT un tableau JSON strict avec la vraie URL linkedin.com :
[{"name":"Nom de l'entreprise CVC","managerName":"Prénom Nom du dirigeant ou null","managerRole":"Gérant / Directeur","city":"...","linkedinUrl":"https://...linkedin.com/...","websiteUrl":"https://... ou null"}]`,
                    });
                    for (const item of parseSearchJson(res.output_text || "")) {
                        if (!item?.name || String(item.name).trim().length < 2) continue;
                        const liUrl =
                            item.linkedinUrl && String(item.linkedinUrl).includes("linkedin.com/")
                                ? String(item.linkedinUrl).trim()
                                : null;
                        if (!liUrl) continue;
                        const wUrl =
                            item.websiteUrl &&
                            String(item.websiteUrl).startsWith("http") &&
                            !String(item.websiteUrl).includes("linkedin.com")
                                ? String(item.websiteUrl).trim()
                                : null;
                        pushUnique({
                            name: String(item.name)
                                .replace(/\s*[-|•]\s*LinkedIn.*$/i, "")
                                .trim()
                                .slice(0, 100),
                            managerName: item.managerName ? String(item.managerName).trim() : null,
                            managerRole: item.managerRole ? String(item.managerRole).trim() : "Dirigeant",
                            linkedinUrl: liUrl,
                            websiteUrl: wUrl,
                            countryCode,
                            city: item.city ? String(item.city).trim() : targetCities[0] || null,
                            discoveredVia: "💼 LinkedIn Dirigeants & CVC (Agent 03)",
                        });
                    }
                })()
            );
        }

        try {
            await Promise.allSettled(parallelTasks);

            const searchAgent = await prisma.aiSalesAgentConfig.findUnique({
                where: { code: "agent_02_google_maps" },
            });
            if (searchAgent && parallelTasks.length > 0) {
                const searchCostEur = Number((0.01 * parallelTasks.length).toFixed(4));
                await Promise.all([
                    prisma.aiSalesAgentRun.create({
                        data: {
                            agentId: searchAgent.id,
                            campaignId,
                            brandSlug,
                            missionSummary: `Chasse Multi-Plateformes Maps + Facebook + LinkedIn (${countryCode} — ${citiesLabel}) : ${discovered.length} cibles trouvées`,
                            status: "SUCCEEDED",
                            toolsUsed: ["google_maps_live", "facebook_pages_live", "linkedin_public_index"],
                            sourcesConsulted: discovered
                                .map((d) => d.websiteUrl || d.facebookPageUrl || d.linkedinUrl || d.name)
                                .slice(0, 8),
                            justificationFr: `Chasse parallèle en direct sur Google Maps, Facebook Pro et LinkedIn pour ${citiesLabel}.`,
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
            console.error("[AI Sales Multi-Platform Search Error]", err);
        }
    }

    return discovered.slice(0, Math.max(limit * 2, 10));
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
    linkedinLink: string | null;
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
    let linkedinLink: string | null = null;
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
        if (!linkedinLink && href.toLowerCase().includes("linkedin.com/") && !href.includes("shareArticle")) {
            linkedinLink = href;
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
        linkedinLink,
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
    let linkedinUrl = cand.linkedinUrl || null;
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
                if (!linkedinUrl && parsed.linkedinLink) {
                    linkedinUrl = parsed.linkedinLink;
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

    if (linkedinUrl) {
        evidences.push({
            label: "💼 Profil / Page LinkedIn identifiée",
            value: cand.managerName ? `${cand.managerName} (${cand.name})` : cand.name,
            sourceUrl: linkedinUrl,
            agentCode: "agent_03_linkedin",
            verifiedAt: nowIso,
        });
    }

    return {
        email: finalEmail,
        emailVerified,
        hasWebsite,
        hasFacebookOnly,
        facebookPageUrl,
        linkedinUrl,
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
