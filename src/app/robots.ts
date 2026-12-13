import { MetadataRoute } from 'next';
import { headers } from 'next/headers';

export default async function robots(): Promise<MetadataRoute.Robots> {
    const headerList = await headers();
    const host = (headerList.get('host') || '').toLowerCase();
    const baseUrl = host.includes('gainable.ma')
        ? 'https://www.gainable.ma'
        : host.includes('gainable.ch')
          ? 'https://www.gainable.ch'
          : host.includes('gainable.be')
            ? 'https://www.gainable.be'
            : 'https://www.gainable.fr';

    return {
        rules: [
            {
                userAgent: [
                    'Googlebot',
                    'Bingbot',
                    'msnbot',
                    'Applebot',
                    'GPTBot',
                    'OAI-SearchBot',
                    'ChatGPT-User',
                    'ClaudeBot',
                    'Claude-SearchBot',
                    'Claude-User',
                    'PerplexityBot',
                    'Perplexity-User',
                    'Google-Extended',
                    'Applebot-Extended',
                ],
                allow: ['/', '/api/feeds/'],
                disallow: ['/dashboard', '/api', '/admin'],
            },
            {
                userAgent: '*',
                allow: [
                    '/',
                    '/api/feeds/',
                    '/_next/static/',
                    '/_next/image',
                ],
                disallow: [
                    '/dashboard',
                    '/api',
                    '/admin',
                    '/_next/data/',
                    '/*?dpl=*',
                    '/*?*',
                ],
            },
            {
                userAgent: ['Bytespider', 'CCBot'],
                disallow: '/',
            },
        ],
        sitemap: `${baseUrl}/sitemap.xml`,
        host: baseUrl,
    };
}
