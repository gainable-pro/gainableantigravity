import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const AIR_G_ENERGIE_EXPERT_ID = "b6fce27f-cff9-4db6-8348-b7e1052b1291";
const DEFAULT_SYNC_SECRET = "airg_gainable_sync_2026_9f8e7d6c5b4a";

function extractSyncSecret(req: Request): string {
    const headerKey = req.headers.get("x-airgenergie-sync-key");
    if (headerKey) return headerKey.trim();

    const authHeader = req.headers.get("authorization");
    if (authHeader?.toLowerCase().startsWith("bearer ")) {
        return authHeader.slice(7).trim();
    }

    try {
        const url = new URL(req.url);
        return (url.searchParams.get("key") || "").trim();
    } catch {
        return "";
    }
}

function parseNameParts(fullName: string): { prenom: string; nom: string } {
    const cleaned = String(fullName || "").replace(/\s+/g, " ").trim();
    if (!cleaned) return { prenom: "", nom: "Client Air G Énergie" };
    const parts = cleaned.split(" ");
    if (parts.length === 1) return { prenom: "", nom: parts[0] };
    return {
        prenom: parts[0],
        nom: parts.slice(1).join(" "),
    };
}

function parseEmailAddressHeader(rawFrom: string): { name: string; email: string } {
    const str = String(rawFrom || "").trim();
    const angleMatch = str.match(/^(?:"?([^"<]*)"?\s*)?<([^>]+)>$/);
    if (angleMatch) {
        const email = angleMatch[2].trim();
        const name = (angleMatch[1] || "").trim() || email.split("@")[0];
        return { name, email };
    }
    if (str.includes("@")) {
        return { name: str.split("@")[0], email: str };
    }
    return { name: str || "Contact Mail", email: "non-renseigne@airgenergie.fr" };
}

function extractFrenchPhone(text: string): string {
    const m = String(text || "").match(/(?:\+33|0)\s*[1-9](?:[\s.-]*\d{2}){4}/);
    return m ? m[0].replace(/\s+/g, " ").trim() : "Non renseigné";
}

function extractPostalCode(text: string): string {
    const m = String(text || "").match(/\b(13\d{3}|83\d{3}|84\d{3}|30\d{3}|34\d{3}|\d{5})\b/);
    return m ? m[1] : "13140";
}

