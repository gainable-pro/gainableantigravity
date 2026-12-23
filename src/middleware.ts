import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * STRATEGY:
 * 1. Return 410 Gone for deleted legacy Wix resources (Tags, Posts, Guides).
 * 2. Return 301 Redirect for high-value legacy city URLs to the new structure.
 * 3. Strict domain isolation on gainable.ma: return 410 Gone + X-Robots-Tag: noindex
 *    for French/European-only routes (/materiel, /diagnostic-immobilier, /articles,
 *    /carrieres, non-Moroccan cities and regions, system editorial slugs) so zero
 *    cross-domain duplicate content pollutes gainable.ma's Google index.
 */

const LEGACY_410_PATHS = [
    '/pros',
    '/mentions-légales',
];

const LEGACY_410_PREFIXES = [
    '/post/',
    '/blog/tags/',
    '/_api/',
    '/ville/',
    '/installation-climatisation-',
];

// Specific legacy root city URLs that must be 410 / 301
const LEGACY_CITY_ROOTS = new Set([
    'paris', 'marseille', 'lyon', 'toulouse', 'nice', 'nantes', 'montpellier', 'strasbourg', 'bordeaux', 'lille',
    'frejus'
]);

// Exhaustive 74 Moroccan city slugs present in Gainable datasets
const MOROCCO_CITY_SLUGS = new Set([
    'casablanca', 'rabat', 'marrakech', 'fes', 'tanger', 'agadir', 'meknes', 'oujda', 'kenitra', 'tetouan',
    'safi', 'mohammedia', 'khouribga', 'el-jadida', 'beni-mellal', 'nador', 'taza', 'settat', 'berrechid',
    'khemisset', 'larache', 'ksar-el-kebir', 'guelmim', 'errachidia', 'taroudant', 'ouarzazate', 'essaouira',
    'al-hoceima', 'tiznit', 'berkane', 'azrou', 'ifrane', 'sefrou', 'sale', 'temara', 'skhirat', 'bouskoura',
    'dar-bouazza', 'bouznika', 'martil', 'mdiq', 'fnideq', 'chefchaouen', 'asilah', 'dakhla', 'laayoune',
    'harhoura', 'tiflet', 'mehdia', 'sidi-yahya-el-gharb', 'sidi-slimane', 'sidi-kacem', 'benslimane',
    'ain-harrouda', 'tit-mellil', 'mediouna', 'nouaceur', 'had-soualem', 'sidi-rahal', 'azemmour',
    'sidi-bennour', 'benguerir', 'tahanaout', 'ait-ourir', 'chichaoua', 'inezgane', 'ait-melloul',
    'dcheira-el-jihadia', 'taghazout', 'biougra', 'gzenaya', 'ksar-sghir', 'oued-laou', 'saidia',
]);

// Exhaustive 12 Moroccan administrative region slugs
const MOROCCO_REGION_SLUGS = new Set([
    'casablanca-settat',
    'rabat-sale-kenitra',
    'marrakech-safi',
    'fes-meknes',
    'tanger-tetouan-al-hoceima',
    'souss-massa',
    'oriental',
    'beni-mellal-khenifra',
    'guelmim-oued-noun',
    'draa-tafilalet',
    'dakhla-oued-ed-dahab',
    'laayoune-sakia-el-hamra',
]);

const MOROCCO_410_PREFIXES = [
    '/guides',
    '/materiel',
    '/diagnostic-immobilier',
    '/articles',
    '/carrieres',
    '/entreprise/gainable-fr',
    '/entreprise/redaction-gainable',
    '/entreprise/gainable-redaction',
    '/entreprise/bureau-etude-gainable',
];

