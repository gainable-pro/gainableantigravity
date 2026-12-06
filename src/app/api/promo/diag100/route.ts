import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const DIAG100_PLAN_ID = "PROMO_DIAG100_PREMIUM";
const DIAG100_MAX_USES = 100;

export async function GET() {
    try {
        const usedCount = await prisma.subscription.count({
            where: { planId: DIAG100_PLAN_ID },
        });
        const remaining = Math.max(0, DIAG100_MAX_USES - usedCount);
        return NextResponse.json({
            valid: remaining > 0,
            code: "DIAG100",
            maxUses: DIAG100_MAX_USES,
            usedCount,
            remaining,
        });
    } catch {
        return NextResponse.json({
            valid: true,
            code: "DIAG100",
            maxUses: DIAG100_MAX_USES,
            usedCount: 0,
            remaining: DIAG100_MAX_USES,
        });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json().catch(() => ({}));
        const code = String(body.promoCode || "").trim().toUpperCase();
        const expertId = String(body.expertId || "").trim();

        if (code !== "DIAG100" || !expertId) {
            return NextResponse.json(
                { error: "Code promotionnel invalide." },
                { status: 400 }
            );
        }

        const result = await prisma.$transaction(async (tx) => {
            const expert = await tx.expert.findUnique({
                where: { id: expertId },
                include: { subscription: true },
            });
            if (!expert) {
                throw new Error("EXPERT_NOT_FOUND");
            }
            if (expert.expert_type !== "diagnostics_dpe") {
                throw new Error("NOT_DIAG");
            }
            if (expert.subscription?.status === "active") {
                return { alreadyActive: true };
            }

            const usedCount = await tx.subscription.count({
                where: { planId: DIAG100_PLAN_ID },
            });
            if (usedCount >= DIAG100_MAX_USES) {
                throw new Error("DIAG100_EXHAUSTED");
            }

            const periodEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
            await tx.subscription.upsert({
                where: { expertId: expert.id },
                update: {
                    stripeId: `promo_diag100_${expert.id}`,
                    status: "active",
                    planId: DIAG100_PLAN_ID,
                    currentPeriodEnd: periodEnd,
                },
                create: {
                    expertId: expert.id,
                    stripeId: `promo_diag100_${expert.id}`,
                    status: "active",
                    planId: DIAG100_PLAN_ID,
                    currentPeriodEnd: periodEnd,
                },
            });

            await tx.expert.update({
                where: { id: expert.id },
                data: { status: "active" },
            });

            return { alreadyActive: false, remaining: DIAG100_MAX_USES - (usedCount + 1) };
        });

        return NextResponse.json({
            ok: true,
            activated: true,
            ...result,
        });
    } catch (e: any) {
        if (e?.message === "DIAG100_EXHAUSTED") {
            return NextResponse.json(
                { error: "Les 100 utilisations du code promo DIAG100 ont toutes été attribuées." },
                { status: 400 }
            );
        }
        if (e?.message === "NOT_DIAG") {
            return NextResponse.json(
                { error: "Le code DIAG100 est exclusivement réservé aux Diagnostiqueurs Immobiliers." },
                { status: 400 }
            );
        }
        return NextResponse.json(
            { error: "Impossible d'activer le code promo." },
            { status: 500 }
        );
    }
}
