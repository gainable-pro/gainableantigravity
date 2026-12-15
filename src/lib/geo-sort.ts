export function normalizeExpertCountryIso(countryVal?: string | null): string {
    const raw = (countryVal || "").trim().toLowerCase();
    if (!raw || raw === "fr" || raw.includes("france")) return "FR";
    if (raw === "ma" || raw.includes("maroc") || raw.includes("morocco")) return "MA";
    if (raw === "ch" || raw.includes("suisse") || raw.includes("switzerland") || raw.includes("schweiz")) return "CH";
    if (raw === "be" || raw.includes("belgique") || raw.includes("belgium") || raw.includes("belgie")) return "BE";
    if (raw === "ca" || raw.includes("canada")) return "CA";
    if (raw === "lu" || raw.includes("luxembourg")) return "LU";
    return raw.toUpperCase();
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
