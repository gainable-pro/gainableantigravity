import { NextResponse } from 'next/server';
import { prisma, withDbRetry } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const BASE_URL = 'https://www.gainable.fr';
const SYSTEM_EXPERT_SLUGS = ['gainable-fr', 'redaction-gainable', 'bureau-etude-gainable'];

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const host = request.headers.get('host') || 'www.gainable.fr';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const baseUrl = `${protocol}://${host}`;

    try {
        let xml = '';

        if (id === 0) {
            const nowStr = new Date().toISOString();

            // 1. Static pages (strictly existing 200 OK indexable routes - excluding noindex pages)
            const isMoroccoHost = host.includes('gainable.ma');
            const staticUrls = [
                '',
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
                ...(isMoroccoHost ? [] : ['/materiel']),
                ...(isMoroccoHost ? [] : ['/articles']),
                '/plan-du-site',
                '/contact',
            ].map(r => `  <url><loc>${baseUrl}${r}</loc><lastmod>${nowStr}</lastmod><changefreq>daily</changefreq><priority>${r === '' ? '1.0' : '0.8'}</priority></url>`);

            // 2. Active Experts + Real Artisan Articles + HTML Article Volume Directories in Sitemap 0 (Priority Crawl)
            const [experts, artisanArticles, approxRes] = await withDbRetry(() =>
                Promise.all([
                    prisma.expert.findMany({
                        where: {
                            status: 'active',
                            ...(isMoroccoHost ? {
                                OR: [
                                    { pays: { equals: 'Maroc', mode: 'insensitive' } },
                                    { pays: { equals: 'Morocco', mode: 'insensitive' } },
                                    { pays: { equals: 'MA', mode: 'insensitive' } }
                                ]
                            } : {})
                        },
                        select: { slug: true }
                    }),
                    prisma.article.findMany({
                        where: {
                            status: 'PUBLISHED',
                            expert: { slug: { notIn: SYSTEM_EXPERT_SLUGS } }
                        },
                        orderBy: { updatedAt: 'desc' },
                        select: {
                            slug: true,
                            updatedAt: true,
                            expert: { select: { slug: true } }
                        }
                    }),
                    isMoroccoHost
                        ? Promise.resolve([{ approx: 0 }])
                        : prisma.$queryRaw<Array<{ approx: number }>>`SELECT GREATEST(1000, reltuples::int) AS approx FROM pg_class WHERE relname = 'Article' LIMIT 1`,
                ])
            );

            const totalVolumes = isMoroccoHost ? 0 : Math.ceil((approxRes?.[0]?.approx || 57000) / 1000);
            const articleIndexUrls = Array.from({ length: totalVolumes }, (_, i) =>
                `  <url><loc>${baseUrl}/articles/index/${i + 1}</loc><lastmod>${nowStr}</lastmod><changefreq>daily</changefreq><priority>0.85</priority></url>`
            );

            const expertUrls = experts.map(e =>
                `  <url><loc>${baseUrl}/pro/${e.slug}</loc><lastmod>${nowStr}</lastmod><changefreq>daily</changefreq><priority>0.95</priority></url>`
            );

            const artisanArticleUrls = isMoroccoHost ? [] : artisanArticles.map(a =>
                `  <url><loc>${baseUrl}/entreprise/${a.expert.slug}/articles/${a.slug}</loc><lastmod>${a.updatedAt.toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.90</priority></url>`
            );

            // 3. Catalogue Products (French Euro Sonepar catalog — excluded on gainable.ma to avoid cross-domain canonical conflicts)
            const rawCatalog = isMoroccoHost ? [] : await import('@/data/sonepar_catalog.json').then(m => m.default || m);
            const toSlug = (sku: string) => sku.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
            const productUrls = (rawCatalog as any[]).map(p =>
                `  <url><loc>${baseUrl}/materiel/${toSlug(p.manufacturerSku)}</loc><lastmod>${nowStr}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>`
            );

            // 4. Cities (Deduplicated & Segmented by Country)
            const { CITIES_100 } = await import('@/data/cities-100');
            const { CITIES_EXTENDED } = await import('@/data/cities-extended');
            const { CITIES_MEDIUM } = await import('@/data/cities-medium');
            const { slugify } = await import('@/lib/utils');
            const rawCities = [...CITIES_100, ...CITIES_EXTENDED, ...CITIES_MEDIUM];
            const uniqueCitiesMap = new Map();
            rawCities.forEach(c => {
                if (c && c.slug && !uniqueCitiesMap.has(c.slug)) {
                    uniqueCitiesMap.set(c.slug, c);
                }
            });
            const allExtractedCities = Array.from(uniqueCitiesMap.values());
            const ALL_CITIES = isMoroccoHost
                ? allExtractedCities.filter(c => c.country === 'MA')
                : allExtractedCities.filter(c => c.country !== 'MA');

            const regionSet = new Set(ALL_CITIES.map(c => c.region).filter(Boolean));
            const regionUrls = [...regionSet].map(r =>
                `  <url><loc>${baseUrl}/trouver-installateur/${slugify(r)}</loc><lastmod>${nowStr}</lastmod><changefreq>weekly</changefreq><priority>0.90</priority></url>`
            );
            const cityUrls = ALL_CITIES.map(c =>
                `  <url><loc>${baseUrl}/climatisation/${c.slug}</loc><lastmod>${nowStr}</lastmod><changefreq>weekly</changefreq><priority>0.90</priority></url>`
            );

            const all = [...staticUrls, ...articleIndexUrls, ...expertUrls, ...artisanArticleUrls, ...productUrls, ...regionUrls, ...cityUrls];
            xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.join('\n')}\n</urlset>`;

        } else if (id >= 1) {
            const isMoroccoHost = host.includes('gainable.ma');
            if (isMoroccoHost) {
                // Morocco has all pages consolidated in sitemap 0 for 100% crawl efficiency and 0 index bloat
                return new NextResponse(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>`, {
                    status: 200,
                    headers: {
                        'Content-Type': 'application/xml; charset=utf-8',
                        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
                    },
                });
            }
            // All published articles remain in sitemaps 1..12 (zero pages lost), protected by withDbRetry against empty responses
            const chunkSize = 5000;
            const skip = (id - 1) * chunkSize;

            const [expertsData, articles] = await withDbRetry(() =>
                Promise.all([
                    prisma.expert.findMany({ select: { id: true, slug: true } }),
                    prisma.article.findMany({
                        where: { status: 'PUBLISHED' },
                        skip: skip,
                        take: chunkSize,
                        select: { slug: true, updatedAt: true, expertId: true },
                        orderBy: { updatedAt: 'desc' }
                    })
                ])
            );

            const expertMap = new Map(expertsData.map(e => [e.id, e.slug]));

            const urls = articles
                .filter(a => expertMap.has(a.expertId))
                .map(a =>
                    `  <url><loc>${baseUrl}/entreprise/${expertMap.get(a.expertId)}/articles/${a.slug}</loc><lastmod>${a.updatedAt.toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`
                );

            xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
        } else {
            return new NextResponse('Not found', { status: 404 });
        }

        return new NextResponse(xml, {
            status: 200,
            headers: {
                'Content-Type': 'application/xml; charset=utf-8',
                'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
            },
        });

    } catch (err: any) {
        console.error('Sitemap error:', err);
        // Never return HTTP 200 with an empty/broken sitemap on DB timeout! Return 503 with no-store so Google keeps the previous valid sitemap.
        return new NextResponse('Service Unavailable', {
            status: 503,
            headers: {
                'Cache-Control': 'no-store, must-revalidate',
            },
        });
    }
}
