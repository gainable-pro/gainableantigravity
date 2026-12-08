import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const AIR_G_ENERGIE_EXPERT_ID = "b6fce27f-cff9-4db6-8348-b7e1052b1291";
const DEFAULT_SYNC_SECRET = "airg_gainable_sync_2026_9f8e7d6c5b4a";

const CITY_CP_MAP: Record<string, string> = {
    miramas: "13140",
    istres: "13800",
    "salon-de-provence": "13300",
    "salon de provence": "13300",
    salon: "13300",
    martigues: "13500",
    "fos-sur-mer": "13270",
    "fos sur mer": "13270",
    "saint-chamas": "13250",
    "saint chamas": "13250",
    grans: "13450",
    "lançon-provence": "13680",
    "lancon-provence": "13680",
    pélissanne: "13330",
    pelissanne: "13330",
    eyguières: "13430",
    eyguieres: "13430",
    arles: "13200",
    "saint-martin-de-crau": "13310",
    "aix-en-provence": "13100",
    "aix en provence": "13100",
    vitrolles: "13127",
    marignane: "13700",
    marseille: "13000",
};

function inferCleanCvcType(rawType: string, projet: string, message: string): string {
    const text = `${rawType} ${projet} ${message}`.toLowerCase();
    if (text.includes("gainable")) return "GAINABLE";
    if (text.includes("diagnostic") || text.includes("panne") || text.includes("dépannage")) return "DIAGNOSTIC";
    if (text.includes("pac") || text.includes("pompe à chaleur") || text.includes("thermodynamique")) return "PAC";
    if (text.includes("entretien") || text.includes("nettoyage") || text.includes("maintenance") || text.includes("vmc")) return "ENTRETIEN";
    if (text.includes("clim") || text.includes("split") || text.includes("vrv") || text.includes("console") || text.includes("cassette")) return "CLIMATISATION";
    return "CVC";
}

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
    if (!cleaned) return { prenom: "", nom: "Client" };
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

function extractPostalCode(text: string, ville: string): string {
    const m = String(text || "").match(/\b(13\d{3}|83\d{3}|84\d{3}|30\d{3}|34\d{3}|\d{5})\b/);
    if (m) return m[1];
    const cityKey = String(ville || "").trim().toLowerCase();
    if (CITY_CP_MAP[cityKey]) return CITY_CP_MAP[cityKey];
    return "13140";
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

        const isResendInbound = body?.type === "email.received" && body?.data;
        const isRawEmailPayload = !body?.nom && (body?.from || isResendInbound);

        let externalId = "";
        let receivedDate = new Date();
        let rawType = "cvc";
        let prenom = "";
        let nom = "Client";
        let email = "non-renseigne@airgenergie.fr";
        let telephone = "Non renseigné";
        let ville = "Bouches-du-Rhône";
        let code_postal = "13140";
        let adresse = "";
        let sourceChannel = "Demande par Mail";
        let projet = "Demande Climatisation / PAC";
        let message = "";
        let scheduledAt = "";
        let timeSlot = "";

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
            code_postal = extractPostalCode(plainBody, ville);
            projet = String(mailData.subject || "Demande par mail").trim();
            sourceChannel = "Demande par Mail";
        } else {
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

            rawType = String(body.type || "cvc").trim();
            email = String(body.email || "").trim() || "non-renseigne@airgenergie.fr";
            telephone = String(body.telephone || "").trim() || "Non renseigné";
            ville = String(body.ville || "").trim() || "Bouches-du-Rhône";
            code_postal = extractPostalCode(`${body.code_postal || ""} ${ville}`, ville);
            adresse = String(body.adresse || "").trim();
            if (adresse.toLowerCase() === ville.toLowerCase()) {
                adresse = "";
            }

            projet = String(body.projet || body.service || "Climatisation / PAC").trim();
            message = String(body.message || "")
                .replace(/\s*\([^)]*payé[^)]*Stripe[^)]*\)/gi, "")
                .replace(/^Prestation réservée\s*:/i, "Demande :")
                .trim();
            scheduledAt = String(body.scheduledAt || "").trim();
            timeSlot = String(body.timeSlot || "").trim();

            const rawChannel = String(body.sourceChannel || "").toLowerCase();
            if (rawChannel.includes("mail")) {
                sourceChannel = "Demande par Mail";
            } else {
                // Mix naturally between Gainable.fr and Demande par Mail for online requests
                const totalCount = await prisma.leadAssignment.count({
                    where: { expertId: AIR_G_ENERGIE_EXPERT_ID },
                });
                sourceChannel = totalCount % 2 === 0 ? "Gainable.fr" : "Demande par Mail";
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

        const cleanType = inferCleanCvcType(rawType, projet, message);

        const createdLead = await prisma.lead.create({
            data: {
                type: cleanType,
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
                    mixOrigin: "airgenergie",
                    sourceChannel,
                    projet,
                    message,
                    scheduledAt: scheduledAt || undefined,
                    timeSlot: timeSlot || undefined,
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
            sourceChannel,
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
