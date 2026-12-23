import { NextResponse } from "next/server";
import { getExperts } from "@/lib/experts";
import { normalizeExpertCountryIso } from "@/lib/geo-sort";
import { isSearchOrAiCrawler } from "@/lib/seo-directory";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const isCrawler = isSearchOrAiCrawler(request.headers.get("user-agent"));

    const latStr = isCrawler ? null : request.headers.get("x-vercel-ip-latitude");
    const lngStr = isCrawler ? null : request.headers.get("x-vercel-ip-longitude");
    const rawIpCountry =
        request.headers.get("x-vercel-ip-country") ||
        request.headers.get("cf-ipcountry") ||
        "";
    const testCountry = searchParams.get("testCountry");
    const testLat = searchParams.get("testLat") ? parseFloat(searchParams.get("testLat")!) : undefined;
    const testLng = searchParams.get("testLng") ? parseFloat(searchParams.get("testLng")!) : undefined;

    const host = (request.headers.get("host") || "").toLowerCase();
    const isMoroccoHost = host.includes("gainable.ma");
    const defaultHostCountry = isMoroccoHost ? "MA" : "FR";

    const detectedIpCountry = testCountry
        ? normalizeExpertCountryIso(testCountry)
        : isCrawler
          ? defaultHostCountry
          : rawIpCountry
            ? normalizeExpertCountryIso(rawIpCountry)
            : defaultHostCountry;

    const ipCountry = isMoroccoHost && !testCountry ? "MA" : detectedIpCountry;
    const useIpCoords = Boolean(testLat && testLng) || !isMoroccoHost || detectedIpCountry === "MA";

    const ipLat = useIpCoords ? (testLat ?? (latStr ? parseFloat(latStr) : undefined)) : undefined;
    const ipLng = useIpCoords ? (testLng ?? (lngStr ? parseFloat(lngStr) : undefined)) : undefined;

    const filters = {
        q: searchParams.get("q")?.trim() || "",
        city: searchParams.get("city")?.trim() || "",
        country: searchParams.get("country")?.trim() || "",
        types: searchParams.getAll("type"),
        technologies: searchParams.get("technologies")?.split(",") || [],
        batiments: searchParams.get("batiments")?.split(",") || [],
        interventions: searchParams.get("interventions")?.split(",") || [],
        verified: searchParams.get("verified") === "true" || searchParams.get("verified") === "1",
        lat: searchParams.get("lat") ? parseFloat(searchParams.get("lat")!) : undefined,
        lng: searchParams.get("lng") ? parseFloat(searchParams.get("lng")!) : undefined,
        ipLat,
        ipLng,
        ipCountry,
    };

    try {
        const experts = await getExperts(filters);
        return NextResponse.json(experts);
    } catch (error) {
        console.error("Search API Error:", error);
        return NextResponse.json({ message: "Error searching experts" }, { status: 500 });
    }
}
