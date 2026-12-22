export function normalizeExpertCountryIso(countryVal?: string | null): string {
    const raw = (countryVal || "").trim().toLowerCase();
    if (!raw || raw === "fr" || raw.includes("france")) return "FR";
    if (raw === "ma" || raw.includes("maroc") || raw.includes("morocco")) return "MA";
    if (raw === "ch" || raw.includes("suisse") || raw.includes("switzerland") || raw.includes("schweiz")) return "CH";
    if (raw === "be" || raw.includes("belgique") || raw.includes("belgium") || raw.includes("belgie")) return "BE";
    if (raw === "ca" || raw.includes("canada") || raw.includes("quebec") || raw.includes("québec")) return "CA";
    if (raw === "gb" || raw === "uk" || raw.includes("united kingdom") || raw.includes("royaume-uni") || raw.includes("england")) return "GB";
    if (raw === "us" || raw === "usa" || raw.includes("united states") || raw.includes("états-unis") || raw.includes("etats-unis")) return "US";
    if (raw === "de" || raw.includes("germany") || raw.includes("deutschland") || raw.includes("allemagne")) return "DE";
    if (raw === "es" || raw.includes("spain") || raw.includes("espagne") || raw.includes("españa") || raw.includes("espana")) return "ES";
    if (raw === "it" || raw.includes("italy") || raw.includes("italie") || raw.includes("italia")) return "IT";
    if (raw === "fi" || raw.includes("finland") || raw.includes("finlande") || raw.includes("suomi")) return "FI";
    if (raw === "au" || raw.includes("australia") || raw.includes("australie")) return "AU";
    if (raw === "sa" || raw.includes("saudi") || raw.includes("arabie saoudite")) return "SA";
    if (raw === "ae" || raw === "uae" || raw.includes("emirates") || raw.includes("émirats") || raw.includes("emirats") || raw.includes("dubai")) return "AE";
    if (raw === "qa" || raw.includes("qatar")) return "QA";
    if (raw === "lu" || raw.includes("luxembourg")) return "LU";
    if (raw === "pt" || raw.includes("portugal")) return "PT";
    if (raw === "nl" || raw.includes("netherlands") || raw.includes("pays-bas")) return "NL";
    if (raw === "at" || raw.includes("austria") || raw.includes("autriche")) return "AT";
    return raw.toUpperCase();
}

export interface MapViewport {
    center: [number, number];
    zoom: number;
}

export const COUNTRY_ISO_MAP_VIEWS: Record<string, MapViewport> = {
    FR: { center: [46.603354, 1.888334], zoom: 6 },
    MA: { center: [32.2, -6.8], zoom: 6 },
    CH: { center: [46.8182, 8.2275], zoom: 7 },
    BE: { center: [50.5039, 4.4699], zoom: 7 },
    GB: { center: [54.2, -2.5], zoom: 6 },
    US: { center: [39.5, -96.5], zoom: 4 },
    CA: { center: [50.5, -88.0], zoom: 4 },
    DE: { center: [51.1657, 10.4515], zoom: 6 },
    ES: { center: [40.2, -3.7], zoom: 6 },
    IT: { center: [42.2, 12.5], zoom: 6 },
    FI: { center: [63.5, 25.8], zoom: 5 },
    AU: { center: [-26.5, 134.5], zoom: 4 },
    SA: { center: [24.2, 44.5], zoom: 5 },
    AE: { center: [24.3, 54.5], zoom: 7 },
    QA: { center: [25.35, 51.25], zoom: 8 },
    LU: { center: [49.8153, 6.1296], zoom: 9 },
    PT: { center: [39.5, -8.0], zoom: 6 },
    NL: { center: [52.1326, 5.2913], zoom: 7 },
    AT: { center: [47.5162, 14.5501], zoom: 7 },
};

