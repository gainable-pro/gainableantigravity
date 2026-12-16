import { NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
    FOUNDER_MAROANN_COMMERCIAL_ID,
    FOUNDER_MAROANN_DISPLAY_NAME,
} from "@/lib/commercial-expiration";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const { searchParams } = new URL(req.url);
        const filter = searchParams.get("filter") || "ALL"; // ALL, FACEBOOK_ONLY, VIDEO_WATCHED, QUALIFIED
        const country = searchParams.get("country") || "ALL";

        const where: Record<string, any> = {};
        if (filter === "VIDEO_WATCHED") {
            where.stage = "VIDEO_WATCHED";
        } else if (filter === "FACEBOOK_ONLY") {
            where.company = { OR: [{ hasFacebookOnly: true }, { facebookPageUrl: { not: null } }] };
        } else if (filter === "LINKEDIN") {
            where.company = { linkedinUrl: { not: null } };
        } else if (filter === "HOT") {
            where.stage = { in: ["VIDEO_WATCHED", "REPLIED_POSITIVE", "MEETING_BOOKED"] };
        }

        if (country !== "ALL") {
            where.company = { ...(where.company || {}), countryCode: country };
        }

        const [prospects, suppressions] = await Promise.all([
            prisma.aiSalesProspect.findMany({
                where,
                take: 100,
                orderBy: [{ updatedAt: "desc" }],
                include: {
                    company: true,
                    campaign: {
                        select: {
                            id: true,
                            name: true,
                            countryCode: true,
                            brand: { select: { slug: true, name: true } },
                        },
                    },
                    messages: {
                        orderBy: { createdAt: "asc" },
                    },
                },
            }),
            prisma.aiSalesSuppressionEntry.findMany({
                take: 100,
                orderBy: { createdAt: "desc" },
            }),
        ]);

        return NextResponse.json({ prospects, suppressions });
    } catch (e: any) {
        console.error("[AI Sales CRM GET]", e);
        return NextResponse.json({ message: e?.message || "Erreur chargement CRM IA" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const admin = await verifyAdmin();
    if (!admin) return unauthorized();

    try {
        const body = await req.json();
        const { action } = body;

        if (action === "transfer_to_commercial") {
            const { prospectId, commercialId } = body;
            if (!prospectId || !commercialId) {
                return NextResponse.json(
                    { message: "prospectId et commercialId sont requis" },
                    { status: 400 }
                );
            }

            const prospect = await prisma.aiSalesProspect.findUnique({
                where: { id: prospectId },
                include: { company: true, campaign: { include: { brand: true } } },
            });
            if (!prospect) {
                return NextResponse.json({ message: "Prospect introuvable" }, { status: 404 });
            }

            const c = prospect.company;
            if (
                (c.existingExpertId || c.exclusionReason === "DEJA_CLIENT") &&
                commercialId !== FOUNDER_MAROANN_COMMERCIAL_ID
            ) {
                return NextResponse.json(
                    {
                        message: `Verrouillage permanent : L'entreprise "${c.name}" est déjà enregistrée et attribuée exclusivement au compte commercial de ${FOUNDER_MAROANN_DISPLAY_NAME}.`,
                    },
                    { status: 403 }
                );
            }
            if (c.humanProspectId) {
                const existingHuman = await prisma.commercialProspect.findUnique({
                    where: { id: c.humanProspectId },
                });
                if (
                    existingHuman &&
                    existingHuman.commercialId === FOUNDER_MAROANN_COMMERCIAL_ID &&
                    commercialId !== FOUNDER_MAROANN_COMMERCIAL_ID
                ) {
                    return NextResponse.json(
                        {
                            message: `Verrouillage permanent : L'entreprise "${c.name}" appartient au portefeuille de ${FOUNDER_MAROANN_DISPLAY_NAME}.`,
                        },
                        { status: 403 }
                    );
                }
            }
            const dossierSummary = [
                `🤖 [Transféré par l'Agence Commerciale IA - ${prospect.campaign.brand.name}]`,
                `Score ICP : ${prospect.icpScore}/100`,
                c.hasFacebookOnly ? `📱 Cible Prioritaire : Page Facebook Pro sans site web (${c.facebookPageUrl || ""})` : "",
                c.videoClickCount > 0 ? `🔥 PROSPECT CHAUD : A cliqué et visionné la vidéo de présentation (${c.videoClickCount}x) !` : "",
                c.installedBrands.length ? `Marques posées : ${c.installedBrands.join(", ")}` : "",
                c.certifications.length ? `Certifications : ${c.certifications.join(", ")}` : "",
                c.painPointsFr.length ? `Besoins détectés : ${c.painPointsFr.join(" | ")}` : "",
                prospect.scoringRationaleFr ? `Synthèse IA : ${prospect.scoringRationaleFr}` : "",
            ]
                .filter(Boolean)
                .join("\n");

            const createdRepProspect = await prisma.commercialProspect.create({
                data: {
                    commercialId,
                    nomEntreprise: c.name,
                    nomContact: c.managerName || "Dirigeant",
                    email: c.email || null,
                    telephone: c.phone || null,
                    siret: c.sirenOrRegNum || null,
                    adresse: [c.address, c.postalCode, c.city].filter(Boolean).join(" ") || null,
                    siteWeb: c.websiteUrl || c.facebookPageUrl || null,
                    status: c.videoClickCount > 0 ? "INTERESSE" : "NON_CONTACTE",
                    commentaire: dossierSummary,
                },
            });

            await Promise.all([
                prisma.aiSalesProspect.update({
                    where: { id: prospect.id },
                    data: {
                        stage: "TRANSFERRED_TO_REP",
                        assignedHumanRepId: commercialId,
                        humanTakeover: true,
                    },
                }),
                prisma.aiSalesCompany.update({
                    where: { id: c.id },
                    data: { humanProspectId: createdRepProspect.id },
                }),
            ]);

            return NextResponse.json({ ok: true, commercialProspect: createdRepProspect });
        }

        if (action === "toggle_takeover") {
            const { prospectId, humanTakeover } = body;
            const updated = await prisma.aiSalesProspect.update({
                where: { id: prospectId },
                data: { humanTakeover: Boolean(humanTakeover) },
            });
            return NextResponse.json({ ok: true, prospect: updated });
        }

        if (action === "update_stage") {
            const { prospectId, stage } = body;
            const updated = await prisma.aiSalesProspect.update({
                where: { id: prospectId },
                data: { stage },
            });
            return NextResponse.json({ ok: true, prospect: updated });
        }

        if (action === "add_suppression") {
            const email = body.email ? String(body.email).trim().toLowerCase() : null;
            const domain = body.domain
                ? String(body.domain)
                      .trim()
                      .toLowerCase()
                      .replace(/^https?:\/\//, "")
                      .replace(/^www\./, "")
                      .split("/")[0]
                : null;
            const siren = body.siren ? String(body.siren).replace(/\D/g, "") : null;
            const reason = String(body.reason || "Ajout manuel liste noire Admin").trim();

            if (!email && !domain && !siren) {
                return NextResponse.json(
                    { message: "Renseignez un email, un domaine ou un SIREN à exclure." },
                    { status: 400 }
                );
            }

            const entry = await prisma.aiSalesSuppressionEntry.create({
                data: {
                    email: email || undefined,
                    domain: domain || undefined,
                    siren: siren || undefined,
                    reason,
                },
            });

            if (email || domain) {
                await prisma.aiSalesCompany.updateMany({
                    where: {
                        OR: [
                            ...(email ? [{ email }] : []),
                            ...(domain ? [{ canonicalDomain: domain }] : []),
                        ],
                    },
                    data: {
                        doNotContact: true,
                        exclusionReason: reason,
                    },
                });
            }

            return NextResponse.json({ ok: true, entry });
        }

        return NextResponse.json({ message: "Action CRM inconnue" }, { status: 400 });
    } catch (e: any) {
        console.error("[AI Sales CRM POST]", e);
        return NextResponse.json({ message: e?.message || "Erreur action CRM" }, { status: 500 });
    }
}
