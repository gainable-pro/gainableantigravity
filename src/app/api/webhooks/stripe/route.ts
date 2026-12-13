import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import Stripe from "stripe";
import { resolveCommercialPromoCode } from "@/lib/commercial-codes";
import {
    completePaidRegistrationFromSession,
    recordRegistrationPaymentFailure,
} from "@/lib/registration-flow";

export async function POST(req: NextRequest) {
    const body = await req.text();
    const signature = (await headers()).get("Stripe-Signature") as string;

    let event: Stripe.Event;

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret || !signature) {
        return NextResponse.json(
            { error: "Webhook signature or secret missing" },
            { status: 400 }
        );
    }

    try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch {
        return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
    }

    try {
        // ----------------------------------------------------
        // 1. Checkout Completed -> Finalize Deferred Registration OR Activate Existing Expert + Commercial Attribution
        // ----------------------------------------------------
        if (event.type === "checkout.session.completed") {
            const session = event.data.object as Stripe.Checkout.Session;
            const registrationAttemptId = session.metadata?.registrationAttemptId;
            let expertId = session.metadata?.expertId || "";
            const prospectId = session.metadata?.prospectId || "";
            let commercialId = session.metadata?.commercialId || "";
            let promoCodeUsed = session.metadata?.promoCode || "";
            const subscriptionId = session.subscription as string;

            // A. First finalize deferred registration if applicable so Expert exists in DB for commercial attribution!
            if (registrationAttemptId) {
                const completed = await completePaidRegistrationFromSession(session);
                if (completed?.expert?.id) {
                    expertId = completed.expert.id;
                }
            }
            // B. Existing Expert subscribing from /dashboard/factures
            else if (expertId && expertId !== "pending_creation") {
                await prisma.expert.update({
                    where: { id: expertId },
                    data: {
                        stripeCustomerId: ((session.customer as any) as string) || null,
                        status: "active",
                    },
                });

                if (subscriptionId) {
                    const subDetails = await stripe.subscriptions.retrieve(subscriptionId);
                    const sub = subDetails as Stripe.Subscription;

                    await prisma.subscription.upsert({
                        where: { stripeId: sub.id },
                        update: {
                            status: sub.status,
                            planId: sub.items.data[0]?.price?.id ?? "",
                            currentPeriodEnd: (sub as any).current_period_end
                                ? new Date((sub as any).current_period_end * 1000)
                                : new Date(),
                        },
                        create: {
                            expertId,
                            stripeId: sub.id,
                            status: sub.status,
                            planId: sub.items.data[0]?.price?.id ?? "",
                            currentPeriodEnd: (sub as any).current_period_end
                                ? new Date((sub as any).current_period_end * 1000)
                                : new Date(),
                        },
                    });
                }
            }

            // C. Commercial Attribution (Payment link OR -5%/-10% promo code)
            if (!commercialId) {
                try {
                    const fullSession = await stripe.checkout.sessions.retrieve(session.id, {
                        expand: ["discounts.promotion_code"],
                    });
                    const discountsList = (fullSession as any).discounts || [];
                    for (const d of discountsList) {
                        const promoObj = d?.promotion_code;
                        if (promoObj && typeof promoObj === "object") {
                            if (promoObj.metadata?.commercialId) {
                                commercialId = promoObj.metadata.commercialId;
                                promoCodeUsed = promoObj.code || promoObj.metadata.promoCode || "";
                                break;
                            }
                            if (promoObj.code) {
                                const resolved = await resolveCommercialPromoCode(promoObj.code);
                                if (resolved) {
                                    commercialId = resolved.commercial.id;
                                    promoCodeUsed = resolved.canonicalCode;
                                    break;
                                }
                            }
                        }
                    }
                } catch (expandErr) {
                    console.warn("Stripe promo code expand check warning:", expandErr);
                }
            }

            if (!commercialId && promoCodeUsed) {
                const resolved = await resolveCommercialPromoCode(promoCodeUsed);
                if (resolved) {
                    commercialId = resolved.commercial.id;
                    promoCodeUsed = resolved.canonicalCode;
                }
            }

            const totalCents = session.amount_total || 0;
            const taxCents = session.total_details?.amount_tax || 0;
            const amountHT =
                totalCents > 0
                    ? Math.round(((totalCents - taxCents) / 100) * 100) / 100
                    : 1200;

            if (commercialId) {
                try {
                    let targetProspectId = prospectId;

                    if (!targetProspectId) {
                        const expertRecord =
                            expertId && expertId !== "pending_creation"
                                ? await prisma.expert.findUnique({
                                      where: { id: expertId },
                                      include: { user: true },
                                  })
                                : null;

                        const customerEmail = (
                            expertRecord?.user?.email ||
                            session.customer_details?.email ||
                            session.customer_email ||
                            ""
                        )
                            .trim()
                            .toLowerCase();
                        const siretClean = (expertRecord?.siret || "").trim();
                        const companyName =
                            expertRecord?.nom_entreprise ||
                            session.customer_details?.name ||
                            customerEmail ||
                            "Client Code Promo";

                        const existingProspect = await prisma.commercialProspect.findFirst({
                            where: {
                                commercialId,
                                OR: [
                                    ...(siretClean ? [{ siret: siretClean }] : []),
                                    ...(customerEmail
                                        ? [{ email: { equals: customerEmail, mode: "insensitive" as const } }]
                                        : []),
                                    { nomEntreprise: { equals: companyName, mode: "insensitive" as const } },
                                ],
                            },
                        });

                        if (existingProspect) {
                            targetProspectId = existingProspect.id;
                        } else {
                            const createdProspect = await prisma.commercialProspect.create({
                                data: {
                                    commercialId,
                                    nomEntreprise: companyName,
                                    nomContact: expertRecord?.representant_nom || companyName,
                                    prenomContact: expertRecord?.representant_prenom || null,
                                    email: customerEmail || null,
                                    telephone:
                                        expertRecord?.telephone || session.customer_details?.phone || null,
                                    siret: siretClean || null,
                                    adresse: expertRecord
                                        ? `${expertRecord.adresse || ""}, ${expertRecord.code_postal || ""} ${expertRecord.ville || ""}`.trim()
                                        : null,
                                    siteWeb: expertRecord?.site_web || null,
                                    status: "VENTE_EFFECTUEE",
                                    commentaire: promoCodeUsed
                                        ? `Souscription directe sur le site avec le Code Promo : ${promoCodeUsed}`
                                        : `Souscription directe en ligne rattachée au commercial`,
                                },
                            });
                            targetProspectId = createdProspect.id;
                        }
                    }

                    if (targetProspectId) {
                        await prisma.commercialProspect.update({
                            where: { id: targetProspectId },
                            data: { status: "VENTE_EFFECTUEE" },
                        });

                        const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
                        const recentDuplicate = await prisma.commercialSale.findFirst({
                            where: {
                                commercialId,
                                prospectId: targetProspectId,
                                createdAt: { gte: tenMinAgo },
                            },
                        });

                        if (!recentDuplicate) {
                            await prisma.commercialSale.create({
                                data: {
                                    commercialId,
                                    prospectId: targetProspectId,
                                    paiementType: promoCodeUsed
                                        ? `CODE_PROMO (${promoCodeUsed})`
                                        : "STRIPE_ONLINE",
                                    dateVente: new Date(),
                                    montant: amountHT,
                                    status: "VALIDEE",
                                },
                            });
                        }
                    }
                } catch (err) {
                    console.error("Error processing commercial sale attribution webhook:", err);
                }
            }
        }

        // ----------------------------------------------------
        // 1b. Payment Failed / Expired -> Surface Error in Admin (NO User/Expert account created!)
        // ----------------------------------------------------
        if (event.type === "checkout.session.async_payment_failed") {
            const session = event.data.object as Stripe.Checkout.Session;
            await recordRegistrationPaymentFailure({
                attemptId: session.metadata?.registrationAttemptId || null,
                stripeSessionId: session.id,
                email: session.customer_details?.email || session.customer_email || null,
                status: "PAYMENT_FAILED",
                errorMessage: "Échec du paiement asynchrone sur Stripe Checkout.",
            });
        }

        if (event.type === "checkout.session.expired") {
            const session = event.data.object as Stripe.Checkout.Session;
            await recordRegistrationPaymentFailure({
                attemptId: session.metadata?.registrationAttemptId || null,
                stripeSessionId: session.id,
                email: session.customer_details?.email || session.customer_email || null,
                status: "EXPIRED",
                errorMessage: "Session de paiement Stripe expirée sans paiement finalisé.",
            });
        }

        if (event.type === "invoice.payment_failed") {
            const invoice = event.data.object as Stripe.Invoice;
            const subMetaAttemptId =
                (invoice as any)?.subscription_details?.metadata?.registrationAttemptId ||
                invoice.metadata?.registrationAttemptId ||
                null;
            const customerEmail = invoice.customer_email || null;
            const reason =
                (invoice as any)?.last_finalization_error?.message ||
                "Échec de débit de la carte bancaire sur la facture d'inscription Stripe.";

            await recordRegistrationPaymentFailure({
                attemptId: subMetaAttemptId,
                email: customerEmail,
                status: "PAYMENT_FAILED",
                errorMessage: reason,
            });
        }

        if (event.type === "payment_intent.payment_failed") {
            const pi = event.data.object as Stripe.PaymentIntent;
            const lastErr = pi.last_payment_error;
            const declineCode = lastErr?.decline_code ? ` (${lastErr.decline_code})` : "";
            const errMsg = lastErr?.message
                ? `Paiement refusé : ${lastErr.message}${declineCode}`
                : `Paiement carte refusé sur Stripe${declineCode}`;
            const email =
                pi.receipt_email ||
                lastErr?.payment_method?.billing_details?.email ||
                null;

            await recordRegistrationPaymentFailure({
                attemptId: pi.metadata?.registrationAttemptId || null,
                email,
                status: "PAYMENT_FAILED",
                errorMessage: errMsg,
            });
        }

        // ----------------------------------------------------
        // 2. Invoice Paid -> Store Invoice PDF
        // ----------------------------------------------------
        if (event.type === "invoice.payment_succeeded") {
            const invoice = event.data.object as Stripe.Invoice;
            const customerId = invoice.customer as string;
            if (customerId) {
                const expert = await prisma.expert.findUnique({
                    where: { stripeCustomerId: customerId },
                });

                if (expert) {
                    await prisma.invoice.upsert({
                        where: { stripeId: invoice.id },
                        update: {
                            amount: invoice.total,
                            status: "paid",
                            pdfUrl: invoice.hosted_invoice_url || invoice.invoice_pdf,
                        },
                        create: {
                            expertId: expert.id,
                            stripeId: invoice.id,
                            amount: invoice.total,
                            status: "paid",
                            pdfUrl: invoice.hosted_invoice_url || invoice.invoice_pdf,
                        },
                    });
                }
            }
        }

        // ----------------------------------------------------
        // 3. Subscription Updated (Renewals, Cancellations)
        // ----------------------------------------------------
        if (event.type === "customer.subscription.updated") {
            const subscription = event.data.object as Stripe.Subscription;
            await prisma.subscription
                .update({
                    where: { stripeId: subscription.id },
                    data: {
                        status: subscription.status,
                        currentPeriodEnd: (subscription as any).current_period_end
                            ? new Date((subscription as any).current_period_end * 1000)
                            : new Date(),
                    },
                })
                .catch(() => {});
        }

        return NextResponse.json({ received: true });
    } catch (error: any) {
        console.error("Webhook processing error:", error);
        return NextResponse.json({ error: "Webhook handler error" }, { status: 500 });
    }
}
