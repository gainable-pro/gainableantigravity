import { NextResponse } from 'next/server';
import { prisma, withDbRetry } from '@/lib/prisma';
import { DEDUPED_ALL_CITIES, shouldIndexCityPage } from '@/lib/local-seo-engine';
import { slugify } from '@/lib/utils';
import { AEO_GUIDES } from '@/data/aeo-guides';

export const dynamic = 'force-dynamic';

const STABLE_RELEASE_LASTMOD = '2026-12-14';
const SYSTEM_EXPERT_SLUGS = [
    'gainable-fr',
    'redaction-gainable',
    'gainable-redaction',
    'bureau-etude-gainable',
];

function escapeXml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id: idStr } = await params;
    const id = Number(idStr);

    // Only sitemap 0 exists now that the 56,258 mass-generated doorway clones are excluded from XML sitemaps
    if (id !== 0) {
        return new NextResponse('Not found', { status: 404 });
    }

    const host = (request.headers.get('host') || 'www.gainable.fr').toLowerCase();
    const isMoroccoHost = host.includes('gainable.ma');
    const baseUrl = host.includes('localhost')
        ? `http://${host}`
        : isMoroccoHost
        ? 'https://www.gainable.ma'
        : 'https://www.gainable.fr';

    try {
        const seenLocs = new Set<string>();
        const entries: string[] = [];

        const pushUrl = (pathOrFullUrl: string, lastmod: string, changefreq: string, priority: string) => {
            const loc = pathOrFullUrl.startsWith('http')
                ? pathOrFullUrl
                : `${baseUrl}${pathOrFullUrl}`;
            if (seenLocs.has(loc)) return;
            seenLocs.add(loc);
            entries.push(
                `  <url><loc>${escapeXml(loc)}</loc><lastmod>${lastmod}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`
            );
        };

        // 1. Core public pages (100% HTTP 200 indexable routes, stable lastmod)
        const staticRoutes = [
            '',
            '/climatisation',
            '/trouver-installateur',
            '/espace-pro',
            '/inscription',
            '/demo',
            '/bureau-etude',
            ...(isMoroccoHost ? [] : ['/diagnostic-immobilier']),
            '/la-solution-gainable',
            '/pourquoi-gainable',
            '/faq-visibilite-referencement',
            '/labels',
            ...(isMoroccoHost ? [] : ['/guides']),
            ...(isMoroccoHost ? [] : AEO_GUIDES.map((g) => `/guides/${g.slug}`)),
            ...(isMoroccoHost ? [] : ['/materiel']),
            ...(isMoroccoHost ? [] : ['/articles']),
            '/plan-du-site',
            '/contact',
        ];

        for (const route of staticRoutes) {
            const prio =
                route === ''
                    ? '1.0'
                    : route === '/guides' || route.startsWith('/guides/')
                      ? '0.92'
                      : '0.8';
            const lastmod =
                route === '/guides' || route.startsWith('/guides/')
                    ? '2026-12-23'
                    : STABLE_RELEASE_LASTMOD;
            pushUrl(route, lastmod, 'weekly', prio);
        }

        // 2. Active real professionals (excluding fake self-profile /pro/gainable-fr & system accounts)
        //    + 100% of real subscribed professionals' published articles
        const [allActiveExperts, artisanArticles] = await withDbRetry(() =>
            Promise.all([
                prisma.expert.findMany({
                    where: {
                        status: 'active',
                        slug: { notIn: SYSTEM_EXPERT_SLUGS },
                    },
                    select: {
                        slug: true,
                        ville: true,
                        code_postal: true,
                        pays: true,
                        lat: true,
                        lng: true,
                        expert_type: true,
                        is_labeled: true,
                        created_at: true,
                    },
                }),
                prisma.article.findMany({
                    where: {
                        status: 'PUBLISHED',
                        expert: {
                            slug: { notIn: SYSTEM_EXPERT_SLUGS },
                        },
                    },
                    orderBy: { updatedAt: 'desc' },
                    select: {
                        slug: true,
                        updatedAt: true,
                        expert: { select: { slug: true, pays: true } },
                    },
                }),
            ])
        );

        const hostExperts = isMoroccoHost
            ? allActiveExperts.filter((e) => /^(ma|maroc|morocco)$/i.test((e.pays || '').trim()))
            : allActiveExperts.filter(
                  (e) =>
                      !e.slug.startsWith('hvac-') &&
                      /^(|fr|france|ch|suisse|switzerland|be|belgique|belgium|ca|canada|canada \(qu[eé]bec\)|qu[eé]bec)$/i.test(
                          (e.pays || '').trim()
                      )
              );

        for (const exp of hostExperts) {
            if (exp.slug.includes('redaction')) continue;
            const lastmod = exp.created_at
                ? exp.created_at.toISOString().split('T')[0]
                : STABLE_RELEASE_LASTMOD;
            pushUrl(`/pro/${exp.slug}`, lastmod, 'weekly', '0.95');
        }

        for (const art of artisanArticles) {
            if (!art.expert?.slug || art.expert.slug.includes('redaction')) continue;
            const isMaArt = /^(ma|maroc|morocco)$/i.test((art.expert.pays || '').trim());
            if (isMoroccoHost !== isMaArt) continue;
            const lastmod = art.updatedAt
                ? art.updatedAt.toISOString().split('T')[0]
                : STABLE_RELEASE_LASTMOD;
            pushUrl(
                `/entreprise/${art.expert.slug}/articles/${art.slug}`,
                lastmod,
                'weekly',
                '0.90'
            );
        }

        // 3. Equipment technical sheets (deduplicated by slug, gainable.fr only)
        if (!isMoroccoHost) {
            const rawCatalog = await import('@/data/sonepar_catalog.json').then(
                (m) => m.default || m
            );
            const toSlug = (sku: string) =>
                sku
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '');

            for (const p of rawCatalog as any[]) {
                if (!p?.manufacturerSku) continue;
                const prodSlug = toSlug(p.manufacturerSku);
                if (prodSlug) {
                    pushUrl(`/materiel/${prodSlug}`, STABLE_RELEASE_LASTMOD, 'monthly', '0.80');
                }
            }
        }

        // 4. Quality-gated cities & regions (only cities passing shouldIndexCityPage: >= 1 nearby verified pro within 80km or primary hub)
        const indexableCities = DEDUPED_ALL_CITIES.filter((city) =>
            shouldIndexCityPage(city, allActiveExperts, isMoroccoHost)
        );

        const indexableRegions = new Set(
            indexableCities.map((c) => c.region).filter(Boolean)
        );
        for (const regionName of indexableRegions) {
            const rSlug = slugify(regionName);
            if (rSlug) {
                pushUrl(`/trouver-installateur/${rSlug}`, STABLE_RELEASE_LASTMOD, 'weekly', '0.85');
            }
        }

        for (const city of indexableCities) {
            pushUrl(`/climatisation/${city.slug}`, STABLE_RELEASE_LASTMOD, 'weekly', '0.85');
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`;

        return new NextResponse(xml, {
            status: 200,
            headers: {
                'Content-Type': 'application/xml; charset=utf-8',
                'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
            },
        });
    } catch (err: any) {
        console.error('Sitemap error:', err);
        return new NextResponse('Service Unavailable', {
            status: 503,
            headers: {
                'Cache-Control': 'no-store, must-revalidate',
            },
        });
    }
}
