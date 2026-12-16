import { CITIES_100, CityData } from '@/data/cities-100';
import { CITIES_EXTENDED } from '@/data/cities-extended';
import { CITIES_MEDIUM } from '@/data/cities-medium';
import { normalizeCountryIso } from '@/lib/seo-directory';

export type TerritoryKind = 'FR_METRO' | 'DOM' | 'PF_PACIFIC' | 'CH' | 'BE' | 'MA';

export interface TerritoryRegulatoryConfig {
    kind: TerritoryKind;
    countryIso: 'FR' | 'CH' | 'BE' | 'MA';
    currencySymbol: string;
    currencyCode: 'EUR' | 'CHF' | 'MAD' | 'XPF';
    normLabel: string;
    normZoneBadge: string;
    aidTitle: string;
    aidDescription: string;
    proCertLabel: string;
    energyAuditLabel: string;
    isTropical: boolean;
}

export interface LocalContextData {
    cityName: string;
    citySlug?: string;
    department: string;
    region: string;
    territory: TerritoryRegulatoryConfig;
    climateZone: string;
    re2020Zone: string;
    summerPeakTemp: string;
    winterMinTemp: string;
    copEst: string;
    seerEst: string;
    estimatedSavingsPct: string;
    catchphrase: string;
    housingTip: string;
    priceEstimates: {
        t1t2: string;
        t3t4: string;
        villa: string;
    };
    dpeImpact: string;
    re2020Compliance: string;
    keyPoints: string[];
    localFaqs: { question: string; response: string }[];
}

// Unified O(1) lookup map across all cities in FR, DOM-TOM, CH, BE, MA
const RAW_ALL_CITIES: CityData[] = [...CITIES_100, ...CITIES_EXTENDED, ...CITIES_MEDIUM];
const uniqueCitiesBySlug = new Map<string, CityData>();
const cityLookupMap = new Map<string, CityData>();

RAW_ALL_CITIES.forEach((c) => {
    if (!c) return;
    if (c.slug && !uniqueCitiesBySlug.has(c.slug)) {
        uniqueCitiesBySlug.set(c.slug, c);
    }
    if (c.name) cityLookupMap.set(c.name.trim().toLowerCase(), c);
    if (c.slug) cityLookupMap.set(c.slug.trim().toLowerCase(), c);
});

export const DEDUPED_ALL_CITIES: CityData[] = Array.from(uniqueCitiesBySlug.values());

export function capitalizeSentence(text?: string | null): string {
    const t = (text || '').trim();
    if (!t) return '';
    return t.charAt(0).toUpperCase() + t.slice(1);
}

const PACIFIC_DEPTS = new Set(['986', '987', '988']);
const DOM_DEPTS = new Set(['971', '972', '973', '974', '976', '977', '978']);

