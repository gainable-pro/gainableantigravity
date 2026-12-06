import { NextRequest, NextResponse } from "next/server";
import emails from "@/data/cvc_fr_ch_be_7791.json";

export const dynamic = "force-dynamic";

const SYNC_TOKEN = "9f4b2e8c71d04a63b8e251c90a74d3f1";

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "https://manageo.campagne-marketing.com",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    if (searchParams.get("token") !== SYNC_TOKEN) {
        return new NextResponse("Not Found", { status: 404 });
    }

    const format = searchParams.get("format") || "json";
    if (format === "txt") {
        return new NextResponse((emails as string[]).join("\n"), {
            status: 200,
            headers: {
                ...CORS_HEADERS,
                "Content-Type": "text/plain; charset=utf-8",
            },
        });
    }

    if (format === "csv") {
        const csv = "Email\n" + (emails as string[]).join("\n") + "\n";
        return new NextResponse(csv, {
            status: 200,
            headers: {
                ...CORS_HEADERS,
                "Content-Type": "text/csv; charset=utf-8",
            },
        });
    }

    return NextResponse.json(
        { count: (emails as string[]).length, emails },
        { status: 200, headers: CORS_HEADERS }
    );
}
