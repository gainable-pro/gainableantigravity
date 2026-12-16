import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCommercial, unauthorizedCommercial } from "@/lib/commercial-auth";
import {
    releaseExpiredProspects,
    computeProspectExpiry,
    FOUNDER_MAROANN_COMMERCIAL_ID,
    FOUNDER_MAROANN_DISPLAY_NAME,
} from "@/lib/commercial-expiration";
import {
    loadExistingClientsIndex,
    normClientPhone,
    normClientDomain,
} from "@/lib/existing-clients-matcher";

// GET: Liste des prospects du commercial connecté (ou tous si admin) avec calcul du chrono 40j
export async function GET(req: Request) {
    const user = await verifyCommercial();
    if (!user) return unauthorizedCommercial();

    try {
        // Libération automatique de toutes les fiches expirées (> 40 jours sans vente)
        await releaseExpiredProspects();

        const url = new URL(req.url);
        const search = url.searchParams.get("search") || "";

        let whereClause: any = {};
        if (user.role !== 'admin') {
            whereClause.commercialId = user.id;
        }

        if (search) {
            whereClause.OR = [
                { nomEntreprise: { contains: search, mode: "insensitive" } },
                { nomContact: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } }
            ];
        }

        const rawProspects = await prisma.commercialProspect.findMany({
            where: whereClause,
            include: {
                sales: {
                    select: {
                        id: true,
                        status: true,
                        montant: true,
                        dateVente: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        const clientsIndex = await loadExistingClientsIndex();

        // Enrichir chaque prospect avec son chrono 40 jours + statut Déjà client
        const prospects = rawProspects.map(p => {
            const expiry = computeProspectExpiry(p);
            const isAlreadyClient =
                p.status === "DEJA_CLIENT" ||
                clientsIndex.isAlreadyClient({
                    siret: p.siret,
                    email: p.email,
                    phone: p.telephone,
                    website: p.siteWeb,
                    name: p.nomEntreprise,
                });
            return {
                ...p,
                status: isAlreadyClient && p.status !== "VENTE_EFFECTUEE" ? "DEJA_CLIENT" : p.status,
                isAlreadyClient,
                assignedAt: p.assignedAt || p.createdAt,
                daysRemaining: expiry.daysRemaining,
                daysElapsed: expiry.daysElapsed,
                percentElapsed: expiry.percentElapsed,
                isExpired: expiry.isExpired,
                isSold: expiry.isSold,
                expiryDate: expiry.expiryDate.toISOString()
            };
        });

        return NextResponse.json({ prospects });
    } catch (error) {
        console.error("Error fetching prospects:", error);
        return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
    }
}

// POST: Ajouter ou mettre à jour un prospect avec vérification de contact téléphonique obligatoire et chrono 40j
export async function POST(req: Request) {
    const user = await verifyCommercial();
    if (!user) return unauthorizedCommercial();

    try {
        // Nettoyer les expirations préalables
        await releaseExpiredProspects();

        const body = await req.json();
        
        // Validation basique
        if (!body.nomEntreprise || !body.nomContact) {
            return NextResponse.json({ message: "Le nom de l'entreprise et le contact sont requis." }, { status: 400 });
        }

        // RÈGLE ANTI-RÉSERVATION : Obligation d'avoir réellement contacté l'entreprise par téléphone
        // Un commercial ne peut pas s'attribuer de nouvelles fiches en statut "NON_CONTACTE" ni en "REFUSE"
        if (user.role !== 'admin' && (!body.status || body.status === "NON_CONTACTE" || body.status === "REFUSE")) {
            return NextResponse.json({ 
                message: body.status === "REFUSE"
                    ? "Une entreprise non intéressée (Refus) n'a pas besoin d'être attribuée à votre portefeuille CRM pendant 40 jours."
                    : "Règle anti-réservation : Vous devez impérativement effectuer votre prospection téléphonique (message vocal laissé ou échange réel) avant de pouvoir vous attribuer la fiche dans votre CRM.",
                requiresPhoneContact: true
            }, { status: 400 });
        }

        const now = new Date();
        const cleanEmail = typeof body.email === "string" && body.email.includes("@")
            ? body.email.trim().toLowerCase()
            : null;
        const resolvedComment = body.commentaire || body.notes || null;

        // 0. Blocage permanent "Attribué à Maroann GHARIB / Déjà client" : aucun autre commercial ne peut s'attribuer ces entreprises
        const clientsIndex = await loadExistingClientsIndex();
        if (
            user.id !== FOUNDER_MAROANN_COMMERCIAL_ID &&
            user.role !== "admin" &&
            clientsIndex.isAlreadyClient({
                siret: body.siret,
                email: cleanEmail,
                phone: body.telephone,
                website: body.siteWeb,
                name: body.nomEntreprise,
            })
        ) {
            return NextResponse.json(
                {
                    message: `Verrouillage permanent : L'entreprise "${body.nomEntreprise}" est enregistrée et attribuée exclusivement au compte commercial de ${FOUNDER_MAROANN_DISPLAY_NAME}. Aucun autre commercial ne peut se l'attribuer.`,
                    isAlreadyClient: true,
                    isLocked: true,
                    assignedTo: FOUNDER_MAROANN_DISPLAY_NAME,
                },
                { status: 403 }
            );
        }

        // 1. Anti-Duplicate Exclusivity Check (SIRET / ApifyRef, Email, Téléphone, Site web ou Nom d'entreprise)
        const orFilters: any[] = [];
        if (body.siret && String(body.siret).trim().length >= 5) {
            orFilters.push({ siret: String(body.siret).trim() });
        }
        if (cleanEmail) {
            orFilters.push({ email: { equals: cleanEmail, mode: "insensitive" } });
        }
        if (body.nomEntreprise && String(body.nomEntreprise).trim().length >= 3) {
            orFilters.push({
                nomEntreprise: { equals: String(body.nomEntreprise).trim(), mode: "insensitive" },
            });
        }
        const phoneTail = normClientPhone(body.telephone);
        if (phoneTail.length >= 9) {
            orFilters.push({ telephone: { contains: phoneTail } });
        }
        const cleanDom = normClientDomain(body.siteWeb);
        if (cleanDom) {
            orFilters.push({ siteWeb: { contains: cleanDom, mode: "insensitive" } });
        }

        if (orFilters.length > 0) {
            const existingProspect = await prisma.commercialProspect.findFirst({
                where: { OR: orFilters },
                include: { 
                    commercial: { include: { commercialProfile: true } },
                    sales: true
                }
            });

            if (existingProspect) {
                const expiry = computeProspectExpiry(existingProspect);
                const fullOwnerName = existingProspect.commercial.commercialProfile
                    ? `${existingProspect.commercial.commercialProfile.prenom || ""} ${existingProspect.commercial.commercialProfile.nom || ""}`.trim() ||
                      existingProspect.commercial.email
                    : existingProspect.commercial.email;

                // Verrouillage permanent pour tout le portefeuille de Maroann GHARIB ou statut DEJA_CLIENT
                if (
                    (existingProspect.commercialId === FOUNDER_MAROANN_COMMERCIAL_ID ||
                        existingProspect.status === "DEJA_CLIENT") &&
                    existingProspect.commercialId !== user.id &&
                    user.role !== "admin"
                ) {
                    return NextResponse.json(
                        {
                            message: `Verrouillage permanent : L'entreprise "${body.nomEntreprise}" est attribuée exclusivement au compte commercial de ${FOUNDER_MAROANN_DISPLAY_NAME}. Aucun autre commercial ne peut se l'attribuer.`,
                            isLocked: true,
                            isAlreadyClient: true,
                            assignedTo: FOUNDER_MAROANN_DISPLAY_NAME,
                        },
                        { status: 403 }
                    );
                }

                // Si la fiche d'un autre commercial a dépassé les 40 jours sans vente conclue, l'exclusivité est annulée !
                if (expiry.isExpired && !expiry.isSold) {
                    await prisma.commercialProspect.delete({
                        where: { id: existingProspect.id }
                    });
                } else if (existingProspect.commercialId !== user.id && user.role !== "admin") {
                    return NextResponse.json({ 
                        message: `Exclusivité Commerciale : Cette entreprise (${body.nomEntreprise}) est actuellement attribuée à ${fullOwnerName}. Il lui reste ${expiry.daysRemaining} jour(s) pour conclure la vente (chrono 40j).`,
                        isLocked: true,
                        assignedTo: fullOwnerName,
                        daysRemaining: expiry.daysRemaining
                    }, { status: 409 });
                } else {
                    const updatedProspect = await prisma.commercialProspect.update({
                        where: { id: existingProspect.id },
                        data: {
                            email: cleanEmail || existingProspect.email,
                            telephone: body.telephone || existingProspect.telephone,
                            siteWeb: body.siteWeb || existingProspect.siteWeb,
                            status: body.status || existingProspect.status,
                            commentaire: resolvedComment || existingProspect.commentaire,
                            dateRdv: body.dateRdv ? new Date(body.dateRdv) : existingProspect.dateRdv,
                            heureRdv: body.heureRdv !== undefined ? body.heureRdv : existingProspect.heureRdv,
                            noteRdv: body.noteRdv !== undefined ? body.noteRdv : existingProspect.noteRdv
                        }
                    });
                    return NextResponse.json({ prospect: updatedProspect, updated: true }, { status: 200 });
                }
            }
        }

        // Nouvelle attribution avec date d'attribution et chrono 40 jours
        const newProspect = await prisma.commercialProspect.create({
            data: {
                commercialId: user.id,
                nomEntreprise: body.nomEntreprise,
                nomContact: body.nomContact,
                prenomContact: body.prenomContact || null,
                email: cleanEmail,
                telephone: body.telephone || null,
                siret: body.siret || null,
                adresse: body.adresse || null,
                siteWeb: body.siteWeb || null,
                status: body.status || "CONTACTE",
                commentaire: resolvedComment,
                dateRdv: body.dateRdv ? new Date(body.dateRdv) : null,
                heureRdv: body.heureRdv || null,
                noteRdv: body.noteRdv || null,
                assignedAt: now
            }
        });

        const expiry = computeProspectExpiry(newProspect);

        return NextResponse.json({ 
            prospect: {
                ...newProspect,
                daysRemaining: expiry.daysRemaining,
                daysElapsed: expiry.daysElapsed,
                percentElapsed: expiry.percentElapsed,
                expiryDate: expiry.expiryDate.toISOString()
            } 
        }, { status: 201 });
    } catch (error) {
        console.error("Error creating prospect:", error);
        return NextResponse.json({ message: "Erreur lors de la création du prospect" }, { status: 500 });
    }
}
