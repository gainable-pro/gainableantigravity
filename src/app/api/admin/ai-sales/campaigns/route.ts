import { NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { COUNTRY_PLAYBOOKS, ensureAiSalesSeeded } from "@/lib/ai-sales/market-playbooks";
import { runCampaignBatch } from "@/lib/ai-sales/orchestrator";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        await ensureAiSalesSeeded();
        const body = await req.json();
        const { action } = body;

        if (action === "create") {
            const {
                brandId,
                name,
                countryCode = "FR",
                language,
                targetCities = [],
                sources = ["APIFY_GOOGLE_MAPS", "GOOGLE_MAPS", "FACEBOOK_PAGES", "LINKEDIN"],
                autonomyMode = "MODE_2",
                includeNoWebsite = true,
                minQualificationScore = 60,
                dailyLeadCap = 20,
                dailySendCap = 20,
                budgetLimitEur = 10,
            } = body;

            if (!brandId || !name) {
                return NextResponse.json({ message: "Marque et nom de campagne requis." }, { status: 400 });
            }

            const playbook = COUNTRY_PLAYBOOKS[countryCode] || COUNTRY_PLAYBOOKS.FR;

            const campaign = await prisma.aiSalesCampaign.create({
                data: {
                    brandId,
                    name: String(name).trim(),
                    status: "DRAFT",
                    autonomyMode: autonomyMode === "MODE_1" ? "MODE_1" : "MODE_2",
                    countryCode,
                    targetCities: (Array.isArray(targetCities)
                        ? targetCities.flatMap((c: string) => String(c || "").split(/[,;\n]+|\s{2,}/))
                        : String(targetCities || "").split(/[,;\n]+|\s{2,}/)
                    )
                        .map((c: string) => c.trim())
                        .filter(Boolean),
                    language: language || playbook.defaultLanguage,
                    sources:
                        Array.isArray(sources) && sources.length > 0
                            ? sources
                            : ["LIVE_WEB_SEARCH", "FACEBOOK_PAGES"],
                    includeNoWebsite: Boolean(includeNoWebsite),
                    minQualificationScore: Number(minQualificationScore) || 60,
                    dailyLeadCap: Number(dailyLeadCap) || 20,
                    dailySendCap: Number(dailySendCap) || 20,
                    timezone: playbook.timezone,
                    budgetLimitEur: Number(budgetLimitEur) || 10,
                },
            });

            return NextResponse.json({ ok: true, campaign });
        }

        if (action === "update_cities") {
            const { campaignId, targetCities } = body;
            if (!campaignId) {
                return NextResponse.json({ message: "campaignId requis" }, { status: 400 });
            }
            const parsedCities = (Array.isArray(targetCities)
                ? targetCities.flatMap((c: string) => String(c || "").split(/[,;\n]+|\s{2,}/))
                : String(targetCities || "").split(/[,;\n]+|\s{2,}/)
            )
                .map((c: string) => c.trim())
                .filter(Boolean);

            const campaign = await prisma.aiSalesCampaign.update({
                where: { id: campaignId },
                data: { targetCities: parsedCities },
            });
            return NextResponse.json({ ok: true, campaign });
        }

        if (action === "toggle_status") {
            const { campaignId, status } = body;
            if (!campaignId || !status) {
                return NextResponse.json({ message: "campaignId et status requis" }, { status: 400 });
            }
            const campaign = await prisma.aiSalesCampaign.update({
                where: { id: campaignId },
                data: { status },
            });
            return NextResponse.json({ ok: true, campaign });
        }

        if (action === "run_batch") {
            const { campaignId, batchSize = 4 } = body;
            if (!campaignId) {
                return NextResponse.json({ message: "campaignId requis" }, { status: 400 });
            }

            const summary = await runCampaignBatch({
                campaignId,
                batchSize: Math.min(Math.max(Number(batchSize) || 4, 1), 10),
                executedOn: "CLOUD",
            });

            return NextResponse.json({ ok: true, summary });
        }

        if (action === "delete") {
            const { campaignId } = body;
            if (!campaignId) {
                return NextResponse.json({ message: "campaignId requis" }, { status: 400 });
            }
            await prisma.aiSalesCampaign.delete({ where: { id: campaignId } });
            return NextResponse.json({ ok: true });
        }

        return NextResponse.json({ message: "Action campagne inconnue" }, { status: 400 });
    } catch (e: any) {
        console.error("[AI Sales Campaigns POST]", e);
        return NextResponse.json({ message: e?.message || "Erreur campagne" }, { status: 500 });
    }
}