export function resolveTerritoryConfig(city?: Partial<CityData> | null, fallbackCountry?: string | null): TerritoryRegulatoryConfig {
    const rawCountry = city?.country || (fallbackCountry ? normalizeCountryIso(fallbackCountry, 'FR') : 'FR');
    const dept = (city?.department || '').trim();
    const region = (city?.region || '').toLowerCase();

    if (rawCountry === 'CH') {
        return {
            kind: 'CH',
            countryIso: 'CH',
            currencySymbol: 'CHF',
            currencyCode: 'CHF',
            normLabel: 'Normes MoPEC / MuKEn & Standard Minergie',
            normZoneBadge: 'Normes cantonales MoPEC / Minergie',
            aidTitle: 'Programme Bâtiments',
            aidDescription:
                'Subventions cantonales et fédérales disponibles selon le canton pour le remplacement de chauffages fossiles ou électriques par une pompe à chaleur certifiée.',
            proCertLabel: 'spécialistes CVC certifiés (FWS / autorisation OORRChim)',
            energyAuditLabel: 'CECB (Certificat Énergétique Cantonal des Bâtiments)',
            isTropical: false,
        };
    }

    if (rawCountry === 'BE') {
        return {
            kind: 'BE',
            countryIso: 'BE',
            currencySymbol: '€',
            currencyCode: 'EUR',
            normLabel: 'Réglementation PEB / EPC',
            normZoneBadge: 'Performance Énergétique PEB',
            aidTitle: 'Primes Régionales PEB & TVA 6 %',
            aidDescription:
                'Selon votre région (Primes Renolution à Bruxelles, Primes Habitation en Wallonie, Mijn VerbouwPremie en Flandre) et TVA réduite à 6 % pour les logements de plus de 10 ans.',
            proCertLabel: 'techniciens frigoristes agréés (Bruxelles Environnement / SPW / Vlaanderen)',
            energyAuditLabel: 'certificat PEB (Performance Énergétique des Bâtiments)',
            isTropical: false,
        };
    }

    if (rawCountry === 'MA') {
        return {
            kind: 'MA',
            countryIso: 'MA',
            currencySymbol: 'MAD',
            currencyCode: 'MAD',
            normLabel: 'Règlement Thermique RTCM (AMEE) & Recommandations AMPF',
            normZoneBadge: 'Norme RTCM / AMEE • Maroc',
            aidTitle: 'Sobriété Énergétique Inverter T3',
            aidDescription:
                'Réduction jusqu’à 45 % sur la facture d’électricité grâce aux compresseurs Inverter haute efficacité conformes aux orientations de l’AMEE et de l’AMPF.',
            proCertLabel: 'entreprises CVC et frigoristes qualifiés (AMPF)',
            energyAuditLabel: 'bilan thermique conforme au RTCM (AMEE)',
            isTropical: false,
        };
    }

    if (
        PACIFIC_DEPTS.has(dept) ||
        region.includes('polynésie') ||
        region.includes('nouvelle-calédonie') ||
        region.includes('wallis')
    ) {
        return {
            kind: 'PF_PACIFIC',
            countryIso: 'FR',
            currencySymbol: 'XPF',
            currencyCode: 'XPF',
            normLabel: 'Réglementation énergétique locale & Climat tropical océanique',
            normZoneBadge: 'Climat Tropical Insulaire • Pacifique',
            aidTitle: 'Haute Efficacité Inverter & Déshumidification',
            aidDescription:
                'Réduction de la consommation électrique de refroidissement et traitement anti-corrosion marin adapté aux environnements insulaires du Pacifique.',
            proCertLabel: 'frigoristes habilités (attestation de capacité fluides frigorigènes)',
            energyAuditLabel: 'bilan frigorifique et hygrométrique tropical',
            isTropical: true,
        };
    }

    if (
        DOM_DEPTS.has(dept) ||
        region.includes('guadeloupe') ||
        region.includes('martinique') ||
        region.includes('guyane') ||
        region.includes('réunion') ||
        region.includes('mayotte') ||
        region.includes('saint-barth') ||
        region.includes('saint-martin')
    ) {
        return {
            kind: 'DOM',
            countryIso: 'FR',
            currencySymbol: '€',
            currencyCode: 'EUR',
            normLabel: 'Réglementation Thermique Outre-Mer (RTAA DOM)',
            normZoneBadge: 'Climat Tropical • RTAA DOM',
            aidTitle: 'Primes CEE Outre-Mer & Agir Plus',
            aidDescription:
                'Dispositifs d’économies d’énergie Outre-Mer (primes Agir Plus EDF / CEE) pour l’installation de climatiseurs Inverter à haut rendement SEER.',
            proCertLabel: 'techniciens frigoristes habilités (attestation de capacité fluides)',
            energyAuditLabel: 'diagnostic thermique Outre-Mer (RTAA DOM)',
            isTropical: true,
        };
    }

    return {
        kind: 'FR_METRO',
        countryIso: 'FR',
        currencySymbol: '€',
        currencyCode: 'EUR',
        normLabel: 'Réglementation Environnementale RE2020',
        normZoneBadge: 'Zone RE2020',
        aidTitle: "MaPrimeRénov' & Primes CEE",
        aidDescription:
            "Éligibilité aux Certificats d'Économies d'Énergie (CEE) et aides à la rénovation selon la technologie installée par un professionnel certifié RGE.",
        proCertLabel: 'artisans certifiés RGE QualiPAC et frigoristes habilités',
        energyAuditLabel: 'Diagnostic de Performance Énergétique (DPE)',
        isTropical: false,
    };
}

