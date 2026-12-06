import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const email = (body.email || "").trim().toLowerCase();
        const campaign = (body.campaign || "bet_lancement_100").slice(0, 80);

        if (!email || !email.includes("@")) {
            return NextResponse.json({ message: "Veuillez saisir une adresse email valide." }, { status: 400 });
        }

        await prisma.aiSalesSuppressionEntry.upsert({
            where: { email },
            update: { reason: `UNSUBSCRIBE_${campaign}` },
            create: { email, reason: `UNSUBSCRIBE_${campaign}` },
        });

        await prisma.aiSalesCompany.updateMany({
            where: { email },
            data: { doNotContact: true, exclusionReason: "UNSUBSCRIBED_BY_USER" },
        });

        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ message: "Erreur serveur lors de la désinscription." }, { status: 500 });
    }
}
