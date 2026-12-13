import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import {
    validateAndBuildRegistrationPayload,
    createUserAndExpertFromPayload,
    sendRegistrationConfirmationEmail,
    createDeferredStripeRegistration,
    buildAuthCookieHeader,
} from "@/lib/registration-flow";

export async function POST(req: Request) {
    const limit = checkRateLimit(req, "public-register", 10, 15 * 60 * 1000);
    if (!limit.allowed) {
        return NextResponse.json(
            { message: "Trop de tentatives d'inscription. Veuillez patienter quelques minutes." },
            { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
        );
    }

    try {
        const body = await req.json();
        const origin = req.headers.get("origin") || "";
        const host = req.headers.get("host") || "";

        const validation = await validateAndBuildRegistrationPayload(body, { origin, host });
        if (!validation.ok) {
            return NextResponse.json({ message: validation.message }, { status: validation.status });
        }

        const { payload, isFreeDirect, isDiag100Promo } = validation;

        // 1. FREE DIRECT REGISTRATION (Bureau d'étude OR Diagnostiqueur with DIAG100 100% free promo)
        // -> Account created immediately + confirmation email sent from contact@gainable.fr + user auto-logged in!
        if (isFreeDirect) {
            const created = await createUserAndExpertFromPayload(payload, {
                isDiag100Promo,
            });

            await sendRegistrationConfirmationEmail({
                to: payload.email,
                nomEntreprise: payload.nomEntreprise,
                representativeName: payload.representativeName,
                expertType: payload.expertType,
                isMorocco: payload.isMorocco,
                paidOrPromoActivated: isDiag100Promo,
            });

            const authCookie = buildAuthCookieHeader(created.user, true);

            return NextResponse.json(
                {
                    mode: "DIRECT_REGISTERED",
                    message: "Compte créé avec succès",
                    userId: created.user.id,
                    expertId: created.expert.id,
                    slug: created.expert.slug,
                    nomEntreprise: created.expert.nom_entreprise,
                    freeActivated: isDiag100Promo,
                    promoApplied: isDiag100Promo ? "DIAG100" : null,
                    remainingSpots: created.remainingDiag100,
                    autoConnected: true,
                },
                {
                    status: 201,
                    headers: { "Set-Cookie": authCookie },
                }
            );
        }

        // 2. PAID REGISTRATION (Installateur CVC OR Diagnostiqueur without DIAG100, including partial discount codes)
        // -> DO NOT create User/Expert before Stripe payment succeeds!
        const baseUrl = payload.isMorocco
            ? "https://www.gainable.ma"
            : process.env.NEXT_PUBLIC_APP_URL || origin || "https://www.gainable.fr";

        const deferred = await createDeferredStripeRegistration({
            payload,
            baseUrl,
        });

        return NextResponse.json(
            {
                mode: "STRIPE_CHECKOUT",
                message: "Redirection vers le paiement sécurisé Stripe",
                checkoutUrl: deferred.checkoutUrl,
                attemptId: deferred.attemptId,
            },
            { status: 200 }
        );
    } catch (error: any) {
        if (error?.message === "DIAG100_EXHAUSTED") {
            return NextResponse.json(
                { message: "Les 100 places offertes du code promo DIAG100 ont toutes été attribuées." },
                { status: 400 }
            );
        }
        console.error("Registration Error:", error);
        return NextResponse.json(
            { message: "Erreur lors de l'initialisation de l'inscription : " + (error?.message || String(error)) },
            { status: 500 }
        );
    }
}
