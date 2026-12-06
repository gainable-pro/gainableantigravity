import { NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { COUNTRY_PLAYBOOKS, ensureAiSalesSeeded } from "@/lib/ai-sales/market-playbooks";
import { getApifyStatus } from "@/lib/ai-sales/apify-connector";
import { getOutreachResendStatus } from "@/lib/ai-sales/outreach-sender";

export const dynamic = "force-dynamic";

export async function GET() {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        await ensureAiSalesSeeded();

        const now = new Date();
        const startOfToday = new Date(now);
        startOfToday.setHours(0, 0, 0, 0);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const [
            globalControl,
            brands,
            campaigns,
            totalDiscovered,
            discoveredToday,
            totalQualified,
            pendingHumanCount,
            sentTotal,
            sentTodayCount,
            videoWatchedCount,
            repliedPositiveCount,
            meetingsBookedCount,
            facebookOnlyCount,
            todaySpendAgg,
            monthSpendAgg,
            recentRuns,
            commercialUsers,
        ] = await Promise.all([
            prisma.aiSalesGlobalControl.findUnique({ where: { id: "global" } }),
            prisma.aiSalesBrand.findMany({ orderBy: { createdAt: "asc" } }),
            prisma.aiSalesCampaign.findMany({
                include: {
                    brand: { select: { id: true, slug: true, name: true } },
                    _count: { select: { prospects: true } },
                },
                orderBy: { createdAt: "desc" },
            }),
            prisma.aiSalesProspect.count(),
            prisma.aiSalesProspect.count({ where: { createdAt: { gte: startOfToday } } }),
            prisma.aiSalesProspect.count({
                where: {
                    stage: {
                        in: [
                            "QUALIFIED",
                            "PENDING_HUMAN",
                            "APPROVED",
                            "SENT",
                            "VIDEO_WATCHED",
                            "REPLIED_POSITIVE",
                            "MEETING_BOOKED",
                            "TRANSFERRED_TO_REP",
                        ],
                    },
                },
            }),
            prisma.aiSalesOutreachDraft.count({ where: { humanStatus: "PENDING" } }),
            prisma.aiSalesOutreachDraft.count({ where: { humanStatus: "SENT" } }),
            prisma.aiSalesOutreachDraft.count({ where: { sentAt: { gte: startOfToday } } }),
            prisma.aiSalesProspect.count({ where: { stage: "VIDEO_WATCHED" } }),
            prisma.aiSalesProspect.count({ where: { stage: "REPLIED_POSITIVE" } }),
            prisma.aiSalesProspect.count({
                where: { stage: { in: ["MEETING_BOOKED", "TRANSFERRED_TO_REP"] } },
            }),
            prisma.aiSalesCompany.count({ where: { hasFacebookOnly: true, doNotContact: false } }),
            prisma.aiSalesAgentRun.aggregate({
                where: { createdAt: { gte: startOfToday } },
                _sum: { costEur: true },
            }),
            prisma.aiSalesAgentRun.aggregate({
                where: { createdAt: { gte: startOfMonth } },
                _sum: { costEur: true },
            }),
            prisma.aiSalesAgentRun.findMany({
                take: 40,
                orderBy: { createdAt: "desc" },
                include: {
                    agent: { select: { code: true, name: true, pole: true, llmProvider: true, llmModel: true } },
                },
            }),
            prisma.user.findMany({
                where: {
                    OR: [{ role: "commercial" }, { commercialProfile: { isNot: null } }],
                },
                select: {
                    id: true,
                    email: true,
                    commercialProfile: { select: { nom: true, prenom: true } },
                },
                orderBy: { created_at: "desc" },
            }),
        ]);

        const localWorkerOnline =
            !!globalControl?.localWorkerHeartbeatAt &&
            now.getTime() - new Date(globalControl.localWorkerHeartbeatAt).getTime() < 120_000;

        const [apifyStatus, outreachStatus] = await Promise.all([
            getApifyStatus(),
            getOutreachResendStatus(),
        ]);

        return NextResponse.json({
            globalControl: {
                ...globalControl,
                localWorkerOnline,
            },
            apifyStatus,
            outreachStatus,
            brands,
            campaigns,
            playbooks: COUNTRY_PLAYBOOKS,
            kpis: {
                totalDiscovered,
                discoveredToday,
                totalQualified,
                pendingHumanCount,
                sentTotal,
                sentTodayCount,
                videoWatchedCount,
                repliedPositiveCount,
                meetingsBookedCount,
                facebookOnlyCount,
                todayCostEur: Number((todaySpendAgg._sum.costEur || 0).toFixed(4)),
                monthCostEur: Number((monthSpendAgg._sum.costEur || 0).toFixed(4)),
            },
            recentRuns,
            commercials: commercialUsers.map((u) => ({
                id: u.id,
                email: u.email,
                label:
                    u.commercialProfile?.prenom || u.commercialProfile?.nom
                        ? `${u.commercialProfile?.prenom || ""} ${u.commercialProfile?.nom || ""}`.trim()
                        : u.email,
            })),
        });
    } catch (e: any) {
        console.error("[AI Sales Overview GET]", e);
        return NextResponse.json(
            { message: e?.message || "Erreur lors du chargement de l'Agence IA" },
            { status: 500 }
        );
    }
}

