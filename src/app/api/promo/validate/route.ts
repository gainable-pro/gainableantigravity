import { NextRequest, NextResponse } from "next/server";
import { resolveCommercialPromoCode } from "@/lib/commercial-codes";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
    try {
        const code = (req.nextUrl.searchParams.get("code") || "").trim();
        if (!code) {
            return NextResponse.json({ valid: false, discountPercent: 0 });
        }

        const resolved = await resolveCommercialPromoCode(code);
        if (!resolved) {
            return NextResponse.json({ valid: false, discountPercent: 0 });
        }

        return NextResponse.json({
            valid: true,
            canonicalCode: resolved.canonicalCode,
            discountPercent: resolved.discountPercent,
        });
    } catch (error) {
        console.error("Promo validate error:", error);
        return NextResponse.json({ valid: false, discountPercent: 0 });
    }
}
