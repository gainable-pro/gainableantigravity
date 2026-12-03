import { NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { COUNTRY_PLAYBOOKS } from "@/lib/ai-sales/market-playbooks";
import { approveAndSendDraft } from "@/lib/ai-sales/orchestrator";
import { runAgentLlm } from "@/lib/ai-sales/llm-router";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const { searchParams } = new URL(req.url);
        const status = searchParams.get("status") || "PENDING";
        const brandSlug = searchParams.get("brandSlug") || "ALL";

        const where: Record<string, any> = {};
        if (status !== "ALL") where.humanStatus = status;
        if (brandSlug !== "ALL") where.brandSlug = brandSlug;

        const drafts = await prisma.aiSalesOutreachDraft.findMany({
            where,
            take: 80,
            orderBy: { createdAt: "desc" },
            include: {
                prospect: {
                    include: {
                        company: true,
                        campaign: {
                            include: {
                                brand: { select: { id: true, slug: true, name: true, fromEmail: true } },
                            },
                        },
                    },
                },
            },
        });

        return NextResponse.json({ drafts });
    } catch (e: any) {
        console.error("[AI Sales Drafts GET]", e);
        return NextResponse.json({ message: e?.message || "Erreur chargement brouillons" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const body = await req.json();
        const { action, draftId } = body;

        if (!draftId) {
            return NextResponse.json({ message: "draftId requis" }, { status: 400 });
        }

        if (action === "approve_and_send") {
            const result = await approveAndSendDraft({
                draftId,
                editedSubject: body.editedSubject,
                editedBody: body.editedBody,
            });
            return NextResponse.json({ ok: true, ...result });
        }

        if (action === "reject" || action === "pause") {
            const newStatus = action === "reject" ? "REJECTED" : "PAUSED";
            const updated = await prisma.aiSalesOutreachDraft.update({
                where: { id: draftId },
                data: {
                    humanStatus: newStatus,
                    humanNotes: body.humanNotes || null,
                    reviewedAt: new Date(),
                },
            });
            return NextResponse.json({ ok: true, draft: updated });
        }

        if (action === "regenerate") {
            const customInstruction = String(
                body.customInstruction ||
                    "Ajoute un Hook d'acquisition choc dès la 1ère phrase centré sur les chantiers perdus et 0% de commission."
            ).trim();

            const existing = await prisma.aiSalesOutreachDraft.findUnique({
                where: { id: draftId },
                include: {
                    prospect: {
                        include: {
                            company: true,
                            campaign: { include: { brand: true } },
                        },
                    },
                },
            });

            if (!existing) {
                return NextResponse.json({ message: "Brouillon introuvable" }, { status: 404 });
            }

            const playbook = COUNTRY_PLAYBOOKS[existing.countryCode] || COUNTRY_PLAYBOOKS.FR;

            const regenCall = await runAgentLlm<{
                subjectOriginal: string;
                bodyOriginal: string;
                subjectFrenchMirror: string;
                bodyFrenchMirror: string;
                supervisorScore: number;
                supervisorFeedbackFr: string;
            }>({
                agentCode: "agent_12_email_writer",
                campaignId: existing.prospect.campaignId,
                companyName: existing.prospect.company.name,
                brandSlug: existing.brandSlug,
                missionSummary: `Régénération Acquisition ("${customInstruction.slice(0, 60)}") pour ${existing.prospect.company.name}`,
                jsonMode: true,
                toolsUsed: ["acquisition_hook_engine", "human_feedback_loop", "mirror_translator"],
                sourcesConsulted: [],
                systemPrompt: `Tu es un Directeur Acquisition B2B d'élite. Réécris ce message commercial en langue "${existing.targetLanguage}" pour "${existing.prospect.campaign.brand.name}" (${playbook.countryLabelFr}) en appliquant STRICTEMENT la consigne : "${customInstruction}".
Règles obligatoires :
- Objet d'acquisition naturel (4-7 mots, ZÉRO mot faible comme "Boostez" ou "Visibilité").
- 1ère phrase = HOOK CHOC sur l'acquisition de nouveaux chantiers climatisation en direct sur ${existing.prospect.company.city || playbook.countryLabelFr} (ne commence JAMAIS par "Chez Gainable...").
- Mets en avant : demandes de chantiers en direct + 0 % de commission sur les devis/travaux + courte vidéo d'1 minute jointe ci-dessous + question fermée sur leur disponibilité pour prendre de nouveaux chantiers ce mois-ci.
- ZÉRO lien de désinscription dans le corps du texte, ZÉRO Markdown, ZÉRO tiret cadratin (—), 125 à 160 mots.
Réponds UNIQUEMENT en JSON valide :
{
  "subjectOriginal": "...",
  "bodyOriginal": "...",
  "subjectFrenchMirror": "...",
  "bodyFrenchMirror": "...",
  "supervisorScore": 96,
  "supervisorFeedbackFr": "..."
}`,
                userPrompt: JSON.stringify({
                    previousSubject: existing.subjectOriginal,
                    previousBody: existing.bodyOriginal,
                    company: {
                        name: existing.prospect.company.name,
                        city: existing.prospect.company.city,
                        managerName: existing.prospect.company.managerName,
                        hasFacebookOnly: existing.prospect.company.hasFacebookOnly,
                    },
                    evidences: existing.evidencesCited,
                }),
            });

            if (!regenCall.parsedJson?.bodyOriginal) {
                throw new Error("Échec de la régénération IA");
            }

            const updated = await prisma.aiSalesOutreachDraft.update({
                where: { id: draftId },
                data: {
                    subjectOriginal: regenCall.parsedJson.subjectOriginal,
                    bodyOriginal: regenCall.parsedJson.bodyOriginal,
                    subjectFrenchMirror:
                        regenCall.parsedJson.subjectFrenchMirror || regenCall.parsedJson.subjectOriginal,
                    bodyFrenchMirror:
                        regenCall.parsedJson.bodyFrenchMirror || regenCall.parsedJson.bodyOriginal,
                    supervisorScore: regenCall.parsedJson.supervisorScore || 95,
                    supervisorFeedbackFr: regenCall.parsedJson.supervisorFeedbackFr,
                    humanNotes: `Consigne appliquée : ${customInstruction}`,
                },
            });

            return NextResponse.json({ ok: true, draft: updated });
        }

        return NextResponse.json({ message: "Action brouillon inconnue" }, { status: 400 });
    } catch (e: any) {
        console.error("[AI Sales Drafts POST]", e);
        return NextResponse.json({ message: e?.message || "Erreur action brouillon" }, { status: 500 });
    }
}
