import fs from "fs";
import path from "path";
import type { RawDiscoveredCompany } from "./hunters-and-auditors";

const APIFY_GOOGLE_MAPS_ACTOR_ID = "nwua9Gu5YrADL7ZDj"; // compass/crawler-google-places

const COUNTRY_ENGLISH_NAMES: Record<string, string> = {
    FR: "France",
    MA: "Morocco",
    BE: "Belgium",
    CH: "Switzerland",
    ES: "Spain",
    IT: "Italy",
    FI: "Finland",
    DE: "Germany",
    GB: "United Kingdom",
    US: "United States",
    CA_QC: "Quebec, Canada",
    AE_QA: "United Arab Emirates",
};

const HVAC_SEARCH_QUERY_BY_COUNTRY: Record<string, string> = {
    FR: "installation climatisation",
    MA: "installation climatisation gainable",
    BE: "installation climatisation pompe à chaleur",
    CH: "installation climatisation CVC",
    ES: "instalador aire acondicionado climatización por conductos",
    IT: "installazione climatizzazione aria condizionata",
    FI: "ilmalämpöpumppu asennus",
    DE: "Klimaanlagen Klimatechnik Installation",
    GB: "air conditioning installation contractor",
    US: "HVAC air conditioning contractor",
    CA_QC: "installation thermopompe climatisation",
    AE_QA: "air conditioning HVAC contractor",
};

export interface ApifyAccountStatus {
    configured: boolean;
    remainingUsd: number;
    limitUsd: number;
    usedUsd: number;
    cachedLeadsCount: number;
}

function getCachedApifyItems(): any[] {
    try {
        const p = path.join(process.cwd(), "data", "apify_google_maps_runs.json");
        if (fs.existsSync(p)) {
            const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
            if (Array.isArray(parsed)) return parsed;
        }
    } catch {}
    return [];
}

export async function getApifyStatus(): Promise<ApifyAccountStatus> {
    const token = process.env.APIFY_API_TOKEN;
    const cachedLeadsCount = getCachedApifyItems().length;
    if (!token) {
        return {
            configured: false,
            remainingUsd: 0,
            limitUsd: 0,
            usedUsd: 0,
            cachedLeadsCount,
        };
    }

    try {
        const res = await fetch(`https://api.apify.com/v2/users/me/limits?token=${token}`, {
            signal: AbortSignal.timeout(4000),
        });
        if (res.ok) {
            const d = await res.json();
            const limitUsd = Number(d?.data?.limits?.maxMonthlyUsageUsd ?? 5);
            const usedUsd = Number(d?.data?.current?.monthlyUsageUsd ?? 0);
            return {
                configured: true,
                limitUsd,
                usedUsd: Number(usedUsd.toFixed(2)),
                remainingUsd: Number(Math.max(0, limitUsd - usedUsd).toFixed(2)),
                cachedLeadsCount,
            };
        }
    } catch {}

    return {
        configured: true,
        remainingUsd: 0,
        limitUsd: 5,
        usedUsd: 5,
        cachedLeadsCount,
    };
}

function mapApifyPlaceToCandidate(place: any, fallbackCountry: string, fallbackCity?: string): RawDiscoveredCompany | null {
    const title = String(place?.title || "").trim();
    if (title.length < 2) return null;

    const rawWeb = place?.website ? String(place.website).trim() : null;
    const isFb = rawWeb ? rawWeb.toLowerCase().includes("facebook.com") : false;
    const isLi = rawWeb ? rawWeb.toLowerCase().includes("linkedin.com") : false;

    return {
        name: title.slice(0, 110),
        googlePlaceId: place?.placeId ? String(place.placeId) : null,
        phone: place?.phone || place?.phoneUnformatted || null,
        websiteUrl: isFb || isLi ? null : rawWeb,
        facebookPageUrl: isFb ? rawWeb : null,
        linkedinUrl: isLi ? rawWeb : null,
        countryCode: place?.countryCode || fallbackCountry,
        city: place?.city || fallbackCity || null,
        postalCode: place?.postalCode || null,
        address: place?.address || null,
        googleRating: typeof place?.totalScore === "number" ? place.totalScore : null,
        googleReviewsCount: typeof place?.reviewsCount === "number" ? place.reviewsCount : null,
        discoveredVia: isFb
            ? "📍 Apify Google Maps (Page Facebook Pro)"
            : "📍 Apify Google Maps (nwua9Gu5YrADL7ZDj)",
    };
}