// Geographic centroids for all metropolitan & overseas French departments [lat, lng]
const DEPT_CENTROIDS: Record<string, [number, number]> = {
    '01': [46.10, 5.35], '02': [49.56, 3.62], '03': [46.39, 3.19], '04': [44.09, 6.24], '05': [44.66, 6.26],
    '06': [43.94, 7.12], '07': [44.75, 4.42], '08': [49.62, 4.64], '09': [42.93, 1.50], '10': [48.30, 4.08],
    '11': [43.10, 2.41], '12': [44.28, 2.68], '13': [43.54, 5.09], '14': [49.10, -0.36], '15': [45.05, 2.67],
    '16': [45.72, 0.16], '17': [45.78, -0.77], '18': [47.07, 2.49], '19': [45.36, 1.88], '2A': [41.87, 8.98],
    '2B': [42.42, 9.21], '20': [42.04, 9.01], '21': [47.42, 4.77], '22': [48.44, -2.86], '23': [46.09, 2.02],
    '24': [45.10, 0.74], '25': [47.17, 6.36], '26': [44.68, 5.17], '27': [49.11, 0.99], '28': [48.39, 1.37],
    '29': [48.26, -4.06], '30': [43.99, 4.18], '31': [43.36, 1.18], '32': [43.69, 0.45], '33': [44.83, -0.58],
    '34': [43.58, 3.37], '35': [48.15, -1.64], '36': [46.78, 1.58], '37': [47.26, 0.69], '38': [45.26, 5.59],
    '39': [46.73, 5.70], '40': [43.97, -0.78], '41': [47.62, 1.43], '42': [45.73, 4.17], '43': [45.13, 3.81],
    '44': [47.36, -1.68], '45': [47.91, 2.34], '46': [44.62, 1.61], '47': [44.37, 0.46], '48': [44.52, 3.50],
    '49': [47.39, -0.56], '50': [49.09, -1.33], '51': [48.95, 4.24], '52': [48.11, 5.23], '53': [48.15, -0.66],
    '54': [48.79, 6.17], '55': [49.01, 5.38], '56': [47.85, -2.81], '57': [49.04, 6.66], '58': [47.12, 3.51],
    '59': [50.45, 3.22], '60': [49.41, 2.43], '61': [48.62, 0.13], '62': [50.49, 2.29], '63': [45.73, 3.14],
    '64': [43.26, -0.76], '65': [43.05, 0.16], '66': [42.60, 2.52], '67': [48.67, 7.55], '68': [47.86, 7.28],
    '69': [45.87, 4.64], '70': [47.64, 6.09], '71': [46.66, 4.54], '72': [47.99, 0.22], '73': [45.48, 6.44],
    '74': [46.03, 6.43], '75': [48.86, 2.35], '76': [49.66, 1.03], '77': [48.63, 2.93], '78': [48.82, 1.84],
    '79': [46.55, -0.32], '80': [49.96, 2.29], '81': [43.79, 2.17], '82': [44.09, 1.35], '83': [43.40, 6.22],
    '84': [43.99, 5.15], '85': [46.67, -1.30], '86': [46.56, 0.46], '87': [45.89, 1.24], '88': [48.20, 6.38],
    '89': [47.84, 3.56], '90': [47.63, 6.93], '91': [48.52, 2.24], '92': [48.84, 2.25], '93': [48.91, 2.48],
    '94': [48.78, 2.47], '95': [49.08, 2.13],
    '971': [16.25, -61.55], '972': [14.64, -61.02], '973': [4.92, -52.31], '974': [-21.11, 55.53],
    '976': [-12.82, 45.16], '977': [17.90, -62.83], '978': [18.07, -63.05], '986': [-13.28, -176.17],
    '987': [-17.55, -149.56], '988': [-22.27, 166.45],
};

