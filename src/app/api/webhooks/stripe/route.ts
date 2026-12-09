import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import Stripe from "stripe";
import { resolveCommercialPromoCode } from "@/lib/commercial-codes";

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

    const session = event.data.object as Stripe.Checkout.Session;
    const invoice = event.data.object as Stripe.Invoice;
    const subscription = event.data.object as Stripe.Subscription;

    try {
        // ----------------------------------------------------
        // 1. Checkout Completed -> Activate Expert + Attribute Commercial Sale (Link or Promo Code)
        // ----------------------------------------------------
        if (event.type === "checkout.session.completed") {
            const expertId = session.metadata?.expertId;
            let prospectId = session.metadata?.prospectId || "";
            let commercialId = session.metadata?.commercialId || "";
            let promoCodeUsed = session.metadata?.promoCode || "";
            const subscriptionId = session.subscription as string;

            // If no commercialId in metadata, check if customer entered a commercial PromotionCode directly on Stripe Checkout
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

            // Also recover commercialId if promoCodeUsed was in metadata without commercialId
            if (!commercialId && promoCodeUsed) {
                const resolved = await resolveCommercialPromoCode(promoCodeUsed);
                if (resolved) {
                    commercialId = resolved.commercial.id;
                    promoCodeUsed = resolved.canonicalCode;
                }
            }

            // Compute exact HT amount (excluding VAT when automatic_tax is active)
            const totalCents = session.amount_total || 0;
            const taxCents = session.total_details?.amount_tax || 0;
            const amountHT =
                totalCents > 0
                    ? Math.round(((totalCents - taxCents) / 100) * 100) / 100
                    : 1200;

            // Record sale for the commercial (both direct payment links AND promo code self-serve signups!)
            if (commercialId) {
                try {
                    let targetProspectId = prospectId;

                    // If self-serve signup via Promo Code (no prospectId yet), link to existing prospect or create one from Expert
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

                        // Try matching an existing prospect in this commercial's portfolio
                        const existingProspect = await prisma.commercialProspect.findFirst({
                            where: {
                                commercialId,
                                OR: [
                                    ...(siretClean ? [{ siret: siretClean }] : []),
                                    ...(customerEmail ? [{ email: { equals: customerEmail, mode: "insensitive" as const } }] : []),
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
                                    telephone: expertRecord?.telephone || session.customer_details?.phone || null,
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

                        // Prevent duplicate sale record on webhook retry (within last 10 minutes)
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

            if (expertId && expertId !== "pending_creation") {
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
        }

        // ----------------------------------------------------
        // 2. Invoice Paid -> Store Invoice PDF
        // ----------------------------------------------------
        if (event.type === "invoice.payment_succeeded") {
            const customerId = invoice.customer as string;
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

        // ----------------------------------------------------
        // 3. Subscription Updated (Renewals, Cancellations)
        // ----------------------------------------------------
        if (event.type === "customer.subscription.updated") {
            await prisma.subscription.update({
                where: { stripeId: subscription.id },
                data: {
                    status: subscription.status,
                    currentPeriodEnd: (subscription as any).current_period_end
                        ? new Date((subscription as any).current_period_end * 1000)
                        : new Date(),
                },
            });
        }

        return NextResponse.json({ received: true });
    } catch (error: any) {
        console.error("Webhook processing error:", error);
        return NextResponse.json({ error: "Webhook handler error" }, { status: 500 });
    }
}
