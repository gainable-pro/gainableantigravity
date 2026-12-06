
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * STRATEGY:
 * 1. Return 410 Gone for deleted legacy Wix resources (Tags, Posts, Guides).
 * 2. Return 301 Redirect for high-value legacy city URLs to the new structure.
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

// Specific legacy root city URLs that must be 410
const LEGACY_CITY_ROOTS = new Set([
    'paris', 'marseille', 'lyon', 'toulouse', 'nice', 'nantes', 'montpellier', 'strasbourg', 'bordeaux', 'lille',
    'frejus' // explicitely mentioned in screenshot
]);

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Handle exact 410 paths
    if (LEGACY_410_PATHS.includes(pathname)) {
        return new NextResponse(null, { status: 410, statusText: 'Gone' });
    }

    // Handle 410 prefixes
    if (LEGACY_410_PREFIXES.some(prefix => pathname.startsWith(prefix))) {
        return new NextResponse(null, { status: 410, statusText: 'Gone' });
    }

    // Handle root-level legacy city slugs with 301 redirect to new hub /climatisation/[city]
    const pathParts = pathname.split('/').filter(Boolean);
    if (pathParts.length === 1) {
        const slug = pathParts[0].toLowerCase();
        if (LEGACY_CITY_ROOTS.has(slug)) {
            return NextResponse.redirect(new URL(`/climatisation/${slug}`, request.url), 301);
        }
    }

    // Redirect 301 trailing slashes to clean canonical non-trailing slash URL
    if (pathname.length > 1 && pathname.endsWith('/')) {
        const cleanPath = pathname.slice(0, -1);
        return NextResponse.redirect(new URL(cleanPath + request.nextUrl.search, request.url), 301);
    }

    const host = request.headers.get('host') || '';

    // Morocco domain (gainable.ma): diagnostic-immobilier is France-specific, redirect to root
    if (host.includes('gainable.ma') && pathname.startsWith('/diagnostic-immobilier')) {
        return NextResponse.redirect(new URL('/', request.url), 301);
    }

    const response = NextResponse.next();

    // Propagate country via cookie based on explicit query param (?country=CH/BE/MA), Host, or IP
    const queryCountry = request.nextUrl.searchParams.get('country')?.toUpperCase();
    const ipCountry = request.headers.get('x-vercel-ip-country');
    const targetCountry =
        queryCountry === 'CH' || queryCountry === 'BE' || queryCountry === 'MA'
            ? queryCountry
            : host.includes('gainable.ma')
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
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - sitemap (sitemap files)
         * - robots.txt (robots file)
         */
        '/((?!api|_next/static|_next/image|favicon.ico|sitemap|robots).*)',
    ],
};