function gone410Response() {
    return new NextResponse(null, {
        status: 410,
        statusText: 'Gone',
        headers: {
            'X-Robots-Tag': 'noindex, nofollow',
        },
    });
}

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').toLowerCase();
    const isMoroccoHost = host.includes('gainable.ma');

    // Handle exact 410 paths
    if (LEGACY_410_PATHS.includes(pathname)) {
        return gone410Response();
    }

    // Handle 410 prefixes
    if (LEGACY_410_PREFIXES.some(prefix => pathname.startsWith(prefix))) {
        return gone410Response();
    }

    // Redirect 301 trailing slashes to clean canonical non-trailing slash URL
    if (pathname.length > 1 && pathname.endsWith('/')) {
        const cleanPath = pathname.slice(0, -1);
        return NextResponse.redirect(new URL(cleanPath + request.nextUrl.search, request.url), 301);
    }

    const pathParts = pathname.split('/').filter(Boolean);

    // Strict Domain Isolation for gainable.ma: purge all non-Moroccan pages with 410 Gone
    if (isMoroccoHost) {
        if (
            MOROCCO_410_PREFIXES.some(
                (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
            )
        ) {
            return gone410Response();
        }

        if (pathParts.length === 1 && LEGACY_CITY_ROOTS.has(pathParts[0].toLowerCase())) {
            return gone410Response();
        }

        // /climatisation/[city] on gainable.ma: redirect /climatisation/villes -> /plan-du-site, and 410 all non-Moroccan cities
        if (pathParts[0] === 'climatisation' && pathParts.length >= 2) {
            const subSlug = pathParts[1].toLowerCase();
            if (subSlug === 'villes') {
                return NextResponse.redirect(new URL('/plan-du-site', request.url), 301);
            }
            if (!MOROCCO_CITY_SLUGS.has(subSlug)) {
                return gone410Response();
            }
        }

        // /trouver-installateur/[regionSlug] on gainable.ma: only allow Moroccan regions
        if (pathParts[0] === 'trouver-installateur' && pathParts.length >= 2) {
            const regSlug = pathParts[1].toLowerCase();
            if (!MOROCCO_REGION_SLUGS.has(regSlug)) {
                return gone410Response();
            }
        }

        // /pro/[slug] on gainable.ma: only allow Moroccan company profiles (containing -ma-)
        if (pathParts[0] === 'pro' && pathParts.length >= 2) {
            const proSlug = pathParts[1].toLowerCase();
            if (!proSlug.includes('-ma-')) {
                return gone410Response();
            }
        }
    } else {
        // On gainable.fr: handle root-level legacy French city slugs with 301 redirect
        if (pathParts.length === 1) {
            const slug = pathParts[0].toLowerCase();
            if (LEGACY_CITY_ROOTS.has(slug)) {
                return NextResponse.redirect(new URL(`/climatisation/${slug}`, request.url), 301);
            }
        }

        // Bilateral isolation: 301 redirect Moroccan cities, regions & company profiles from gainable.fr -> gainable.ma
        if (host.includes('gainable.fr')) {
            if (pathParts[0] === 'climatisation' && pathParts.length === 2) {
                const citySlug = pathParts[1].toLowerCase();
                if (MOROCCO_CITY_SLUGS.has(citySlug)) {
                    return NextResponse.redirect(
                        `https://www.gainable.ma/climatisation/${citySlug}${request.nextUrl.search}`,
                        301
                    );
                }
            }

            if (pathParts[0] === 'trouver-installateur' && pathParts.length === 2) {
                const regSlug = pathParts[1].toLowerCase();
                if (MOROCCO_REGION_SLUGS.has(regSlug)) {
                    return NextResponse.redirect(
                        `https://www.gainable.ma/trouver-installateur/${regSlug}${request.nextUrl.search}`,
                        301
                    );
                }
            }

            if (pathParts[0] === 'pro' && pathParts.length === 2) {
                const proSlug = pathParts[1];
                if (proSlug.toLowerCase().includes('-ma-')) {
                    return NextResponse.redirect(
                        `https://www.gainable.ma/pro/${proSlug}${request.nextUrl.search}`,
                        301
                    );
                }
            }
        }
    }

    const response = NextResponse.next();

    // Propagate country via cookie based on explicit query param (?country=CH/BE/MA), Host, or IP
    const queryCountry = request.nextUrl.searchParams.get('country')?.toUpperCase();
    const ipCountry = request.headers.get('x-vercel-ip-country');
    const targetCountry =
        queryCountry === 'CH' || queryCountry === 'BE' || queryCountry === 'MA'
            ? queryCountry
            : isMoroccoHost
              ? 'MA'
              : host.includes('gainable.ch')
                ? 'CH'
                : host.includes('gainable.be')
                  ? 'BE'
                  : ipCountry;

    if (targetCountry && (targetCountry === 'CH' || targetCountry === 'MA' || targetCountry === 'BE')) {
        if (request.cookies.get('gainable_country')?.value !== targetCountry) {
            response.cookies.set('gainable_country', targetCountry, {
                path: '/',
                maxAge: 60 * 60 * 24,
                sameSite: 'lax',
            });
        }
    }

    return response;
}

export const config = {
    matcher: [
        '/((?!api|_next/static|_next/image|favicon.ico|sitemap|robots).*)',
    ],
};
