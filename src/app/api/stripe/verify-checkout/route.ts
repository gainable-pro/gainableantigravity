import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import {
    completePaidRegistrationFromSession,
    buildAuthCookieHeader,
    recordRegistrationPaymentFailure,
} from "@/lib/registration-flow";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";

        if (!sessionId || !sessionId.startsWith("cs_")) {
            return NextResponse.json(
                { ok: false, message: "Identifiant de session Stripe manquant ou invalide." },
                { status: 400 }
            );
        }

        const session = await stripe.checkout.sessions.retrieve(sessionId);

        const isPaidOrComplete =
            session.payment_status === "paid" ||
            session.payment_status === "no_payment_required" ||
            session.status === "complete";

        if (!isPaidOrComplete) {
            await recordRegistrationPaymentFailure({
                attemptId: session.metadata?.registrationAttemptId || null,
                stripeSessionId: session.id,
                email: session.customer_details?.email || session.customer_email || null,
                status: "PAYMENT_FAILED",
                errorMessage: `Paiement non validé sur Stripe (statut: ${session.payment_status || session.status})`,
            });

            return NextResponse.json(
                {
                    ok: false,
                    message: "Le paiement n'a pas encore été confirmé par Stripe.",
                },
                { status: 402 }
            );
        }

        // Case A: Deferred registration created via SignUpForm
        const completed = await completePaidRegistrationFromSession(session);
        if (completed) {
            const authCookie = buildAuthCookieHeader(completed.user, true);
            return NextResponse.json(
                {
                    ok: true,
                    autoConnected: true,
                    email: completed.user.email,
                    nomEntreprise: completed.expert.nom_entreprise,
                    slug: completed.expert.slug,
                    expertType: completed.expert.expert_type,
                },
                {
                    status: 200,
                    headers: { "Set-Cookie": authCookie },
                }
            );
        }

        // Case B: Legacy / existing expert who paid from an existing account (metadata.expertId)
        const legacyExpertId = session.metadata?.expertId;
        if (legacyExpertId && legacyExpertId !== "pending_creation") {
            const expert = await prisma.expert.findUnique({
                where: { id: legacyExpertId },
                include: { user: true },
            });

            if (expert && expert.user) {
                const customerId =
                    typeof session.customer === "string" ? session.customer : session.customer?.id || null;

                await prisma.expert
                    .update({
                        where: { id: expert.id },
                        data: {
                            status: "active",
                            ...(customerId ? { stripeCustomerId: customerId } : {}),
                        },
                    })
                    .catch(() => {});

                const authCookie = buildAuthCookieHeader(
                    { id: expert.user.id, email: expert.user.email, role: expert.user.role },
                    true
                );

                return NextResponse.json(
                    {
                        ok: true,
                        autoConnected: true,
                        email: expert.user.email,
                        nomEntreprise: expert.nom_entreprise,
                        slug: expert.slug,
                        expertType: expert.expert_type,
                    },
                    {
                        status: 200,
                        headers: { "Set-Cookie": authCookie },
                    }
                );
            }
        }

        return NextResponse.json({
            ok: true,
            autoConnected: false,
        });
    } catch (error: any) {
        console.error("[StripeVerifyCheckoutError]", error);
        return NextResponse.json(
            { ok: false, message: "Impossible de vérifier la session de paiement." },
            { status: 500 }
        );
    }
}
