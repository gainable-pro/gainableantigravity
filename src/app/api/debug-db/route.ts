import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdmin, unauthorized } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const count = await prisma.article.count({ where: { status: 'PUBLISHED' } });
        const expertCount = await prisma.expert.count();
        return NextResponse.json({ 
            ok: true, 
            publishedArticles: count,
            experts: expertCount,
            dbUrl: process.env.DATABASE_URL ? 'SET (hidden)' : 'MISSING ❌'
        });
    } catch (err: any) {
        return NextResponse.json({ 
            ok: false, 
            error: err.message,
            dbUrl: process.env.DATABASE_URL ? 'SET (hidden)' : 'MISSING ❌'
        }, { status: 500 });
    }
}
