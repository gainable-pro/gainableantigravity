import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "@/lib/jwt-secret";
import LeadsClientView, { SerializedLeadItem } from "./LeadsClientView";

async function getExpertId() {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;
    if (!token) return null;
    try {
        const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };
        const expert = await prisma.expert.findUnique({
            where: { user_id: decoded.userId },
            select: { id: true },
        });
        return expert?.id;
    } catch {
        return null;
    }
}

function cleanDisplayType(rawType: string, projet: string, message: string): string {
    const upper = String(rawType || "").toUpperCase();
    if (upper && !upper.startsWith("AIRG") && upper !== "SIMPLE") {
        return upper;
    }
    const text = `${rawType} ${projet} ${message}`.toLowerCase();
    if (text.includes("gainable")) return "GAINABLE";
    if (text.includes("diagnostic") || text.includes("panne")) return "DIAGNOSTIC";
    if (text.includes("pac") || text.includes("pompe à chaleur")) return "PAC";
    if (text.includes("entretien") || text.includes("maintenance")) return "ENTRETIEN";
    if (text.includes("clim") || text.includes("split")) return "CLIMATISATION";
    return "CVC";
}

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
    const expertId = await getExpertId();

    if (!expertId) {
        return <div className="p-10 text-center">Veuillez vous connecter.</div>;
    }

    const assignments = await prisma.leadAssignment.findMany({
        where: { expertId },
        include: {
            lead: true,
        },
    });

    // Sort strictly by true original lead reception timestamp descending (newest first)
    const sorted = [...assignments].sort((a, b) => {
        const tA = new Date(a.lead.createdAt || a.sentAt).getTime();
        const tB = new Date(b.lead.createdAt || b.sentAt).getTime();
        return tB - tA;
    });

    const serializedItems: SerializedLeadItem[] = sorted.map(({ lead, sentAt }) => {
        const details = (lead.details as Record<string, any>) || {};
        const rawChannel = String(details.sourceChannel || "").toLowerCase();
        const channel: "Gainable.fr" | "Demande par Mail" = rawChannel.includes("mail")
            ? "Demande par Mail"
            : "Gainable.fr";

        const projet = String(details.active_search || details.projet || "");
        const message = String(details.message || details.description || "");
        const trueReceivedDate = lead.createdAt
            ? new Date(lead.createdAt)
            : new Date(sentAt);

        return {
            id: lead.id,
            type: cleanDisplayType(lead.type || "CVC", projet, message),
            nom: lead.nom || "",
            prenom: lead.prenom || null,
            email: lead.email || "",
            telephone: lead.telephone || "",
            code_postal: lead.code_postal || "",
            ville: lead.ville || "",
            adresse: lead.adresse || null,
            status: lead.status || "new",
            receivedAtIso: trueReceivedDate.toISOString(),
            channel,
            projet,
            surface: details.surface ? String(details.surface) : "",
            message,
            scheduledAt: details.scheduledAt ? String(details.scheduledAt) : "",
            timeSlot: details.timeSlot ? String(details.timeSlot) : "",
            files: Array.isArray(details.files) ? details.files : [],
        };
    });

    return <LeadsClientView items={serializedItems} />;
}
