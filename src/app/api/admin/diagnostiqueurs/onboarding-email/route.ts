import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import {
    buildDiagOnboardingEmail,
    cleanCompanyDisplayName,
    DiagOnboardingRecipient,
} from "@/lib/diag-onboarding-email";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeContactFirstName(prenom?: string | null, nom?: string | null): string {
    const p = (prenom || "").trim();
    const n = (nom || "").trim();

    // Fix known inverted or typoed names cleanly
    if (/^sebastienl$/i.test(p)) return "Sébastien";
    if (/^brisset$/i.test(p) && /gr[eé]gory/i.test(n)) return "Grégory";
    if (/^gharbi$/i.test(p) && /^mehdi$/i.test(n)) return "Mehdi";

    // If prenom is ALL CAPS (likely last name entered first) and nom is Mixed Case, pick the Mixed Case word
    if (p && p === p.toUpperCase() && p.length > 2 && n && n !== n.toUpperCase()) {
        const parts = n.split(/\s+/);
        const mixed = parts.find((w) => w[0] === w[0]?.toUpperCase() && w.slice(1) !== w.slice(1).toUpperCase());
        if (mixed) return mixed;
    }

    if (p) {
        return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
    }
    return "";
}

async function getEligibleDiagnostiqueurs(): Promise<DiagOnboardingRecipient[]> {
    const users = await prisma.user.findMany({
        where: {
            expert: {
                expert_type: "diagnostics_dpe",
            },
            NOT: [
                { email: { contains: "brice", mode: "insensitive" } },
                { role: { equals: "commercial", mode: "insensitive" } },
            ],
        },
        include: {
            expert: {
                select: {
                    nom_entreprise: true,
                    representant_prenom: true,
                    representant_nom: true,
                    ville: true,
                    slug: true,
                    logo_url: true,
                    site_web: true,
                    _count: { select: { photos: true, articles: true } },
                },
            },
        },
        orderBy: { created_at: "desc" },
    });

    return users
        .filter((u) => {
            if (!u.expert) return false;
            const fullCheck = `${u.email} ${u.expert.representant_prenom || ""} ${u.expert.representant_nom || ""} ${u.expert.nom_entreprise || ""}`.toLowerCase();
            // Hard exclusion for Brice as requested
            if (fullCheck.includes("brice")) return false;
            return true;
        })
        .map((u) => ({
            email: u.email.trim().toLowerCase(),
            companyName: cleanCompanyDisplayName(u.expert!.nom_entreprise),
            contactName: normalizeContactFirstName(
                u.expert!.representant_prenom,
                u.expert!.representant_nom
            ),
            city: u.expert!.ville || "",
            slug: u.expert!.slug,
            hasLogo: Boolean(u.expert!.logo_url),
            hasWebsite: Boolean(u.expert!.site_web),
            photosCount: u.expert!._count.photos,
            articlesCount: u.expert!._count.articles,
        }));
}

export async function GET() {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    const recipients = await getEligibleDiagnostiqueurs();
    const sample = recipients[0]
        ? buildDiagOnboardingEmail(recipients[0])
        : null;

    return NextResponse.json({
        count: recipients.length,
        recipients,
        sampleSubject: sample?.subject || null,
        sampleHtml: sample?.html || null,
    });
}

export async function POST(req: NextRequest) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        return NextResponse.json(
            { ok: false, message: "RESEND_API_KEY manquante sur le serveur." },
            { status: 500 }
        );
    }

    const body = await req.json().catch(() => ({}));
    const mode: "preview" | "send_all" = body?.mode === "send_all" ? "send_all" : "preview";
    const previewTo: string = (body?.previewTo || admin.email || "gmaroann@gmail.com").trim();

    const recipients = await getEligibleDiagnostiqueurs();
    if (recipients.length === 0) {
        return NextResponse.json(
            { ok: false, message: "Aucun diagnostiqueur éligible trouvé." },
            { status: 404 }
        );
    }

    const resend = new Resend(apiKey);

    if (mode === "preview") {
        const built = buildDiagOnboardingEmail(recipients[0]);
        const res = await resend.emails.send({
            from: "Gainable.fr <contact@gainable.fr>",
            replyTo: "contact@gainable.fr",
            to: [previewTo],
            subject: `[COPIE APERÇU] ${built.subject}`,
            html: built.html,
            text: built.text,
        });

        if (res.error) {
            return NextResponse.json(
                {
                    ok: false,
                    message: `Erreur Resend sur contact@gainable.fr : ${res.error.message}`,
                    resendError: res.error,
                },
                { status: 400 }
            );
        }

        return NextResponse.json({
            ok: true,
            mode: "preview",
            sentTo: previewTo,
            resendId: res.data?.id || null,
            eligibleCount: recipients.length,
        });
    }

    // mode === "send_all": Individual personalized transactional send, spaced by 2.5s to maximize deliverability
    const results: Array<{ email: string; companyName: string; ok: boolean; id?: string; error?: string }> = [];

    for (let i = 0; i < recipients.length; i++) {
        const r = recipients[i];
        const built = buildDiagOnboardingEmail(r);

        try {
            const res = await resend.emails.send({
                from: "Gainable.fr <contact@gainable.fr>",
                replyTo: "contact@gainable.fr",
                to: [r.email],
                subject: built.subject,
                html: built.html,
                text: built.text,
            });

            if (res.error) {
                results.push({
                    email: r.email,
                    companyName: r.companyName,
                    ok: false,
                    error: res.error.message,
                });
            } else {
                results.push({
                    email: r.email,
                    companyName: r.companyName,
                    ok: true,
                    id: res.data?.id,
                });
            }
        } catch (err: any) {
            results.push({
                email: r.email,
                companyName: r.companyName,
                ok: false,
                error: err?.message || String(err),
            });
        }

        if (i < recipients.length - 1) {
            await sleep(2500);
        }
    }

    return NextResponse.json({
        ok: results.every((r) => r.ok),
        mode: "send_all",
        sentCount: results.filter((r) => r.ok).length,
        failedCount: results.filter((r) => !r.ok).length,
        results,
    });
}
