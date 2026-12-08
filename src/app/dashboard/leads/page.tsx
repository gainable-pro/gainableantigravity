import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "@/lib/jwt-secret";
import LeadsClientView, { SerializedLeadItem } from "./LeadsClientView";

const AIR_G_ENERGIE_EXPERT_ID = "b6fce27f-cff9-4db6-8348-b7e1052b1291";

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
        const sourceChannel = String(
            details.sourceChannel ||
                (details.source === "airgenergie"
                    ? "Air G Énergie"
                    : "Gainable.fr")
        );
        const isAirGEnergieSource =
            details.source === "airgenergie" ||
            sourceChannel.toLowerCase().includes("air g");
        const isBooking =
            sourceChannel.toLowerCase().includes("réservation") ||
            sourceChannel.toLowerCase().includes("reservation") ||
            Boolean(details.scheduledAt);

        const trueReceivedDate = lead.createdAt
            ? new Date(lead.createdAt)
            : new Date(sentAt);

        return {
            id: lead.id,
            type: lead.type || "cvc",
            nom: lead.nom || "",
            prenom: lead.prenom || null,
            email: lead.email || "",
            telephone: lead.telephone || "",
            code_postal: lead.code_postal || "",
            ville: lead.ville || "",
            adresse: lead.adresse || null,
            status: lead.status || "new",
            receivedAtIso: trueReceivedDate.toISOString(),
            sourceChannel,
            isAirGEnergieSource,
            isBooking,
            projet: String(details.active_search || details.projet || ""),
            surface: details.surface ? String(details.surface) : "",
            message: String(details.message || details.description || ""),
            scheduledAt: details.scheduledAt ? String(details.scheduledAt) : "",
            timeSlot: details.timeSlot ? String(details.timeSlot) : "",
            amountLabel: details.amountLabel ? String(details.amountLabel) : "",
            files: Array.isArray(details.files) ? details.files : [],
        };
    });

    return (
        <LeadsClientView
            items={serializedItems}
            isAirGEnergieAccount={expertId === AIR_G_ENERGIE_EXPERT_ID}
        />
    );
}
