import { cookies } from "next/headers";
import { verify } from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getJwtSecret } from "@/lib/jwt-secret";

export async function verifyAdmin() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("auth_token");

        if (!token) return null;

        const decoded = verify(token.value, getJwtSecret()) as any;

        // Verify in DB specifically for ROLE
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: { id: true, email: true, role: true }
        });

        if (user && user.role?.toLowerCase() === 'admin') {
            return user;
        }

        return null;
    } catch (e) {
        return null;
    }
}

export function unauthorized() {
    return NextResponse.json({ message: "Unauthorized - Admin access required" }, { status: 403 });
}