function stripHtml(html: string): string {
    return String(html || "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

export async function POST(request: Request) {
    try {
        const expectedSecret = process.env.AIRG_GAINABLE_SYNC_SECRET || DEFAULT_SYNC_SECRET;
        const providedSecret = extractSyncSecret(request);

        if (!providedSecret || providedSecret !== expectedSecret) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();

        // Case A: Inbound email webhook payload (Resend Inbound `email.received` or generic forwarder)
        const isResendInbound = body?.type === "email.received" && body?.data;
        const isRawEmailPayload = !body?.nom && (body?.from || isResendInbound);

        let externalId = "";
        let receivedDate = new Date();
        let type = "cvc";
        let prenom = "";
        let nom = "Client";
        let email = "non-renseigne@airgenergie.fr";
        let telephone = "Non renseigné";
        let ville = "Bouches-du-Rhône";
        let code_postal = "13140";
        let adresse = "";
        let sourceChannel = "Air G Énergie • Demande par Mail";
        let projet = "Demande Climatisation / PAC";
        let message = "";
        let scheduledAt = "";
        let timeSlot = "";
        let amountLabel = "";
        let files: Array<{ name: string; url: string }> = [];

        if (isRawEmailPayload) {
            const mailData = isResendInbound ? body.data : body;
            const rawFrom = Array.isArray(mailData.from) ? mailData.from[0] : mailData.from;
            const parsedSender = parseEmailAddressHeader(rawFrom);

            const lowerSender = parsedSender.email.toLowerCase();
            if (
                lowerSender.includes("no-reply@") ||
                lowerSender.includes("noreply@") ||
                lowerSender.includes("mailer-daemon") ||
                lowerSender === "leads@gainable.ch" ||
                lowerSender === "onboarding@resend.dev"
            ) {
                return NextResponse.json({
                    success: true,
                    skipped: true,
                    reason: "automated_system_sender",
                });
            }

            externalId = String(
                mailData.email_id || mailData.message_id || mailData.id || ""
            ).trim();

            const rawTs = mailData.created_at || mailData.date || body.created_at;
            if (rawTs) {
                const parsedTs = new Date(rawTs);
                if (!isNaN(parsedTs.getTime())) receivedDate = parsedTs;
            }

            const nameParts = parseNameParts(parsedSender.name);
            prenom = nameParts.prenom;
            nom = nameParts.nom;
            email = parsedSender.email;

            const plainBody =
                String(mailData.text || "").trim() ||
                stripHtml(String(mailData.html || ""));
            message = plainBody.slice(0, 4000) || "(Email sans texte)";
            telephone = extractFrenchPhone(plainBody);
            code_postal = extractPostalCode(plainBody);
            projet = String(mailData.subject || "Mail direct reçu").trim();
            sourceChannel = "Air G Énergie • Mail Direct";
        } else {
            // Case B: Structured sync payload from airgenergie.fr (Contact form, Free quote booking, Paid Stripe booking)
            externalId = String(body.externalId || "").trim();

            if (body.receivedAt) {
                const parsedTs = new Date(body.receivedAt);
                if (!isNaN(parsedTs.getTime())) receivedDate = parsedTs;
            }

            if (body.prenom || body.nom) {
                if (body.prenom) {
                    prenom = String(body.prenom).trim();
                    nom = String(body.nom || "Client").trim();
                } else {
                    const split = parseNameParts(String(body.nom));
                    prenom = split.prenom;
                    nom = split.nom;
                }
            }

            type = String(body.type || "cvc").trim();
            email = String(body.email || "").trim() || "non-renseigne@airgenergie.fr";
            telephone = String(body.telephone || "").trim() || "Non renseigné";
            ville = String(body.ville || "").trim() || "Bouches-du-Rhône";
            const cpMatch = String(body.code_postal || body.ville || "").match(/\b(\d{5})\b/);
            code_postal = cpMatch ? cpMatch[1] : "13140";
            adresse = String(body.adresse || "").trim();
            sourceChannel = String(body.sourceChannel || "Air G Énergie • Site Web").trim();
            projet = String(body.projet || body.service || "Climatisation / PAC").trim();
            message = String(body.message || "").trim();
            scheduledAt = String(body.scheduledAt || "").trim();
            timeSlot = String(body.timeSlot || "").trim();
            amountLabel = String(body.amountLabel || "").trim();

            if (Array.isArray(body.files)) {
                files = body.files.filter((f: any) => f && f.name && f.url);
            } else if (body.invoiceUrl) {
                files = [{ name: "Facture PDF Stripe", url: String(body.invoiceUrl) }];
            }
        }

        // Deduplicate by externalId if provided
        if (externalId) {
            const existing = await prisma.leadAssignment.findFirst({
                where: {
                    expertId: AIR_G_ENERGIE_EXPERT_ID,
                    lead: {
                        details: {
                            path: ["externalId"],
                            equals: externalId,
                        },
                    },
                },
                select: { leadId: true },
            });

            if (existing) {
                return NextResponse.json({
                    success: true,
                    deduplicated: true,
                    leadId: existing.leadId,
                });
            }
        }

        const createdLead = await prisma.lead.create({
            data: {
                type,
                nom,
                prenom: prenom || null,
                email,
                telephone,
                code_postal,
                ville,
                adresse: adresse || null,
                status: "new",
                createdAt: receivedDate,
                details: {
                    externalId: externalId || undefined,
                    source: "airgenergie",
                    sourceChannel,
                    projet,
                    message,
                    scheduledAt: scheduledAt || undefined,
                    timeSlot: timeSlot || undefined,
                    amountLabel: amountLabel || undefined,
                    files: files.length > 0 ? files : undefined,
                    receivedAtIso: receivedDate.toISOString(),
                },
                assignments: {
                    create: [
                        {
                            expertId: AIR_G_ENERGIE_EXPERT_ID,
                            sentAt: receivedDate,
                            status: "sent",
                        },
                    ],
                },
            },
        });

        return NextResponse.json({
            success: true,
            leadId: createdLead.id,
            receivedAt: receivedDate.toISOString(),
        });
    } catch (error: any) {
        console.error("Air G Énergie Sync Lead Error:", error);
        return NextResponse.json(
            { error: "Failed to sync Air G Énergie lead" },
            { status: 500 }
        );
    }
}
