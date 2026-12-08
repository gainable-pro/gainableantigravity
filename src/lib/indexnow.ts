export const INDEXNOW_KEY = '4e8a9c2f7b1d6e305a4c8f1b9d2e703a';

export async function submitUrlsToIndexNow(urls: string[]): Promise<void> {
    if (!urls || urls.length === 0) return;

    const byHost = new Map<string, string[]>();
    for (const raw of urls) {
        try {
            const parsed = new URL(raw);
            if (parsed.protocol !== 'https:') continue;
            const list = byHost.get(parsed.host) || [];
            if (!list.includes(raw)) list.push(raw);
            byHost.set(parsed.host, list);
        } catch {
            // ignore malformed URL
        }
    }

    await Promise.allSettled(
        Array.from(byHost.entries()).map(async ([host, urlList]) => {
            const res = await fetch('https://api.indexnow.org/indexnow', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
                body: JSON.stringify({
                    host,
                    key: INDEXNOW_KEY,
                    keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`,
                    urlList: urlList.slice(0, 10000),
                }),
            });
            if (!res.ok && res.status !== 202) {
                console.warn(`[IndexNow] Non-200 response (${res.status}) for ${host}`);
            }
        })
    );
}
