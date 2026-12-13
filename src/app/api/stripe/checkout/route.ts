import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import {
    resolveCommercialPromoCode,
    ensureStripeCommercialCoupon,
} from "@/lib/commercial-codes";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
    return NextResponse.json({}, { headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
    const limit = checkRateLimit(req, "stripe-checkout", 20, 10 * 60 * 1000);
    if (!limit.allowed) {
        return NextResponse.json(
            { error: "Trop de requêtes. Veuillez patienter quelques instants." },
            { status: 429, headers: CORS_HEADERS }
        );
    }

    try {
        const body = await req.json();
        const { planId, expertId, email, interval, promoCode, ref, returnUrl, cancelUrl } = body;

        if (!planId) return NextResponse.json({ error: "Missing planId" }, { status: 400 });

        // Resolve commercial promo code (-5%, -10% or base tracking code) OR Stripe promotion code
        const targetCode = (promoCode || ref || "").trim();
        let commercialId: string | null = null;
        let canonicalPromoCode = targetCode;
        let discountPercent: 0 | 5 | 10 = 0;
        let stripePromotionCodeId: string | null = null;
        if (targetCode) {
            const resolved = await resolveCommercialPromoCode(targetCode);
            if (resolved) {
                commercialId = resolved.commercial.id;
                canonicalPromoCode = resolved.canonicalCode;
                discountPercent = resolved.discountPercent;
            }
            try {
                const promoList = await stripe.promotionCodes.list({
                    code: String(targetCode).trim(),
                    active: true,
                    limit: 1,
                });
                if (promoList.data.length > 0) {
                    stripePromotionCodeId = promoList.data[0].id;
                }
            } catch {
                // Ignore promo lookup failure and fall back to allow_promotion_codes
            }
        }

        let priceId = "";
        const origin = req.headers.get("origin") || "";
        const host = req.headers.get("host") || "";
        const isMorocco =
            planId === "cvc_ma" ||
            body.country === "MA" ||
            origin.includes("gainable.ma") ||
            host.includes("gainable.ma");

        if (isMorocco && (planId === "cvc" || planId === "cvc_ma")) {
            if (expertId && expertId !== "pending_creation") {
                const expert = await prisma.expert.findUnique({
                    where: { id: expertId },
                    select: { pays: true, ville: true, code_postal: true },
                });
                const cleanPays = (expert?.pays || "").toLowerCase().trim();
                const isMoroccoValid =
                    cleanPays === "maroc" || cleanPays === "morocco" || cleanPays === "ma";
                if (!isMoroccoValid) {
                    return NextResponse.json(
                        {
                            error: "Ce tarif d'adhésion en Dirhams (8 500 MAD) est strictement réservé aux entreprises immatriculées et domiciliées au Maroc. Votre compte est localisé hors du Maroc. Veuillez sélectionner le tarif Gainable.fr.",
                        },
                        { status: 403 }
                    );
                }
            }

            if (interval === "monthly") {
                priceId =
                    process.env.STRIPE_PRICE_CVC_MA_MONTHLY ||
                    "price_1Uh8crGfw444kXxvg4ktAjar";
            } else {
                priceId =
                    process.env.STRIPE_PRICE_CVC_MA_YEARLY ||
                    "price_1Uh8UlGfw444kXxvKFy2BP7F";
            }
        } else if (planId === "cvc") {
            if (interval === "monthly") {
                priceId =
                    process.env.STRIPE_PRICE_CVC_MONTHLY_120 ||
                    "price_1UXruXGfw444kXxvFJGU7dbA";
            } else {
                priceId =
                    process.env.STRIPE_PRICE_CVC_1200 ||
                    "price_1UXru5Gfw444kXxv9AB77PIA";
            }
        } else if (planId === "diag") {
            if (interval === "monthly") {
                priceId =
                    process.env.STRIPE_PRICE_DIAG_MONTHLY ||
                    "price_1ThvmEGfw444kXxvPDCsSip1";
            } else {
                priceId =
                    process.env.STRIPE_PRICE_DIAG ||
                    "price_1ThvldGfw444kXxv8MArvpef";
            }
        } else {
            return NextResponse.json(
                { error: "Invalid plan ID configuration" },
                { status: 400 }
            );
        }

        const baseUrl = isMorocco
            ? "https://www.gainable.ma"
            : process.env.NEXT_PUBLIC_APP_URL || origin || "https://www.gainable.fr";

        let stripeCustomerId: string | undefined = undefined;
        if (expertId && expertId !== "pending_creation") {
            const existingExpert = await prisma.expert.findUnique({
                where: { id: expertId },
                select: { stripeCustomerId: true },
            });
            if (existingExpert?.stripeCustomerId) {
                stripeCustomerId = existingExpert.stripeCustomerId;
            }
        }

        const sanitizeRelativePath = (p: any, fallback: string) => {
            if (typeof p !== "string" || !p.trim()) return fallback;
            const trimmed = p.trim();
            if (
                trimmed.startsWith("http://") ||
                trimmed.startsWith("https://") ||
                trimmed.startsWith("//") ||
                trimmed.includes("\\")
            ) {
                return fallback;
            }
            return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
        };

        const successPath = sanitizeRelativePath(returnUrl, "/inscription/paiement/succes");
        const cancelPath = sanitizeRelativePath(cancelUrl, "/inscription?canceled=true");

        const successUrl = `${baseUrl}${successPath}?success=true&session_id={CHECKOUT_SESSION_ID}`;
        const cancelUrlFull = `${baseUrl}${cancelPath}`;

        const metaPayload = {
            expertId: expertId || "pending_creation",
            commercialId: commercialId || "",
            promoCode: canonicalPromoCode || "",
            discountPercent: String(discountPercent),
            planId: String(planId),
        };

        const sessionParams: any = {
            mode: "subscription",
            payment_method_types: ["card"],
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            metadata: metaPayload,
            subscription_data: {
                metadata: metaPayload,
            },
            automatic_tax: { enabled: true },
            success_url: successUrl,
            cancel_url: cancelUrlFull,
        };

        // Apply -5% or -10% commercial coupon automatically if valid promo code was entered, else Stripe PromotionCode if found
        if (discountPercent === 5 || discountPercent === 10) {
            const couponId = await ensureStripeCommercialCoupon(
                stripe,
                discountPercent,
                interval === "monthly" ? "monthly" : "yearly"
            );
            sessionParams.discounts = [{ coupon: couponId }];
        } else if (stripePromotionCodeId) {
            sessionParams.discounts = [{ promotion_code: stripePromotionCodeId }];
        } else {
            sessionParams.allow_promotion_codes = true;
        }

        if (stripeCustomerId) {
            sessionParams.customer = stripeCustomerId;
        } else if (email) {
            sessionParams.customer_email = email;
        }

        const session = await stripe.checkout.sessions.create(sessionParams);

        return NextResponse.json({ url: session.url }, { headers: CORS_HEADERS });
    } catch (error: any) {
        console.error("Stripe Checkout Error:", error);
        return NextResponse.json(
            {
                error: "Internal Server Error",
                ...(process.env.NODE_ENV !== "production" ? { details: error.message } : {}),
            },
            { status: 500, headers: CORS_HEADERS }
        );
    }
}
