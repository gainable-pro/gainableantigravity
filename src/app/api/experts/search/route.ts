import { NextResponse } from "next/server";
import { getExperts } from "@/lib/experts";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);

    const latStr = request.headers.get("x-vercel-ip-latitude");
    const lngStr = request.headers.get("x-vercel-ip-longitude");
    const testLat = searchParams.get("testLat") ? parseFloat(searchParams.get("testLat")!) : undefined;
    const testLng = searchParams.get("testLng") ? parseFloat(searchParams.get("testLng")!) : undefined;

    const ipLat = testLat || (latStr ? parseFloat(latStr) : undefined);
    const ipLng = testLng || (lngStr ? parseFloat(lngStr) : undefined);

    const host = (request.headers.get("host") || "").toLowerCase();
    const isMoroccoHost = host.includes("gainable.ma");

    const filters = {
        q: searchParams.get("q")?.trim() || "",
        city: searchParams.get("city")?.trim() || "",
        country: searchParams.get("country")?.trim() || (isMoroccoHost ? "Maroc" : ""),
        types: searchParams.getAll("type"),
        technologies: searchParams.get("technologies")?.split(",") || [],
        batiments: searchParams.get("batiments")?.split(",") || [],
        interventions: searchParams.get("interventions")?.split(",") || [],
        lat: searchParams.get("lat") ? parseFloat(searchParams.get("lat")!) : undefined,
        lng: searchParams.get("lng") ? parseFloat(searchParams.get("lng")!) : undefined,
        ipLat,
        ipLng
    };

    try {
        const experts = await getExperts(filters);
        return NextResponse.json(experts);
    } catch (error) {
        console.error("Search API Error:", error);
        return NextResponse.json({ message: "Error searching experts" }, { status: 500 });
    }
}
