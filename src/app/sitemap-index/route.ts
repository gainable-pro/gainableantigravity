import { NextResponse } from 'next/server';
import { prisma, withDbRetry } from '@/lib/prisma';

export const revalidate = 3600; // Cache sitemap index for 1 hour

export async function GET(request: Request) {
    const host = request.headers.get('host') || 'www.gainable.fr';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const baseUrl = `${protocol}://${host}`;
    const now = new Date().toISOString();

    const isMoroccoHost = host.includes('gainable.ma');
    let totalSitemapsCount = isMoroccoHost ? 1 : 13;
    if (!isMoroccoHost) {
        try {
            const articleCount = await withDbRetry(() =>
                prisma.article.count({
                    where: { status: 'PUBLISHED' }
                })
            );
            const articleSitemaps = Math.max(1, Math.ceil(articleCount / 5000));
            totalSitemapsCount = 1 + articleSitemaps;
        } catch (e) {
            console.error("Error fetching article count for sitemap-index:", e);
        }
    }

    const sitemaps = Array.from({ length: totalSitemapsCount }, (_, i) =>
        `  <sitemap>\n    <loc>${baseUrl}/sitemap/${i}.xml</loc>\n    <lastmod>${now}</lastmod>\n  </sitemap>`
    ).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemaps}\n</sitemapindex>`;

    return new NextResponse(xml, {
        status: 200,
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
