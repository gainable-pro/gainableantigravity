import { NextResponse } from "next/server";
import { normalizeExpertCountryIso } from "@/lib/geo-sort";
import { isSearchOrAiCrawler } from "@/lib/seo-directory";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const host = (request.headers.get("host") || "").toLowerCase();
    const isMoroccoHost = host.includes("gainable.ma");
    const isCrawler = isSearchOrAiCrawler(request.headers.get("user-agent"));
    const defaultHostCountry = isMoroccoHost ? "MA" : "FR";

    const rawIpCountry =
        request.headers.get("x-vercel-ip-country") ||
        request.headers.get("cf-ipcountry") ||
        "";
    const testCountry = searchParams.get("testCountry");
    const ipCountry = testCountry
        ? normalizeExpertCountryIso(testCountry)
        : isCrawler
          ? defaultHostCountry
          : rawIpCountry
            ? normalizeExpertCountryIso(rawIpCountry)
            : defaultHostCountry;

    // On gainable.ma, default primary country to MA even if previewed from abroad; crawlers always get host country
    const effectiveCountry = isMoroccoHost && !testCountry ? "MA" : ipCountry;

    const latStr = isCrawler ? null : request.headers.get("x-vercel-ip-latitude");
    const lngStr = isCrawler ? null : request.headers.get("x-vercel-ip-longitude");
    const testLat = searchParams.get("testLat");
    const testLng = searchParams.get("testLng");

    const parsedLat = testLat ? parseFloat(testLat) : latStr ? parseFloat(latStr) : undefined;
    const parsedLng = testLng ? parseFloat(testLng) : lngStr ? parseFloat(lngStr) : undefined;

    // Only apply IP lat/lng when coordinates belong to the effective country (or explicit testLat/testLng)
    const useCoords =
        Boolean(testLat && testLng) ||
        !isMoroccoHost ||
        ipCountry === "MA";

    const lat = useCoords && parsedLat !== undefined && Number.isFinite(parsedLat) ? parsedLat : undefined;
    const lng = useCoords && parsedLng !== undefined && Number.isFinite(parsedLng) ? parsedLng : undefined;
    const city = request.headers.get("x-vercel-ip-city") || "";

    return NextResponse.json(
        {
            country: effectiveCountry,
            ipCountry,
            lat,
            lng,
            city,
        },
        {
            headers: {
                "Cache-Control": "private, no-store, max-age=0",
            },
        }
    );
}