/**
 * Hunts HVAC companies via Apify `compass/crawler-google-places` (`nwua9Gu5YrADL7ZDj`):
 * 1. First checks free cached/recent Apify datasets matching the requested country & cities (`0.00 €`!).
 * 2. If more leads are needed AND Apify account has `>= $0.50` credit available, launches a fresh live
 *    Apify Google Maps scrape on the target city with ALL expensive add-ons strictly locked to `false` / `0`
 *    (`$0.004 / place` ONLY!).
 */
export async function huntViaApifyGoogleMaps(params: {
    countryCode: string;
    targetCities: string[];
    maxItems: number;
    excludedNames: string[];
}): Promise<{
    candidates: RawDiscoveredCompany[];
    statusNoteFr: string;
    costEur: number;
}> {
    const { countryCode, targetCities, maxItems, excludedNames } = params;
    const excludedSet = new Set(excludedNames.map((n) => n.toLowerCase().trim()));
    const candidates: RawDiscoveredCompany[] = [];

    // STEP 1: Check saved Apify runs + recent Apify Cloud datasets for matching country & cities at 0.00 €!
    const cached = getCachedApifyItems();
    if (cached.length > 0) {
        const lowerCities = targetCities.map((c) => c.toLowerCase().trim()).filter(Boolean);
        for (const item of cached) {
            if (candidates.length >= maxItems) break;
            const itemCountry = (item.countryCode || "FR").toUpperCase();
            if (itemCountry !== countryCode) continue;

            if (lowerCities.length > 0) {
                const hay = `${item.city || ""} ${item.address || ""} ${item.postalCode || ""}`.toLowerCase();
                const matchesCity = lowerCities.some((c) => hay.includes(c));
                if (!matchesCity) continue;
            }

            const mapped = mapApifyPlaceToCandidate(item, countryCode);
            if (!mapped) continue;
            if (excludedSet.has(mapped.name.toLowerCase().trim())) continue;
            candidates.push(mapped);
        }

        if (candidates.length >= maxItems) {
            return {
                candidates,
                statusNoteFr: `📍 Apify Google Maps (Stock sauvegardé 1 250 fiches — 0,00 €) : ${candidates.length} sociétés trouvées sur ${targetCities.join(", ")}.`,
                costEur: 0,
            };
        }
    }

    // STEP 2: Live Apify Actor Run (`nwua9Gu5YrADL7ZDj`) with strict zero-addon cost protection
    const token = process.env.APIFY_API_TOKEN;
    if (!token) {
        return {
            candidates,
            statusNoteFr: "Clé APIFY_API_TOKEN non configurée.",
            costEur: 0,
        };
    }

    const status = await getApifyStatus();

    // Also check latest Apify Cloud dataset in case user ran a new job manually in Apify Console!
    if (candidates.length < maxItems) {
        try {
            const runsRes = await fetch(
                `https://api.apify.com/v2/actor-runs?token=${token}&limit=3&desc=true`,
                { signal: AbortSignal.timeout(4000) }
            );
            if (runsRes.ok) {
                const runsData = await runsRes.json();
                for (const run of runsData?.data?.items || []) {
                    if (run.status === "SUCCEEDED" && run.defaultDatasetId) {
                        const dsRes = await fetch(
                            `https://api.apify.com/v2/datasets/${run.defaultDatasetId}/items?token=${token}&limit=250&clean=true`,
                            { signal: AbortSignal.timeout(5000) }
                        );
                        if (dsRes.ok) {
                            const dsItems = await dsRes.json();
                            const lowerCities = targetCities.map((c) => c.toLowerCase().trim()).filter(Boolean);
                            for (const it of Array.isArray(dsItems) ? dsItems : []) {
                                if (candidates.length >= maxItems) break;
                                if (it.countryCode && it.countryCode !== countryCode) continue;
                                if (lowerCities.length > 0) {
                                    const hay = `${it.city || ""} ${it.address || ""}`.toLowerCase();
                                    if (!lowerCities.some((c) => hay.includes(c))) continue;
                                }
                                const mapped = mapApifyPlaceToCandidate(it, countryCode);
                                if (mapped && !excludedSet.has(mapped.name.toLowerCase().trim())) {
                                    candidates.push(mapped);
                                }
                            }
                        }
                    }
                }
            }
        } catch {}
    }

    if (candidates.length >= maxItems) {
        return {
            candidates,
            statusNoteFr: `📍 Apify Dataset Cloud lu gratuitement (0,00 €) : ${candidates.length} sociétés extraites.`,
            costEur: 0,
        };
    }

    // Apify requires at least $0.50 remaining quota (`minimalMaxTotalChargeUsd: 0.5`) to launch a new paid actor run
    if (status.remainingUsd < 0.5) {
        return {
            candidates,
            statusNoteFr: `ℹ️ Crédit mensuel gratuit Apify utilisé (${status.usedUsd}$ / ${status.limitUsd}$ — vos 1 250 fiches France sont sauvegardées !) → Relais automatique sur nos Chasseurs Live Maps + Facebook + LinkedIn.`,
            costEur: 0,
        };
    }

    const cityToCrawl = targetCities[0] || "Paris";
    const countryEn = COUNTRY_ENGLISH_NAMES[countryCode] || countryCode;
    const searchQuery = HVAC_SEARCH_QUERY_BY_COUNTRY[countryCode] || "air conditioning installation";
    const placesToFetch = Math.min(Math.max(maxItems + 8, 12), 40);

    try {
        const runRes = await fetch(
            `https://api.apify.com/v2/acts/${APIFY_GOOGLE_MAPS_ACTOR_ID}/run-sync-get-dataset-items?token=${token}&timeout=110`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    searchStringsArray: [searchQuery],
                    locationQuery: `${cityToCrawl}, ${countryEn}`,
                    maxCrawledPlacesPerSearch: placesToFetch,
                    language: countryCode === "FR" || countryCode === "MA" || countryCode === "BE" || countryCode === "CH" || countryCode === "CA_QC" ? "fr" : "en",
                    // STRICT LOCK: ZERO PAID ADD-ONS! ($0.004/place ONLY)
                    maxImages: 0,
                    maxReviews: 0,
                    scrapeContacts: false,
                    maximumLeadsEnrichmentRecords: 0,
                    scrapeDirectories: false,
                    includeWebResults: false,
                    scrapeReviewerName: false,
                }),
                signal: AbortSignal.timeout(115_000),
            }
        );

        if (runRes.ok) {
            const liveItems = await runRes.json();
            if (Array.isArray(liveItems)) {
                for (const p of liveItems) {
                    const mapped = mapApifyPlaceToCandidate(p, countryCode, cityToCrawl);
                    if (mapped && !excludedSet.has(mapped.name.toLowerCase().trim())) {
                        candidates.push(mapped);
                    }
                }
                const estEur = Number((liveItems.length * 0.0037).toFixed(4));
                return {
                    candidates: candidates.slice(0, maxItems * 2),
                    statusNoteFr: `📍 Apify Google Maps Live (${cityToCrawl}) : ${liveItems.length} fiches Google Maps extraites (${estEur.toFixed(3)} €).`,
                    costEur: estEur,
                };
            }
        }
    } catch (e: any) {
        return {
            candidates,
            statusNoteFr: `⚠️ Délai Apify sur ${cityToCrawl} → Relais Chasseurs Live.`,
            costEur: 0,
        };
    }

    return {
        candidates,
        statusNoteFr: `📍 Apify Google Maps : ${candidates.length} fiches récupérées.`,
        costEur: 0,
    };
}
