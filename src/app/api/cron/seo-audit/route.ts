import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Permanently disabled per owner instruction: do not send automated daily SEO audit emails.
export async function GET() {
    return NextResponse.json({
        disabled: true,
        message: "Daily SEO audit email cron permanently disabled.",
    });
}
