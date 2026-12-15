import { GET as getSitemapPart } from '../sitemap/[id]/route';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    // Serve the clean, deduplicated, quality-gated <urlset> directly at /sitemap.xml
    // (~900 verified indexable URLs, well under the 50,000 URL XML sitemap ceiling).
    return getSitemapPart(request, { params: Promise.resolve({ id: '0' }) });
}
