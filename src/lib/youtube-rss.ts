export const GAINABLE_YOUTUBE_CHANNEL_ID = 'UCwxLl-gOiolf6su2zk3M7aQ';
export const GAINABLE_YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@gainablefr';

export interface YoutubeFeedVideo {
    videoId: string;
    title: string;
    description: string;
    publishedAt: string;
    thumbnailUrl: string;
    watchUrl: string;
    embedUrl: string;
}

const FALLBACK_FRENCH_VIDEOS: YoutubeFeedVideo[] = [
    {
        videoId: '3bDj-I9hohs',
        title: 'Gainable.fr | La plateforme des experts en climatisation gainable et pompe à chaleur',
        description:
            'Présentation de Gainable.fr, la plateforme française de mise en relation directe (0 % commission) entre particuliers et experts vérifiés en climatisation gainable, pompes à chaleur et génie climatique.',
        publishedAt: '2026-11-29T06:27:56+00:00',
        thumbnailUrl: 'https://i.ytimg.com/vi/3bDj-I9hohs/hqdefault.jpg',
        watchUrl: 'https://www.youtube.com/watch?v=3bDj-I9hohs',
        embedUrl: 'https://www.youtube.com/embed/3bDj-I9hohs',
    },
    {
        videoId: '00uYCTTrev4',
        title: 'Gainable.fr : la plateforme des experts CVC, du diagnostic et des bureaux d’études',
        description:
            'Décryptage de l’écosystème Gainable.fr : climatisation gainable, systèmes VRV/DRV, bureaux d’études thermiques RE2020 et diagnostiqueurs immobiliers DPE en France.',
        publishedAt: '2026-09-16T04:58:50+00:00',
        thumbnailUrl: 'https://i.ytimg.com/vi/00uYCTTrev4/hqdefault.jpg',
        watchUrl: 'https://www.youtube.com/watch?v=00uYCTTrev4',
        embedUrl: 'https://www.youtube.com/embed/00uYCTTrev4',
    },
];

function decodeXmlEntities(raw: string): string {
    return raw
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&apos;/g, "'");
}

function isFrenchGainableVideo(title: string, description: string): boolean {
    const combined = `${title} ${description}`;
    // Exclude Arabic script videos and non-French DuctedExpert / Gainable.ma clips on the shared channel
    if (/[\u0600-\u06FF]/.test(combined)) return false;
    if (/ductedexpert\.com|gainable\.ma/i.test(combined)) return false;
    if (
        /\b(trova nuovi clienti|löydä uusia asiakkaita|neue kunden|consigue más clientes|get more customers|la plataforma para profesionales)\b/i.test(
            title
        )
    ) {
        return false;
    }
    return true;
}

/**
 * Automatically fetches and filters French videos from @gainablefr official YouTube RSS feed (revalidated every hour).
 * Whenever a new French video is published on @gainablefr, it automatically surfaces on /guides with VideoObject schema.
 */
export async function getGainableFrenchYoutubeVideos(): Promise<YoutubeFeedVideo[]> {
    try {
        const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${GAINABLE_YOUTUBE_CHANNEL_ID}`;
        const res = await fetch(feedUrl, {
            next: { revalidate: 3600 },
        });
        if (!res.ok) return FALLBACK_FRENCH_VIDEOS;

        const xml = await res.text();
        const entryBlocks = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
        const videos: YoutubeFeedVideo[] = [];

        for (const entry of entryBlocks) {
            const videoId = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
            const rawTitle = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim() || '';
            const publishedAt = entry.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() || '';
            const rawDesc =
                entry.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1]?.trim() || '';

            if (!videoId || !rawTitle) continue;
            const title = decodeXmlEntities(rawTitle);
            const description = decodeXmlEntities(rawDesc);

            if (!isFrenchGainableVideo(title, description)) continue;

            videos.push({
                videoId,
                title,
                description: description.slice(0, 320),
                publishedAt: publishedAt || '2026-11-29T06:27:56+00:00',
                thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
                embedUrl: `https://www.youtube.com/embed/${videoId}`,
            });
        }

        return videos.length > 0 ? videos : FALLBACK_FRENCH_VIDEOS;
    } catch {
        return FALLBACK_FRENCH_VIDEOS;
    }
}
