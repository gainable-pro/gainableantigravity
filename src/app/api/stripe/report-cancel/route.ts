import { NextRequest, NextResponse } from "next/server";
import { recordRegistrationPaymentFailure } from "@/lib/registration-flow";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const attemptId = typeof body?.attemptId === "string" ? body.attemptId.trim() : "";

        if (!attemptId) {
            return NextResponse.json({ ok: false }, { status: 400 });
        }

        await recordRegistrationPaymentFailure({
            attemptId,
            status: "CANCELED",
            errorMessage: "Paiement annulé ou interrompu par le client avant validation sur Stripe.",
        });

        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("[ReportCancelError]", error);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
