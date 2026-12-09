import { prisma } from "@/lib/prisma";
import Stripe from "stripe";

export interface CommercialPromoCodes {
    baseCode: string;
    code5: string;
    code10: string;
}

export interface ResolvedCommercialPromo {
    commercial: {
        id: string;
        email: string;
        commercialProfile: {
            prenom: string | null;
            nom: string | null;
            commissionRate: number | null;
            commissionTier: string | null;
        } | null;
    };
    codes: CommercialPromoCodes;
    discountPercent: 0 | 5 | 10;
    canonicalCode: string;
}

function cleanAlphaToken(raw?: string | null): string {
    if (!raw) return "";
    return raw
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase()
        .replace(/[^A-Z]/g, "");
}

export function generateCommercialCode(user: {
    email: string;
    commercialProfile?: { prenom?: string | null; nom?: string | null } | null;
}): string {
    const prenom = cleanAlphaToken(user.commercialProfile?.prenom);
    if (prenom.length >= 3) return prenom;

    const emailPart = cleanAlphaToken(user.email.split("@")[0].split(".")[0]);
    return emailPart.length >= 3 ? emailPart : "PRO";
}

export async function getAllCommercialsPromoMap(): Promise<
    Map<
        string,
        {
            commercial: ResolvedCommercialPromo["commercial"];
            codes: CommercialPromoCodes;
        }
    >
> {
    const commercials = await prisma.user.findMany({
        where: {
            OR: [
                { role: "commercial" },
                { commercialProfile: { isNot: null } },
            ],
        },
        orderBy: { created_at: "asc" },
        select: {
            id: true,
            email: true,
            commercialProfile: {
                select: {
                    prenom: true,
                    nom: true,
                    commissionRate: true,
                    commissionTier: true,
                },
            },
        },
    });

    const usedBases = new Set<string>();
    const map = new Map<
        string,
        {
            commercial: ResolvedCommercialPromo["commercial"];
            codes: CommercialPromoCodes;
        }
    >();

    for (const c of commercials) {
        let base = generateCommercialCode(c);
        if (usedBases.has(base)) {
            const nomPrefix = cleanAlphaToken(c.commercialProfile?.nom).slice(0, 2);
            if (nomPrefix && !usedBases.has(`${base}${nomPrefix}`)) {
                base = `${base}${nomPrefix}`;
            } else {
                const nomFull = cleanAlphaToken(c.commercialProfile?.nom).slice(0, 4);
                if (nomFull && !usedBases.has(`${base}${nomFull}`)) {
                    base = `${base}${nomFull}`;
                } else {
                    const idSuffix = cleanAlphaToken(c.id).slice(0, 3) || "X";
                    base = `${base}${idSuffix}`;
                }
            }
        }
        usedBases.add(base);

        map.set(c.id, {
            commercial: c,
            codes: {
                baseCode: base,
                code5: `${base}5`,
                code10: `${base}10`,
            },
        });
    }

    return map;
}

export async function getCommercialPromoCodesByUserId(
    userId: string
): Promise<CommercialPromoCodes> {
    const map = await getAllCommercialsPromoMap();
    const entry = map.get(userId);
    if (entry) return entry.codes;

    return {
        baseCode: "COMMERCIAL",
        code5: "COMMERCIAL5",
        code10: "COMMERCIAL10",
    };
}

export async function resolveCommercialPromoCode(
    rawInput: string | null | undefined
): Promise<ResolvedCommercialPromo | null> {
    if (!rawInput) return null;
    const normalized = rawInput
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");

    if (!normalized || normalized === "DIAG100") return null;

    const map = await getAllCommercialsPromoMap();

    // 1. Exact match on CODE10, CODE5, or BASECODE
    for (const { commercial, codes } of map.values()) {
        if (normalized === codes.code10) {
            return {
                commercial,
                codes,
                discountPercent: 10,
                canonicalCode: codes.code10,
            };
        }
        if (normalized === codes.code5) {
            return {
                commercial,
                codes,
                discountPercent: 5,
                canonicalCode: codes.code5,
            };
        }
        if (normalized === codes.baseCode) {
            return {
                commercial,
                codes,
                discountPercent: 0,
                canonicalCode: codes.baseCode,
            };
        }
    }

    // 2. Fallback: last name + 5 / 10 or email prefix + 5 / 10
    let suffixDiscount: 0 | 5 | 10 = 0;
    let alphaPart = normalized;
    if (normalized.endsWith("10") && normalized.length > 4) {
        suffixDiscount = 10;
        alphaPart = normalized.slice(0, -2);
    } else if (normalized.endsWith("5") && normalized.length > 3) {
        suffixDiscount = 5;
        alphaPart = normalized.slice(0, -1);
    }

    for (const { commercial, codes } of map.values()) {
        const nomClean = cleanAlphaToken(commercial.commercialProfile?.nom);
        const emailPrefix = cleanAlphaToken(commercial.email.split("@")[0]);
        if (
            (nomClean && alphaPart === nomClean) ||
            (emailPrefix && alphaPart === emailPrefix)
        ) {
            const canonicalCode =
                suffixDiscount === 10
                    ? codes.code10
                    : suffixDiscount === 5
                    ? codes.code5
                    : codes.baseCode;
            return {
                commercial,
                codes,
                discountPercent: suffixDiscount,
                canonicalCode,
            };
        }
    }

    return null;
}

export async function findCommercialByCode(code: string) {
    const resolved = await resolveCommercialPromoCode(code);
    return resolved ? resolved.commercial : null;
}

export async function ensureStripeCommercialCoupon(
    stripe: Stripe,
    discountPercent: 5 | 10,
    interval: "yearly" | "monthly" = "yearly"
): Promise<string> {
    const couponId =
        interval === "monthly"
            ? `GAINABLE_COMM_${discountPercent}PCT_12M`
            : `GAINABLE_COMM_${discountPercent}PCT_ONCE`;

    try {
        const existing = await stripe.coupons.retrieve(couponId);
        if (existing && !("deleted" in existing && existing.deleted)) {
            return existing.id;
        }
    } catch {
        // Create below if not found
    }

    const created = await stripe.coupons.create(
        interval === "monthly"
            ? {
                  id: couponId,
                  percent_off: discountPercent,
                  duration: "repeating",
                  duration_in_months: 12,
                  name: `Remise Partenaire -${discountPercent}% (12 mois)`,
              }
            : {
                  id: couponId,
                  percent_off: discountPercent,
                  duration: "once",
                  name: `Remise Partenaire -${discountPercent}%`,
              }
    );
    return created.id;
}

export async function syncStripePromoCodesForCommercial(
    stripe: Stripe,
    commercialId: string,
    codes: CommercialPromoCodes
): Promise<void> {
    try {
        const [coupon5, coupon10] = await Promise.all([
            ensureStripeCommercialCoupon(stripe, 5, "yearly"),
            ensureStripeCommercialCoupon(stripe, 10, "yearly"),
        ]);

        for (const item of [
            { code: codes.code5, coupon: coupon5, pct: "5" },
            { code: codes.code10, coupon: coupon10, pct: "10" },
        ]) {
            const existingList = await stripe.promotionCodes.list({
                code: item.code,
                limit: 1,
            });
            if (existingList.data.length === 0) {
                await stripe.promotionCodes.create({
                    promotion: {
                        type: "coupon",
                        coupon: item.coupon,
                    },
                    code: item.code,
                    metadata: {
                        commercialId,
                        discountPercent: item.pct,
                        promoCode: item.code,
                    },
                });
            }
        }
    } catch (err) {
        console.warn("Stripe PromotionCode sync warning:", err);
    }
}