// Exact GPS coordinates for Moroccan, Belgian, and Swiss cities & provinces so 80km Haversine meshing works seamlessly
const INTL_CITY_COORDS: Record<string, [number, number]> = {
    // Maroc (MA)
    'casablanca': [33.5731, -7.5898], 'mohammedia': [33.6866, -7.3830], 'ain-harrouda': [33.6372, -7.4483],
    'bouskoura': [33.4489, -7.6486], 'dar-bouazza': [33.5256, -7.8189], 'nouaceur': [33.3667, -7.6167],
    'mediouna': [33.4525, -7.5150], 'tit-mellil': [33.5553, -7.4822], 'had-soualem': [33.4181, -7.8483],
    'sidi-rahal': [33.4739, -7.9511], 'berrechid': [33.2655, -7.5875], 'settat': [33.0010, -7.6166],
    'benslimane': [33.6125, -7.1211], 'bouznika': [33.7894, -7.1597], 'el-jadida': [33.2316, -8.5007],
    'azemmour': [33.2878, -8.3422], 'sidi-bennour': [32.6524, -8.4277],
    'rabat': [34.0209, -6.8416], 'sale': [34.0531, -6.7985], 'temara': [33.9267, -6.9122],
    'harhoura': [33.9417, -6.9539], 'skhirat': [33.8525, -7.0317], 'kenitra': [34.2610, -6.5802],
    'mehdia': [34.2597, -6.6639], 'sidi-yahya-el-gharb': [34.3058, -6.3058], 'sidi-slimane': [34.2648, -5.9260],
    'sidi-kacem': [34.2215, -5.7078], 'tiflet': [33.8947, -6.3065], 'khemisset': [33.8240, -6.0663],
    'marrakech': [31.6295, -7.9811], 'tahanaout': [31.3517, -7.9508], 'ait-ourir': [31.5644, -7.6628],
    'benguerir': [32.2358, -7.9536], 'chichaoua': [31.5439, -8.7636], 'safi': [32.2994, -9.2372],
    'essaouira': [31.5085, -9.7595],
    'tanger': [35.7595, -5.8340], 'gzenaya': [35.7025, -5.8950], 'asilah': [35.4652, -6.0348],
    'ksar-sghir': [35.8431, -5.5586], 'tetouan': [35.5785, -5.3684], 'martil': [35.6166, -5.2752],
    'mdiq': [35.6858, -5.3253], 'fnideq': [35.8491, -5.3535], 'oued-laou': [35.4414, -5.0836],
    'chefchaouen': [35.1688, -5.2636], 'larache': [35.1932, -6.1557], 'ksar-el-kebir': [35.0004, -5.9038],
    'al-hoceima': [35.2517, -3.9372],
    'agadir': [30.4278, -9.5981], 'inezgane': [30.3558, -9.5364], 'ait-melloul': [30.3342, -9.4972],
    'dcheira-el-jihadia': [30.3714, -9.5378], 'taghazout': [30.5447, -9.7092], 'biougra': [30.2144, -9.3708],
    'taroudant': [30.4703, -8.8770], 'tiznit': [29.6974, -9.7316],
    'oujda': [34.6814, -1.9086], 'berkane': [34.9200, -2.3200], 'saidia': [35.0889, -2.2336],
    'nador': [35.1681, -2.9335],
    'fes': [34.0181, -5.0078], 'meknes': [33.8935, -5.5547], 'sefrou': [33.8305, -4.8353],
    'ifrane': [33.5228, -5.1110], 'azrou': [33.4344, -5.2213], 'taza': [34.2100, -4.0100],
    'khouribga': [32.8811, -6.9063], 'beni-mellal': [32.3373, -6.3498],
    'ouarzazate': [30.9189, -6.8934], 'errachidia': [31.9314, -4.4244], 'guelmim': [28.9870, -10.0574],
    'laayoune': [27.1536, -13.2033], 'dakhla': [23.6848, -15.9580],
    // Belgique (BE)
    'bruxelles': [50.8503, 4.3517], 'ixelles': [50.8333, 4.3667], 'schaerbeek': [50.8676, 4.3737],
    'anderlecht': [50.8366, 4.3082], 'uccle': [50.8035, 4.3338], 'woluwe-saint-lambert': [50.8484, 4.4267],
    'forest': [50.8115, 4.3182], 'jette': [50.8797, 4.3242], 'saint-gilles-be': [50.8267, 4.3457],
    'etterbeek': [50.8361, 4.3861], 'evere': [50.8720, 4.4034],
    'waterloo': [50.7147, 4.3991], 'braine-l-alleud': [50.6838, 4.3678], 'ottignies-louvain-la-neuve': [50.6681, 4.6111],
    'wavre': [50.7172, 4.6114], 'nivelles': [50.5976, 4.3285], 'tubize': [50.6905, 4.2016], 'rixensart': [50.7123, 4.5332],
    'charleroi': [50.4108, 4.4446], 'mons': [50.4542, 3.9567], 'la-louviere': [50.4796, 4.1852],
    'tournai': [50.6056, 3.3880], 'mouscron': [50.7449, 3.2064], 'binche': [50.4116, 4.1647],
    'courcelles': [50.4646, 4.3747], 'ath': [50.6305, 3.7789], 'soignies': [50.5790, 4.0713],
    'chatelet': [50.4040, 4.5276], 'fleurus': [50.4832, 4.5495],
    'liege': [50.6326, 5.5797], 'seraing': [50.5836, 5.5011], 'verviers': [50.5891, 5.8624],
    'huy': [50.5189, 5.2328], 'waremme': [50.6980, 5.2552], 'eupen': [50.6279, 6.0365],
    'saint-nicolas-be': [50.6285, 5.5322], 'ans': [50.6621, 5.5205], 'herstal': [50.6683, 5.6301],
    'flemalle': [50.6009, 5.4704], 'chaudfontaine': [50.5855, 5.6431], 'vise': [50.7377, 5.6948],
    'namur': [50.4674, 4.8720], 'dinant': [50.2606, 4.9122], 'ciney': [50.2968, 5.0998],
    'gembloux': [50.5616, 4.6944], 'andenne': [50.4883, 5.0950], 'sambreville': [50.4401, 4.6368],
    'arlon': [49.6833, 5.8167], 'bastogne': [50.0000, 5.7167], 'marche-en-famenne': [50.2268, 5.3442],
};

const INTL_DEPT_CENTROIDS: Record<string, [number, number]> = {
    'BE:BRU': [50.8503, 4.3517], 'BE:BW': [50.6800, 4.4500], 'BE:HT': [50.4800, 4.0500],
    'BE:LGE': [50.6200, 5.5800], 'BE:NAM': [50.4600, 4.8700], 'BE:LUX': [49.9500, 5.5500],
    'CH:GE': [46.2044, 6.1432], 'CH:VD': [46.5197, 6.6323], 'CH:VS': [46.2331, 7.3606],
    'CH:FR': [46.8065, 7.1620], 'CH:NE': [46.9900, 6.9293], 'CH:JU': [47.3667, 7.3500], 'CH:BE': [47.1368, 7.2468],
};

