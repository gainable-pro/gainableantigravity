import { NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { runCampaignBatch } from "@/lib/ai-sales/orchestrator";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    let campaignId = "";
    let batchSize = 5;
    try {
        const body = await req.json();
        campaignId = String(body.campaignId || "");
        batchSize = Math.min(Math.max(Number(body.batchSize) || 5, 1), 10);
    } catch {
        return NextResponse.json({ message: "Corps JSON invalide" }, { status: 400 });
    }

    if (!campaignId) {
        return NextResponse.json({ message: "campaignId requis" }, { status: 400 });
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        async start(controller) {
            const sendLine = (obj: any) => {
                try {
                    controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
                } catch {}
            };

            try {
                const summary = await runCampaignBatch({
                    campaignId,
                    batchSize,
                    executedOn: "CLOUD",
                    onProgress: (ev) => {
                        sendLine(ev);
                    },
                });
                sendLine({
                    ts: new Date().toLocaleTimeString("fr-FR"),
                    agentCode: "system",
                    agentLabel: "Système",
                    step: "FINAL_SUMMARY",
                    message: "Synchronisation terminée.",
                    summary,
                });
            } catch (err: any) {
                sendLine({
                    ts: new Date().toLocaleTimeString("fr-FR"),
                    agentCode: "system",
                    agentLabel: "⚠️ Alerte Exécution",
                    step: "ERROR",
                    message: err?.message || "Erreur pendant l'exécution de la vague.",
                });
            } finally {
                try {
                    controller.close();
                } catch {}
            }
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
        },
    });
}