export function getCountryMapView(
    countryOrIso?: string | null,
    fallback?: { center: number[]; zoom: number }
): MapViewport {
    if (countryOrIso && countryOrIso.trim()) {
        const iso = normalizeExpertCountryIso(countryOrIso);
        if (COUNTRY_ISO_MAP_VIEWS[iso]) {
            return COUNTRY_ISO_MAP_VIEWS[iso];
        }
    }
    if (fallback && Array.isArray(fallback.center) && fallback.center.length >= 2) {
        return {
            center: [fallback.center[0], fallback.center[1]],
            zoom: fallback.zoom,
        };
    }
    return COUNTRY_ISO_MAP_VIEWS.FR;
}

export function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export function shuffleArray<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
    }
    return copy;
}

export interface GeoSortOptions {
    ipCountry?: string | null;
    ipLat?: number;
    ipLng?: number;
    nearbyRadiusKm?: number;
}

/**
 * 3-Tier Geo-IP Sorting:
 *  1. Nearby visitor's IP (<= nearbyRadiusKm AND in the visitor's country), ordered closest first
 *     (with random tie-breaking within 15 km bands so pros in the same city rotate fairly).
 *  2. Remaining companies in the SAME country as the visitor's IP, shuffled randomly.
 *  3. Companies from OTHER countries, shuffled randomly at the end.
 */
export function sortExpertsByIpGeo<
    T extends {
        country?: string | null;
        pays?: string | null;
        lat?: number | null;
        lng?: number | null;
    }
>(pool: T[], opts: GeoSortOptions = {}): T[] {
    if (!pool || pool.length <= 1) return pool || [];

    const requestedCountry = normalizeExpertCountryIso(opts.ipCountry || "FR");
    const hasSameCountryInPool = pool.some(
        (e) => normalizeExpertCountryIso(e.country ?? e.pays) === requestedCountry
    );
    // If visitor connects from a country with 0 companies in DB (e.g. LU/CH/BE), default primary country bucket to FR
    const targetCountry = hasSameCountryInPool ? requestedCountry : "FR";

    const hasIpCoords =
        typeof opts.ipLat === "number" &&
        typeof opts.ipLng === "number" &&
        Number.isFinite(opts.ipLat) &&
        Number.isFinite(opts.ipLng) &&
        !(opts.ipLat === 0 && opts.ipLng === 0);

    const nearbyRadiusKm = opts.nearbyRadiusKm ?? 130;

    const tier1Nearby: Array<{ item: T; distKm: number; jitter: number }> = [];
    const tier2SameCountryRest: T[] = [];
    const tier3OtherCountries: T[] = [];

    for (const item of pool) {
        const itemCountry = normalizeExpertCountryIso(item.country ?? item.pays);
        const eLat = typeof item.lat === "number" ? item.lat : 0;
        const eLng = typeof item.lng === "number" ? item.lng : 0;
        const hasExpCoords = Number.isFinite(eLat) && Number.isFinite(eLng) && !(eLat === 0 && eLng === 0);

        // Allow cross-border proximity (e.g. Geneva/Brussels IP near French border pro) OR same-country proximity
        if (hasIpCoords && hasExpCoords) {
            const distKm = haversineDistanceKm(opts.ipLat!, opts.ipLng!, eLat, eLng);
            if (distKm <= nearbyRadiusKm && (itemCountry === targetCountry || !hasSameCountryInPool)) {
                tier1Nearby.push({ item, distKm, jitter: Math.random() });
                continue;
            }
        }

        if (itemCountry === targetCountry) {
            tier2SameCountryRest.push(item);
        } else {
            tier3OtherCountries.push(item);
        }
    }

    // Sort Tier 1 by 15 km proximity bands + random tie-breaker inside the same city/band
    tier1Nearby.sort((a, b) => {
        const bandA = Math.floor(a.distKm / 15);
        const bandB = Math.floor(b.distKm / 15);
        if (bandA !== bandB) return bandA - bandB;
        return a.jitter - b.jitter;
    });

    return [
        ...tier1Nearby.map((x) => x.item),
        ...shuffleArray(tier2SameCountryRest),
        ...shuffleArray(tier3OtherCountries),
    ];
}
