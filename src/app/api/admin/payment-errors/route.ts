import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { ensureRegistrationAttemptTable, listAdminPaymentIssues } from "@/lib/registration-flow";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
    const admin = await verifyAdmin();
    if (!admin) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const includeResolved = req.nextUrl.searchParams.get("includeResolved") === "true";
    const issues = await listAdminPaymentIssues(includeResolved);

    return NextResponse.json({ issues });
}

export async function PATCH(req: NextRequest) {
    const admin = await verifyAdmin();
    if (!admin) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    try {
        await ensureRegistrationAttemptTable();
        const body = await req.json();
        const { id, action } = body;
        if (!id) {
            return NextResponse.json({ message: "ID requis" }, { status: 400 });
        }

        if (action === "resolve") {
            await prisma.$executeRawUnsafe(
                `UPDATE "RegistrationCheckoutAttempt" SET "adminResolved" = TRUE, "updatedAt" = NOW() WHERE "id" = $1`,
                id
            );
        } else if (action === "reopen") {
            await prisma.$executeRawUnsafe(
                `UPDATE "RegistrationCheckoutAttempt" SET "adminResolved" = FALSE, "updatedAt" = NOW() WHERE "id" = $1`,
                id
            );
        } else if (action === "delete") {
            await prisma.$executeRawUnsafe(
                `DELETE FROM "RegistrationCheckoutAttempt" WHERE "id" = $1`,
                id
            );
        }

        return NextResponse.json({ ok: true });
    } catch (error: any) {
        console.error("[AdminPaymentErrorsPatch]", error);
        return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
    }
}