function stripAccentsLower(s?: string | null): string {
    return (s || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function haversineKm(a: [number, number], b: [number, number]): number {
    const R = 6371;
    const dLat = ((b[0] - a[0]) * Math.PI) / 180;
    const dLon = ((b[1] - a[1]) * Math.PI) / 180;
    const sinLat = Math.sin(dLat / 2);
    const sinLon = Math.sin(dLon / 2);
    const h =
        sinLat * sinLat +
        Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * sinLon * sinLon;
    return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function extractDepartmentFromExpert(expert: {
    code_postal?: string | null;
    ville?: string | null;
    pays?: string | null;
}): string {
    const country = normalizeCountryIso(expert.pays, 'FR');
    if (country !== 'FR') return '';
    const combined = `${expert.code_postal || ''} ${expert.ville || ''}`;
    const m = combined.match(/\b(\d{5})\b/);
    if (!m) return '';
    const cp = m[1];
    if (cp.startsWith('97') || cp.startsWith('98')) return cp.slice(0, 3);
    if (cp.startsWith('20')) {
        const num = parseInt(cp, 10);
        return num < 20200 ? '2A' : '2B';
    }
    return cp.slice(0, 2);
}

function isCorsicaDept(dept: string): boolean {
    return dept === '2A' || dept === '2B' || dept === '20';
}

/**
 * Returns strictly same-country, geographically nearby (<= maxRadiusKm or same department)
 * HVAC / thermal engineering professionals for a city.
 * Never returns DPE-only diagnosticians on HVAC pages and never cross-backfills countries or DOM-TOM.
 */
export function findNearbyHvacExpertsForCity<T extends {
    slug: string;
    ville?: string | null;
    code_postal?: string | null;
    pays?: string | null;
    lat?: number | null;
    lng?: number | null;
    expert_type?: string | null;
    is_labeled?: boolean;
}>(city: CityData, allActiveExperts: T[], maxRadiusKm: number = 80): T[] {
    const territory = resolveTerritoryConfig(city);
    const cityDept = (city.department || '').trim();
    const cityNameNorm = stripAccentsLower(city.name);
    const cityIsCorsica = isCorsicaDept(cityDept);
    const cityCoords: [number, number] | undefined =
        (city.slug ? INTL_CITY_COORDS[city.slug] : undefined) ||
        INTL_DEPT_CENTROIDS[`${territory.countryIso}:${cityDept}`] ||
        (territory.countryIso === 'FR' ? DEPT_CENTROIDS[cityDept] : undefined);

    const scored: Array<{ expert: T; distance: number }> = [];

    for (const exp of allActiveExperts) {
        // 1. Exclude DPE-only real estate diagnosticians from HVAC installer pages
        if (exp.expert_type === 'diagnostics_dpe') continue;

        // 2. Strict country equality
        const expCountry = normalizeCountryIso(exp.pays, 'FR');
        if (expCountry !== territory.countryIso) continue;

        const expVilleNorm = stripAccentsLower(exp.ville);
        const expDept = extractDepartmentFromExpert(exp);

        // 3. Overseas isolation (DOM-TOM & Pacific never match metropolitan France and vice versa)
        if (territory.kind === 'DOM' || territory.kind === 'PF_PACIFIC') {
            if (expDept !== cityDept && !expVilleNorm.includes(cityNameNorm)) continue;
            scored.push({ expert: exp, distance: expVilleNorm.includes(cityNameNorm) ? 0 : 15 });
            continue;
        }

        if (territory.kind === 'FR_METRO') {
            if (DOM_DEPTS.has(expDept) || PACIFIC_DEPTS.has(expDept)) continue;
            // Corsica sea boundary isolation
            const expIsCorsica = isCorsicaDept(expDept);
            if (cityIsCorsica !== expIsCorsica) continue;
        }

        // 4. Exact city match (within same country)
        if (
            expVilleNorm &&
            !/^\d+$/.test(expVilleNorm) &&
            (expVilleNorm === cityNameNorm ||
                expVilleNorm.startsWith(`${cityNameNorm} `) ||
                expVilleNorm.startsWith(`${cityNameNorm}-`))
        ) {
            scored.push({ expert: exp, distance: 0 });
            continue;
        }

        // 5. Same department match (for FR_METRO)
        if (territory.kind === 'FR_METRO' && cityDept && expDept && expDept === cityDept) {
            scored.push({ expert: exp, distance: 12 });
            continue;
        }

        // 6. Haversine distance check <= maxRadiusKm
        const hasValidExpCoords =
            typeof exp.lat === 'number' &&
            typeof exp.lng === 'number' &&
            (exp.lat !== 0 || exp.lng !== 0) &&
            // Sanity check against mis-geocoded coords outside country bounding box
            (territory.countryIso !== 'FR' || (exp.lat >= 41 && exp.lat <= 51.5 && exp.lng >= -5.5 && exp.lng <= 9.8));

        const expCoords: [number, number] | undefined = hasValidExpCoords
            ? [exp.lat!, exp.lng!]
            : (expDept ? DEPT_CENTROIDS[expDept] : undefined);

        if (cityCoords && expCoords) {
            const dist = haversineKm(cityCoords, expCoords);
            if (dist <= maxRadiusKm) {
                scored.push({ expert: exp, distance: dist });
            }
        }
    }

    scored.sort((a, b) => {
        if (Math.abs(a.distance - b.distance) > 5) return a.distance - b.distance;
        if (a.expert.is_labeled !== b.expert.is_labeled) return a.expert.is_labeled ? -1 : 1;
        return a.distance - b.distance;
    });

    return scored.map((s) => s.expert);
}

// Primary metropolitan & capital hubs eligible for indexation even before local density reaches 100%
const PRIMARY_METROPOLITAN_HUBS = new Set([
    'paris', 'marseille', 'lyon', 'toulouse', 'nice', 'nantes', 'montpellier', 'strasbourg',
    'bordeaux', 'lille', 'rennes', 'reims', 'toulon', 'saint-etienne', 'le-havre', 'grenoble',
    'dijon', 'angers', 'nimes', 'villeurbanne', 'aix-en-provence', 'clermont-ferrand', 'le-mans',
    'brest', 'tours', 'amiens', 'limoges', 'annecy', 'perpignan', 'metz', 'besancon', 'orleans',
    'rouen', 'mulhouse', 'caen', 'nancy', 'avignon', 'poitiers', 'versailles', 'pau',
    'la-rochelle', 'cannes', 'antibes', 'biarritz', 'bayonne',
]);

const PRIMARY_MOROCCO_HUBS = new Set([
    'casablanca', 'rabat', 'marrakech', 'tanger', 'agadir', 'fes',
]);

/**
 * SEO Quality Gate for /climatisation/[city] and sitemap.xml:
 * Indexable ONLY if >= 1 genuine nearby verified HVAC/BET pro exists within 80 km in the same country,
 * OR if the city is a major primary metropolitan hub (excludes empty micro-communes & 0-pro foreign towns).
 */
export function shouldIndexCityPage(
    city: CityData,
    allActiveExperts: Array<{
        slug: string;
        ville?: string | null;
        code_postal?: string | null;
        pays?: string | null;
        lat?: number | null;
        lng?: number | null;
        expert_type?: string | null;
        is_labeled?: boolean;
    }>,
    isMoroccoHost: boolean = false
): boolean {
    const territory = resolveTerritoryConfig(city);

    if (isMoroccoHost) {
        if (territory.countryIso !== 'MA') return false;
        if (PRIMARY_MOROCCO_HUBS.has(city.slug)) return true;
        return findNearbyHvacExpertsForCity(city, allActiveExperts, 80).length >= 1;
    }

    // On gainable.fr: Moroccan cities belong to gainable.ma canonical
    if (territory.countryIso === 'MA') {
        return false;
    }

    const nearbyCount = findNearbyHvacExpertsForCity(city, allActiveExperts, 80).length;
    if (nearbyCount >= 1) return true;

    if (territory.kind === 'FR_METRO' && PRIMARY_METROPOLITAN_HUBS.has(city.slug)) {
        return true;
    }

    return false;
}

/**
 * Same-country & regional geographic neighbors for internal linking (never cross-country alphabetical).
 */
export function getGeographicNeighborCities(cityOrName?: CityData | string | null, limit = 6): CityData[] {
    if (!cityOrName) return [];
    const current =
        typeof cityOrName === 'string'
            ? cityLookupMap.get(cityOrName.trim().toLowerCase())
            : cityOrName;
    if (!current) return [];

    const currentCountry = current.country || 'FR';
    const currentTerritory = resolveTerritoryConfig(current);

    const sameDept = DEDUPED_ALL_CITIES.filter(
        (c) =>
            c.slug !== current.slug &&
            (c.country || 'FR') === currentCountry &&
            c.department === current.department &&
            resolveTerritoryConfig(c).kind === currentTerritory.kind
    );
    if (sameDept.length >= limit) return sameDept.slice(0, limit);

    const sameRegion = DEDUPED_ALL_CITIES.filter(
        (c) =>
            c.slug !== current.slug &&
            !sameDept.some((d) => d.slug === c.slug) &&
            (c.country || 'FR') === currentCountry &&
            c.region === current.region &&
            resolveTerritoryConfig(c).kind === currentTerritory.kind
    );
    if (sameDept.length + sameRegion.length >= limit) {
        return [...sameDept, ...sameRegion].slice(0, limit);
    }

    const sameCountry = DEDUPED_ALL_CITIES.filter(
        (c) =>
            c.slug !== current.slug &&
            !sameDept.some((d) => d.slug === c.slug) &&
            !sameRegion.some((r) => r.slug === c.slug) &&
            (c.country || 'FR') === currentCountry &&
            resolveTerritoryConfig(c).kind === currentTerritory.kind
    );

    return [...sameDept, ...sameRegion, ...sameCountry].slice(0, limit);
}

function stringHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash);
}

function formatPriceRange(minEur: number, maxEur: number, territory: TerritoryRegulatoryConfig): string {
    if (territory.currencyCode === 'CHF') {
        const min = Math.round((minEur * 1.55) / 100) * 100;
        const max = Math.round((maxEur * 1.55) / 100) * 100;
        return `${min.toLocaleString('fr-FR')} CHF à ${max.toLocaleString('fr-FR')} CHF TTC`;
    }
    if (territory.currencyCode === 'MAD') {
        const min = Math.round((minEur * 2.8) / 500) * 500;
        const max = Math.round((maxEur * 2.8) / 500) * 500;
        return `${min.toLocaleString('fr-FR')} MAD à ${max.toLocaleString('fr-FR')} MAD`;
    }
    if (territory.currencyCode === 'XPF') {
        const min = Math.round((minEur * 119.33) / 10000) * 10000;
        const max = Math.round((maxEur * 119.33) / 10000) * 10000;
        return `${min.toLocaleString('fr-FR')} XPF à ${max.toLocaleString('fr-FR')} XPF`;
    }
    const min = Math.round(minEur / 100) * 100;
    const max = Math.round(maxEur / 100) * 100;
    return `${min.toLocaleString('fr-FR')} € à ${max.toLocaleString('fr-FR')} € TTC`;
}

export function getLocalSEOContext(cityName?: string | null, fallbackCountry?: string | null): LocalContextData | null {
    if (!cityName) return null;

    const normalizedName = cityName.trim();
    const lookupKey = normalizedName.toLowerCase();
    const hash = stringHash(normalizedName);

    const matchedCity = cityLookupMap.get(lookupKey);
    const territory = resolveTerritoryConfig(matchedCity, fallbackCountry);

    const region =
        matchedCity?.region ||
        (territory.kind === 'CH'
            ? 'Suisse'
            : territory.kind === 'BE'
                ? 'Belgique'
                : territory.kind === 'MA'
                    ? 'Maroc'
                    : 'France');
    const department = matchedCity?.department || region;
    const climateZoneType =
        matchedCity?.climateZone ||
        (territory.isTropical
            ? 'tropical'
            : hash % 4 === 0
                ? 'mediterranean'
                : hash % 4 === 1
                    ? 'oceanic'
                    : hash % 4 === 2
                        ? 'continental'
                        : 'mountain');

    let climateZone = 'Océanique tempéré';
    let re2020Zone = territory.kind === 'FR_METRO' ? 'H2a' : territory.normZoneBadge;
    let summerPeakTemp = '36°C';
    let winterMinTemp = '-3°C';
    let copEst = '4.6';
    let seerEst = '7.8';
    let estimatedSavingsPct = '60%';
    let housingTip = 'Intégration discrète en faux-plafond acoustique avec régulation pièce par pièce.';

    if (territory.isTropical) {
        climateZone = 'Tropical chaud et humide';
        re2020Zone = territory.normZoneBadge;
        summerPeakTemp = '34°C (hygrométrie > 80%)';
        winterMinTemp = '22°C';
        copEst = '4.8';
        seerEst = '8.4';
        estimatedSavingsPct = '45%';
        housingTip =
            'Priorité au refroidissement Inverter haute efficacité, à la déshumidification active et au traitement anti-corrosion salin des échangeurs extérieurs.';
    } else if (territory.kind === 'MA') {
        climateZone = 'Méditerranéen & Semi-aride (Été chaud)';
        re2020Zone = territory.normZoneBadge;
        summerPeakTemp = '44°C';
        winterMinTemp = '6°C';
        copEst = '4.7';
        seerEst = '8.2';
        estimatedSavingsPct = '45%';
        housingTip =
            'Compresseurs Inverter tropicalisés (classe T3) et gaines calorifugées haute densité en faux-plafond pour villas, riads et plateaux tertiaires.';
    } else if (territory.kind === 'CH') {
        climateZone = climateZoneType === 'mountain' ? 'Alpin / Altitude' : 'Continental du Plateau suisse';
        re2020Zone = 'MoPEC / Minergie';
        summerPeakTemp = '34°C';
        winterMinTemp = climateZoneType === 'mountain' ? '-12°C' : '-7°C';
        copEst = '4.5';
        seerEst = '7.6';
        estimatedSavingsPct = '55%';
        housingTip =
            'Respect strict des exigences acoustiques cantonales (OPB) et conformité énergétique MoPEC / MuKEn.';
    } else if (territory.kind === 'BE') {
        climateZone = 'Océanique & Tempéré belge';
        re2020Zone = 'Normes PEB / EPC';
        summerPeakTemp = '34°C';
        winterMinTemp = '-6°C';
        copEst = '4.5';
        seerEst = '7.7';
        estimatedSavingsPct = '55%';
        housingTip =
            'Dimensionnement thermodynamique optimisé pour améliorer le score PEB / EPC en rénovation comme en construction neuve.';
    } else if (climateZoneType === 'mediterranean') {
        climateZone = 'Méditerranéen (Étés très chauds & secs)';
        re2020Zone = 'H3 (Zone Littoral & Sud)';
        summerPeakTemp = '39°C';
        winterMinTemp = '2°C';
        copEst = '4.8';
        seerEst = '8.2';
        estimatedSavingsPct = '70%';
        housingTip =
            "Priorité au rafraîchissement performant et à l'isolation renforcée des liaisons frigorifiques sous toiture.";
    } else if (climateZoneType === 'mountain') {
        climateZone = 'Montagnard (Amplitudes thermiques fortes)';
        re2020Zone = 'H1c (Zone Altitude)';
        summerPeakTemp = '32°C';
        winterMinTemp = '-10°C';
        copEst = '4.4';
        seerEst = '7.2';
        estimatedSavingsPct = '60%';
        housingTip =
            'Pompe à chaleur réversible grand froid avec technologie Inverter et maintien de puissance calorifique jusqu’à -15°C.';
    } else if (climateZoneType === 'continental') {
        climateZone = 'Semi-Continental / Est';
        re2020Zone = 'H1b (Zone Nord-Est)';
        summerPeakTemp = '37°C';
        winterMinTemp = '-7°C';
        copEst = '4.5';
        seerEst = '7.5';
        estimatedSavingsPct = '62%';
        housingTip = 'Combinaison gainable réversible avec régulation programmable multizone.';
    }

    const priceIndex = matchedCity?.priceIndex || 1.0;
    const baseT1 = 4800 * priceIndex;
    const baseT3 = 8200 * priceIndex;
    const baseVilla = 11500 * priceIndex;

    const priceEstimates = {
        t1t2: formatPriceRange(baseT1, baseT1 + 1500, territory),
        t3t4: formatPriceRange(baseT3, baseT3 + 2800, territory),
        villa: formatPriceRange(baseVilla, baseVilla + 4000, territory),
    };

    const dpeImpact = `Valorisation de la performance énergétique (${territory.energyAuditLabel}) à ${normalizedName}.`;
    const re2020Compliance = `Dimensionnement conforme au référentiel ${territory.normLabel} applicable à ${normalizedName}.`;

    const catchphrase = capitalizeSentence(
        matchedCity?.catchphrase || `Solution de climatisation gainable sur-mesure à ${normalizedName}`
    );

    const keyPoints = [
        `Étude de dimensionnement aéraulique adaptée au climat de ${normalizedName} (${region}).`,
        `Respect des exigences techniques et acoustiques (${territory.normLabel}).`,
        `Diffusion gainable encastrée silencieuse (< 21 dB) avec régulation multizone pièce par pièce.`,
        territory.isTropical
            ? `Déshumidification maîtrisée et protection anti-corrosion des unités extérieures à ${normalizedName}.`
            : `Intervention par des ${territory.proCertLabel} intervenant sur ${normalizedName}.`,
    ];

    const localFaqs = [
        {
            question: `Combien coûte l'installation d'une climatisation gainable à ${normalizedName} ?`,
            response: `À ${normalizedName}, l'installation d'un système gainable varie généralement entre ${priceEstimates.t3t4} pour une surface de 80 à 100 m² et ${priceEstimates.villa} pour une maison ou villa de 120 à 150 m², incluant l'unité Inverter, le réseau aéraulique isolé et la régulation multizone.`,
        },
        {
            question: `Quelles normes thermiques s'appliquent à ${normalizedName} ?`,
            response: `Les installations réalisées à ${normalizedName} s'inscrivent dans le cadre ${territory.normLabel}, avec mise en service par des ${territory.proCertLabel}.`,
        },
        {
            question: `Pourquoi privilégier un système gainable plutôt que des splits muraux à ${normalizedName} ?`,
            response: `Le gainable est totalement encastré en faux-plafond : seules de fines grilles linéaires sont visibles, garantissant une diffusion homogène sans courant d'air direct et un confort acoustique optimal à ${normalizedName}.`,
        },
    ];

    return {
        cityName: matchedCity?.name || normalizedName,
        citySlug: matchedCity?.slug,
        department,
        region,
        territory,
        climateZone,
        re2020Zone,
        summerPeakTemp,
        winterMinTemp,
        copEst,
        seerEst,
        estimatedSavingsPct,
        catchphrase,
        housingTip,
        priceEstimates,
        dpeImpact,
        re2020Compliance,
        keyPoints,
        localFaqs,
    };
}
