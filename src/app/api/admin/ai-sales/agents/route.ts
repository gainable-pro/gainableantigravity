import { NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { ensureAiSalesSeeded } from "@/lib/ai-sales/market-playbooks";

export const dynamic = "force-dynamic";

export async function GET() {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        await ensureAiSalesSeeded();

        const agents = await prisma.aiSalesAgentConfig.findMany({
            include: {
                brand: { select: { id: true, slug: true, name: true } },
                runs: {
                    take: 8,
                    orderBy: { createdAt: "desc" },
                },
            },
            orderBy: [{ code: "asc" }],
        });

        return NextResponse.json({ agents });
    } catch (e: any) {
        console.error("[AI Sales Agents GET]", e);
        return NextResponse.json({ message: e?.message || "Erreur chargement agents" }, { status: 500 });
    }
}

export async function PATCH(req: Request) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const body = await req.json();
        const { agentId, status, llmProvider, llmModel, temperature, dailyBudgetEur, systemPrompt } = body;

        if (!agentId) {
            return NextResponse.json({ message: "agentId manquant" }, { status: 400 });
        }

        const updated = await prisma.aiSalesAgentConfig.update({
            where: { id: agentId },
            data: {
                ...(typeof status === "string" ? { status } : {}),
                ...(typeof llmProvider === "string" ? { llmProvider } : {}),
                ...(typeof llmModel === "string" ? { llmModel } : {}),
                ...(typeof temperature === "number"
                    ? { temperature: Math.min(1, Math.max(0, temperature)) }
                    : {}),
                ...(typeof dailyBudgetEur === "number"
                    ? { dailyBudgetEur: Math.max(0, dailyBudgetEur) }
                    : {}),
                ...(typeof systemPrompt === "string" ? { systemPrompt } : {}),
            },
        });

        return NextResponse.json({ ok: true, agent: updated });
    } catch (e: any) {
        console.error("[AI Sales Agents PATCH]", e);
        return NextResponse.json({ message: e?.message || "Erreur mise à jour agent" }, { status: 500 });
    }
}