export async function POST(req: Request) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const body = await req.json();
        const { action } = body;

        if (action === "update_global") {
            const data: Record<string, any> = {};
            if (typeof body.emergencyKillSwitch === "boolean") {
                data.emergencyKillSwitch = body.emergencyKillSwitch;
                data.killSwitchTriggeredBy = body.emergencyKillSwitch ? admin.email : null;
                data.killSwitchReason = body.emergencyKillSwitch
                    ? body.reason || "Activé manuellement depuis le Cockpit Admin"
                    : null;
                data.killSwitchTriggeredAt = body.emergencyKillSwitch ? new Date() : null;
            }
            if (typeof body.defaultAutonomyMode === "string") {
                data.defaultAutonomyMode = body.defaultAutonomyMode;
            }
            if (typeof body.globalDailyBudgetEur === "number") {
                data.globalDailyBudgetEur = Math.max(0, body.globalDailyBudgetEur);
            }
            if (typeof body.globalMonthlyBudgetEur === "number") {
                data.globalMonthlyBudgetEur = Math.max(0, body.globalMonthlyBudgetEur);
            }
            if (typeof body.dailyEmailCap === "number") {
                data.dailyEmailCap = Math.max(1, Math.min(500, Math.round(body.dailyEmailCap)));
            }

            const updated = await prisma.aiSalesGlobalControl.upsert({
                where: { id: "global" },
                update: data,
                create: { id: "global", ...data },
            });

            return NextResponse.json({ ok: true, globalControl: updated });
        }

        if (action === "update_brand") {
            const { brandId, fromName, fromEmail, replyToEmail, dailySendLimit, monthlyBudgetEur, activityDescription, isActive } = body;
            if (!brandId) {
                return NextResponse.json({ message: "brandId requis" }, { status: 400 });
            }

            const updated = await prisma.aiSalesBrand.update({
                where: { id: brandId },
                data: {
                    ...(typeof fromName === "string" ? { fromName } : {}),
                    ...(typeof fromEmail === "string" ? { fromEmail } : {}),
                    ...(typeof replyToEmail === "string" ? { replyToEmail } : {}),
                    ...(typeof dailySendLimit === "number" ? { dailySendLimit } : {}),
                    ...(typeof monthlyBudgetEur === "number" ? { monthlyBudgetEur } : {}),
                    ...(typeof activityDescription === "string" ? { activityDescription } : {}),
                    ...(typeof isActive === "boolean" ? { isActive } : {}),
                },
            });

            return NextResponse.json({ ok: true, brand: updated });
        }

        return NextResponse.json({ message: "Action non reconnue" }, { status: 400 });
    } catch (e: any) {
        console.error("[AI Sales Overview POST]", e);
        return NextResponse.json({ message: e?.message || "Erreur serveur" }, { status: 500 });
    }
}
