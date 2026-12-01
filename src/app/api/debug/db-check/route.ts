import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdmin, unauthorized } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const count = await prisma.expert.count();
        const experts = await prisma.expert.findMany({
            select: { nom_entreprise: true, status: true, expert_type: true }
        });
        return NextResponse.json({ count, experts });
    } catch (error) {
        return NextResponse.json({ error: String(error) }, { status: 500 });
    }
}
