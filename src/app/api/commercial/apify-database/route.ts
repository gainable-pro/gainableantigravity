import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCommercial, unauthorizedCommercial } from "@/lib/commercial-auth";
import {
    releaseExpiredProspects,
    computeProspectExpiry,
    FOUNDER_MAROANN_COMMERCIAL_ID,
    FOUNDER_MAROANN_DISPLAY_NAME,
} from "@/lib/commercial-expiration";
import { loadExistingClientsIndex, normClientDomain } from "@/lib/existing-clients-matcher";

export const dynamic = "force-dynamic";

const DOM_CODES = ["MQ", "GP", "RE", "GF", "YT", "PF", "PM", "WF"];

export const COUNTRY_META: Record<string, { label: string; flag: string; order: number }> = {
    FR: { label: "France Métropolitaine", flag: "🇫🇷", order: 1 },
    FR_DOM: { label: "France Outre-Mer (DOM-TOM)", flag: "🌴", order: 2 },
    BE: { label: "Belgique", flag: "🇧🇪", order: 3 },
    CH: { label: "Suisse", flag: "🇨🇭", order: 4 },
    CA_QC: { label: "Canada Francophone (Québec / NB)", flag: "🇨🇦", order: 5 },
    MA: { label: "Maroc", flag: "🇲🇦", order: 6 },
    CA: { label: "Canada Anglophone", flag: "🇨🇦", order: 7 },
    US: { label: "États-Unis (USA)", flag: "🇺🇸", order: 8 },
    GB: { label: "Royaume-Uni (UK)", flag: "🇬🇧", order: 9 },
    DE: { label: "Allemagne", flag: "🇩🇪", order: 10 },
    IT: { label: "Italie", flag: "🇮🇹", order: 11 },
    ES: { label: "Espagne", flag: "🇪🇸", order: 12 },
    FI: { label: "Finlande", flag: "🇫🇮", order: 13 },
    AE: { label: "Émirats Arabes Unis (UAE)", flag: "🇦🇪", order: 14 },
    SA: { label: "Arabie Saoudite (KSA)", flag: "🇸🇦", order: 15 },
    QA: { label: "Qatar", flag: "🇶🇦", order: 16 },
};

function resolveCountryFilter(country: string | null) {
    if (!country || country === "ALL") return undefined;
    if (country === "FR_DOM") return { in: DOM_CODES };
    return country;
}

function buildSalesDiagnostic(c: {
    name: string;
    sector?: string | null;
    city: string | null;
    hasWebsite: boolean;
    websiteUrl: string | null;
    hasFacebookOnly: boolean;
    facebookPageUrl: string | null;
    linkedinUrl: string | null;
    googleRating: number | null;
    googleReviewsCount: number | null;
    email: string | null;
}) {
    const cityLabel = c.city || "sa zone";
    const reviews = c.googleReviewsCount ?? 0;
    const rating = c.googleRating ?? null;
    const realHasWeb = Boolean(c.websiteUrl && !c.hasFacebookOnly);

    if (c.sector === "Diagnostiqueur Immobilier (DPE / Audit)") {
        if (!realHasWeb) {
            return {
                level: "HOT" as const,
                score: 96,
                badge: `🏠 Diagnostiqueur Immo SANS Site Web${reviews > 0 ? ` (${reviews} avis)` : ""}`,
                shortSignals: [
                    "DPE / Audit Énergétique",
                    "Aucun site internet",
                    "Offre dédiée Diag Immo (750 € HT)",
                ],
                discourseTip: `« Bonjour, j'ai vu votre cabinet de diagnostic immobilier "${c.name}" sur ${cityLabel} sans site web rattaché. Sur Gainable.fr, notre pôle Diagnostic Immobilier & Audit Énergétique (750 € HT/an, zéro commission sur vos DPE) vous offre une vitrine SEO clé en main et vous envoie en direct les propriétaires qui rénovent ou vendent sur ${cityLabel}. »`,
            };
        }
        return {
            level: "QUALIFIED" as const,
            score: 90,
            badge: `🏠 Diagnostiqueur Immobilier (${rating ?? "-"}★ • ${reviews} avis)`,
            shortSignals: [
                "DPE / Audit Énergétique",
                realHasWeb ? "Site web actif" : "Sans site web",
                "Offre dédiée Diag Immo (750 € HT)",
            ],
            discourseTip: `« Bonjour, Gainable.fr référence les Diagnostiqueurs Immobiliers vérifiés sur ${cityLabel} (offre dédiée à 750 € HT/an, amortie en 2 DPE/audits énergétiques, zéro commission). Nos visiteurs en projet de rénovation énergétique / PAC / vente ont systématiquement besoin d'un DPE ou d'un audit réglementaire en direct. »`,
        };
    }

    if (c.sector === "Bureau d'Études & Ingénierie CVC") {
        return {
            level: "QUALIFIED" as const,
            score: 94,
            badge: `📐 Bureau d'Études & Ingénierie CVC${rating ? ` (${rating}★ • ${reviews} avis)` : ""}`,
            shortSignals: [
                "Ingénierie / Fluides / Thermique",
                realHasWeb ? "Site web actif" : "Sans site web",
                c.linkedinUrl ? "Présent sur LinkedIn" : "Cible Prescripteur B2B",
            ],
            discourseTip: `« Bonjour, j'ai identifié votre bureau d'études CVC "${c.name}" sur ${cityLabel}. Gainable référence dans une catégorie dédiée les Bureaux d'Études Fluides & Thermiques pour vous mettre en relation directe avec les maîtres d'ouvrage, architectes et projets tertiaires/gainables complexes sur votre région, sans aucune commission sur vos missions d'études. »`,
        };
    }

    if (!realHasWeb && (c.hasFacebookOnly || c.facebookPageUrl)) {
        return {
            level: "HOT" as const,
            score: 96,
            badge: "📱 Page Facebook Uniquement (Sans Site Web)",
            shortSignals: [
                "Aucun site internet",
                "Page Facebook active",
                reviews > 0 ? `${reviews} avis Google (${rating ?? "N/A"}★)` : "0 avis Google",
            ],
            discourseTip: `« J'ai vu que ${c.name} à ${cityLabel} travaille uniquement avec une page Facebook${reviews > 0 ? ` malgré vos ${reviews} avis Google (${rating}/5)` : ""}, sans vrai site référencé sur Google. Sur Gainable, on vous crée votre vitrine professionnelle indexée sur Google pour capter les clients qui cherchent un installateur sur ${cityLabel} en dehors de Facebook. »`,
        };
    }

    if (!realHasWeb && reviews >= 5) {
        return {
            level: "HOT" as const,
            score: 98,
            badge: `🔥 Pépite : ${reviews} avis (${rating ?? "4+"}★) mais AUCUN Site Web`,
            shortSignals: [
                "Aucun site internet",
                `Réputation prouvée (${reviews} avis)`,
                "Dépendance 100% bouche-à-oreille",
            ],
            discourseTip: `« Félicitations pour vos ${reviews} avis Google à ${rating}/5 sur ${cityLabel} ! Par contre votre fiche Google Maps n'a aucun site internet rattaché : vous laissez vos concurrents récupérer tous les clics web. Avec Gainable, votre page dédiée se branche directement sur votre fiche Google et convertit votre belle réputation en demandes de devis. »`,
        };
    }

    if (!realHasWeb) {
        return {
            level: "HOT" as const,
            score: 91,
            badge: "🔥 Sans Site Internet — Besoin Vitrine Clé en Main",
            shortSignals: [
                "Aucun site internet",
                reviews === 0 ? "0 avis Google" : `${reviews} avis Google`,
                "Invisible sur Google organique",
            ],
            discourseTip: `« En cherchant les spécialistes climatisation sur ${cityLabel}, j'ai vu votre fiche Google Maps mais aucun site web associé. Au lieu de payer une agence web 3 000 €, votre fiche Expert Gainable vous sert immédiatement de vitrine SEO positionnée sur ${cityLabel} et ses alentours, zéro commission sur vos chantiers. »`,
        };
    }

    if (reviews === 0) {
        return {
            level: "WARM" as const,
            score: 85,
            badge: "⚠️ Site Web présent mais 0 Avis Google",
            shortSignals: [
                "Site web actif",
                "0 avis sur Google Maps",
                "Manque de réassurance locale",
            ],
            discourseTip: `« Vous avez déjà un site internet (${c.websiteUrl?.replace(/^https?:\/\//, "").split("/")[0]}), mais votre fiche Google sur ${cityLabel} affiche 0 avis, ce qui freine la visibilité locale. Être référencé comme Expert Vérifié sur Gainable vous place immédiatement devant les particuliers et pros qui cherchent un spécialiste gainable de confiance sur ${cityLabel}. »`,
        };
    }

    if (reviews < 10) {
        return {
            level: "WARM" as const,
            score: 82,
            badge: `📈 Peu d'avis Google (${reviews} avis) — Potentiel SEO`,
            shortSignals: [
                "Site web existant",
                `Seulement ${reviews} avis (${rating ?? "-"}★)`,
                c.facebookPageUrl ? "Facebook actif" : "Sans page Facebook détectée",
            ],
            discourseTip: `« Votre société est bien installée sur ${cityLabel} avec votre site web, mais avec ${reviews} avis Google face aux gros acteurs locaux, il est difficile de capter toutes les recherches de clim gainable. Gainable propulse votre entreprise sur des milliers de pages locales ciblées autour de ${cityLabel}, avec contact direct client sans intermédiaire. »`,
        };
    }

    if (rating !== null && rating < 4.2) {
        return {
            level: "WARM" as const,
            score: 78,
            badge: `🛡️ Note Google perfectible (${rating}★ / ${reviews} avis)`,
            shortSignals: [
                `Note ${rating}/5 (${reviews} avis)`,
                "Site web actif",
                "Besoin d'un tiers de confiance",
            ],
            discourseTip: `« Sur ${cityLabel}, les particuliers comparent énormément les notes Google (actuellement ${rating}/5 sur ${reviews} avis). Avoir le label Expert Vérifié sur Gainable rassure immédiatement les clients sur votre savoir-faire technique en gainable/PAC et vous envoie des demandes qualifiées en direct. »`,
        };
    }

    if (reviews >= 30 && (rating ?? 0) >= 4.5) {
        return {
            level: "QUALIFIED" as const,
            score: 84,
            badge: `🏆 Leader Local (${rating}★ • ${reviews} avis)`,
            shortSignals: [
                `Excellente note ${rating}★`,
                `${reviews} avis clients`,
                "Cible Premium chantiers gainable",
            ],
            discourseTip: `« Avec ${rating}/5 sur ${reviews} avis à ${cityLabel}, vous faites clairement partie des installateurs de référence du secteur ! C'est exactement le profil d'entreprise que nous sélectionnons en priorité sur ${cityLabel} pour capter les projets de climatisation gainable et rénovation globale à fort panier moyen. »`,
        };
    }

    return {
        level: "QUALIFIED" as const,
        score: 75,
        badge: `✅ Installateur Actif (${rating ?? "-"}★ • ${reviews} avis)`,
        shortSignals: [
            "Site web actif",
            `${reviews} avis Google (${rating ?? "-"}★)`,
            c.facebookPageUrl ? "Présent sur Facebook" : "Pas de Facebook lié",
        ],
        discourseTip: `« Votre site web parle à ceux qui connaissent déjà le nom "${c.name}", mais Gainable capte en amont les propriétaires de ${cityLabel} qui cherchent un expert en climatisation gainable et vous les transmet à 100 % en direct, sans commission sur devis. »`,
    };
}

function normalizePhone(p?: string | null) {
    if (!p) return "";
    return p.replace(/[^0-9+]/g, "");
}

export async function GET(req: Request) {
    const user = await verifyCommercial();
    if (!user) return unauthorizedCommercial();

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") || "search";
    const country = searchParams.get("country") || "FR";
    const region = searchParams.get("region") || "ALL";
    const city = searchParams.get("city") || "";
    const q = (searchParams.get("q") || "").trim();
    const webFilter = searchParams.get("webFilter") || "ALL";
    const contactFilter = searchParams.get("contactFilter") || "ALL";
    const reviewsFilter = searchParams.get("reviewsFilter") || "ALL";
    const profileType = searchParams.get("profileType") || "ALL"; // ALL | INSTALLER | BET_CVC
    const sort = searchParams.get("sort") || "PRIORITY";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(12, parseInt(searchParams.get("limit") || "48", 10) || 48));

    // =========================================================================
    // MODE 1 : FACETS (Pays + Régions du pays + Villes de la région)
    // =========================================================================
    if (mode === "facets") {
        const rawCountries = await prisma.aiSalesCompany.groupBy({
            by: ["countryCode"],
            _count: { _all: true, email: true, phone: true, websiteUrl: true },
        });

        const countryBuckets: Record<
            string,
            { code: string; label: string; flag: string; order: number; total: number; withEmail: number; withPhone: number; noWebsite: number }
        > = {};

        for (const row of rawCountries) {
            const key = DOM_CODES.includes(row.countryCode) ? "FR_DOM" : row.countryCode;
            const meta = COUNTRY_META[key] || { label: key, flag: "🌍", order: 99 };
            if (!countryBuckets[key]) {
                countryBuckets[key] = {
                    code: key,
                    label: meta.label,
                    flag: meta.flag,
                    order: meta.order,
                    total: 0,
                    withEmail: 0,
                    withPhone: 0,
                    noWebsite: 0,
                };
            }
            countryBuckets[key].total += row._count._all;
            countryBuckets[key].withEmail += row._count.email;
            countryBuckets[key].withPhone += row._count.phone;
            countryBuckets[key].noWebsite += Math.max(0, row._count._all - row._count.websiteUrl);
        }

        const countriesList = Object.values(countryBuckets).sort((a, b) => a.order - b.order);

        const countryWhere = resolveCountryFilter(country);
        const regionsWhere: any = {};
        if (countryWhere) regionsWhere.countryCode = countryWhere;

        const rawRegions = await prisma.aiSalesCompany.groupBy({
            by: ["departmentOrRegion"],
            where: regionsWhere,
            _count: { _all: true },
        });

        const regionsList = rawRegions
            .filter((r) => r.departmentOrRegion && r.departmentOrRegion.trim().length > 0)
            .map((r) => ({ name: r.departmentOrRegion as string, count: r._count._all }))
            .sort((a, b) => b.count - a.count);

        const citiesWhere: any = { ...regionsWhere };
        if (region && region !== "ALL") {
            citiesWhere.departmentOrRegion = region;
        }

        const rawCities = await prisma.aiSalesCompany.groupBy({
            by: ["city"],
            where: citiesWhere,
            _count: { _all: true },
        });

        const citiesList = rawCities
            .filter((c) => c.city && c.city.trim().length > 0)
            .map((c) => ({ name: c.city as string, count: c._count._all }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
            .slice(0, 1200);

        return NextResponse.json({
            countries: countriesList,
            regions: regionsList,
            cities: citiesList,
        });
    }

    // =========================================================================
    // MODE 2 : RECHERCHE FILTRÉE + DIAGNOSTIC COMMERCIAL + EXCLUSIVITÉ 40J
    // =========================================================================
    const where: any = { AND: [] as any[] };
    const countryCond = resolveCountryFilter(country);
    if (countryCond) where.AND.push({ countryCode: countryCond });

    if (profileType === "BET_CVC") {
        where.AND.push({ sector: "Bureau d'Études & Ingénierie CVC" });
    } else if (profileType === "DIAG_IMMO") {
        where.AND.push({ sector: "Diagnostiqueur Immobilier (DPE / Audit)" });
    } else if (profileType === "INSTALLER") {
        where.AND.push({
            NOT: {
                sector: {
                    in: ["Bureau d'Études & Ingénierie CVC", "Diagnostiqueur Immobilier (DPE / Audit)"],
                },
            },
        });
    }

    if (region && region !== "ALL") {
        where.AND.push({ departmentOrRegion: { equals: region, mode: "insensitive" } });
    }

    if (city && city !== "ALL") {
        where.AND.push({ city: { contains: city, mode: "insensitive" } });
    }

    if (q) {
        const collapsedQ = q.replace(/[\s\-_.]+/g, "");
        const words = q.split(/\s+/).filter((w) => w.length >= 2);
        const orClauses: any[] = [
            { name: { contains: q, mode: "insensitive" } },
            { canonicalDomain: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
            { postalCode: { contains: q, mode: "insensitive" } },
            { address: { contains: q, mode: "insensitive" } },
            { phone: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { websiteUrl: { contains: q, mode: "insensitive" } },
            { sector: { contains: q, mode: "insensitive" } },
        ];
        if (collapsedQ && collapsedQ !== q) {
            orClauses.push(
                { canonicalDomain: { contains: collapsedQ, mode: "insensitive" } },
                { websiteUrl: { contains: collapsedQ, mode: "insensitive" } },
                { email: { contains: collapsedQ, mode: "insensitive" } }
            );
        }
        if (words.length >= 2) {
            orClauses.push({
                AND: words.map((w) => ({
                    OR: [
                        { name: { contains: w, mode: "insensitive" } },
                        { city: { contains: w, mode: "insensitive" } },
                        { postalCode: { contains: w, mode: "insensitive" } },
                        { address: { contains: w, mode: "insensitive" } },
                        { websiteUrl: { contains: w, mode: "insensitive" } },
                        { email: { contains: w, mode: "insensitive" } },
                    ],
                })),
            });
        }
        where.AND.push({ OR: orClauses });
    }

    // Website & Social Filters
    if (webFilter === "NO_WEBSITE") {
        where.AND.push({ OR: [{ hasWebsite: false }, { websiteUrl: null }] });
    } else if (webFilter === "FACEBOOK_ONLY") {
        where.AND.push({
            OR: [
                { hasFacebookOnly: true },
                { AND: [{ websiteUrl: null }, { facebookPageUrl: { not: null } }] },
            ],
        });
    } else if (webFilter === "HAS_WEBSITE") {
        where.AND.push({ hasWebsite: true, websiteUrl: { not: null } });
    } else if (webFilter === "HAS_FACEBOOK") {
        where.AND.push({ facebookPageUrl: { not: null } });
    } else if (webFilter === "HAS_LINKEDIN") {
        where.AND.push({ linkedinUrl: { not: null } });
    }

    // Contact Channel Filters
    if (contactFilter === "WITH_PHONE") {
        where.AND.push({ phone: { not: null } });
    } else if (contactFilter === "WITH_EMAIL") {
        where.AND.push({ email: { not: null } });
    } else if (contactFilter === "WITH_VERIFIED_EMAIL") {
        where.AND.push({ email: { not: null }, emailVerified: true });
    } else if (contactFilter === "PHONE_AND_EMAIL") {
        where.AND.push({ phone: { not: null }, email: { not: null } });
    }

    // Reviews & Rating Filters
    if (reviewsFilter === "ZERO_REVIEWS") {
        where.AND.push({ OR: [{ googleReviewsCount: null }, { googleReviewsCount: 0 }] });
    } else if (reviewsFilter === "FEW_REVIEWS") {
        where.AND.push({ googleReviewsCount: { gte: 1, lt: 10 } });
    } else if (reviewsFilter === "GOOD_REVIEWS") {
        where.AND.push({ googleReviewsCount: { gte: 10, lt: 50 } });
    } else if (reviewsFilter === "HIGH_VOLUME") {
        where.AND.push({ googleReviewsCount: { gte: 50 } });
    } else if (reviewsFilter === "LOW_RATING") {
        where.AND.push({ googleRating: { gt: 0, lt: 4.2 } });
    } else if (reviewsFilter === "TOP_RATED") {
        where.AND.push({ googleRating: { gte: 4.6 }, googleReviewsCount: { gte: 10 } });
    }

    if (where.AND.length === 0) delete where.AND;

    let orderBy: any = [{ googleReviewsCount: "desc" }];
    if (sort === "PRIORITY") {
        // Companies without website & with phone come first, then by reviews
        orderBy = [{ hasWebsite: "asc" }, { googleReviewsCount: "desc" }];
    } else if (sort === "REVIEWS_DESC") {
        orderBy = [{ googleReviewsCount: { sort: "desc", nulls: "last" } }];
    } else if (sort === "REVIEWS_ASC") {
        orderBy = [{ googleReviewsCount: { sort: "asc", nulls: "first" } }];
    } else if (sort === "RATING_DESC") {
        orderBy = [{ googleRating: { sort: "desc", nulls: "last" } }, { googleReviewsCount: { sort: "desc", nulls: "last" } }];
    } else if (sort === "RATING_ASC") {
        orderBy = [{ googleRating: { sort: "asc", nulls: "last" } }];
    } else if (sort === "NAME_ASC") {
        orderBy = [{ name: "asc" }];
    }

    const [totalMatches, noWebsiteCount, facebookOnlyCount, withEmailCount, withPhoneCount, betCount, diagCount, rows] = await Promise.all([
        prisma.aiSalesCompany.count({ where }),
        prisma.aiSalesCompany.count({ where: { AND: [where, { OR: [{ hasWebsite: false }, { websiteUrl: null }] }] } }),
        prisma.aiSalesCompany.count({
            where: {
                AND: [
                    where,
                    { OR: [{ hasFacebookOnly: true }, { AND: [{ websiteUrl: null }, { facebookPageUrl: { not: null } }] }] },
                ],
            },
        }),
        prisma.aiSalesCompany.count({ where: { AND: [where, { email: { not: null } }] } }),
        prisma.aiSalesCompany.count({ where: { AND: [where, { phone: { not: null } }] } }),
        prisma.aiSalesCompany.count({
            where: {
                ...(countryCond ? { countryCode: countryCond } : {}),
                sector: "Bureau d'Études & Ingénierie CVC",
            },
        }),
        prisma.aiSalesCompany.count({
            where: {
                ...(countryCond ? { countryCode: countryCond } : {}),
                sector: "Diagnostiqueur Immobilier (DPE / Audit)",
            },
        }),
        prisma.aiSalesCompany.findMany({
            where,
            orderBy,
            skip: (page - 1) * limit,
            take: limit,
        }),
    ]);

    // Auto-release expired claims (> 40 days without sale)
    await releaseExpiredProspects();

    // Load active CRM claims to show lock / ownership badges
    const claimedProspects = await prisma.commercialProspect.findMany({
        orderBy: { updatedAt: "asc" },
        select: {
            id: true,
            siret: true,
            nomEntreprise: true,
            email: true,
            telephone: true,
            siteWeb: true,
            commercialId: true,
            status: true,
            dateRdv: true,
            heureRdv: true,
            noteRdv: true,
            commentaire: true,
            assignedAt: true,
            createdAt: true,
            updatedAt: true,
            commercial: { include: { commercialProfile: true } },
            sales: {
                orderBy: { dateVente: "desc" },
                take: 1,
                select: { dateVente: true, montant: true, paiementType: true, status: true },
            },
        },
    });

    const claimedIdMap = new Map<string, any>();
    const claimedKeyMap = new Map<string, any>();
    const claimedEmailMap = new Map<string, any>();
    const claimedDomainMap = new Map<string, any>();
    const claimedNameMap = new Map<string, any>();
    const claimedPhoneMap = new Map<string, any>();

    for (const p of claimedProspects) {
        const expiry = computeProspectExpiry(p);
        if (expiry.isExpired && !expiry.isSold) continue;

        const ownerName = p.commercial.commercialProfile
            ? `${p.commercial.commercialProfile.prenom || ""} ${p.commercial.commercialProfile.nom || ""}`.trim() ||
              p.commercial.email
            : p.commercial.email;
        const info = {
            prospectId: p.id,
            commercialId: p.commercialId,
            ownerName,
            status: p.status,
            dateRdv: p.dateRdv,
            heureRdv: p.heureRdv,
            noteRdv: p.noteRdv,
            commentaire: p.commentaire,
            assignedAt: p.assignedAt || p.createdAt,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
            daysRemaining: expiry.daysRemaining,
            isExpired: expiry.isExpired,
            isSold: expiry.isSold,
            lastSale: p.sales && p.sales.length > 0 ? p.sales[0] : null,
        };
        claimedIdMap.set(p.id, info);
        if (p.siret) claimedKeyMap.set(p.siret.trim(), info);
        if (p.email) claimedEmailMap.set(p.email.trim().toLowerCase(), info);
        const dom = normClientDomain(p.siteWeb);
        if (dom) claimedDomainMap.set(dom, info);
        if (p.nomEntreprise) claimedNameMap.set(p.nomEntreprise.trim().toLowerCase(), info);
        const normTel = normalizePhone(p.telephone);
        if (normTel.length >= 8) claimedPhoneMap.set(normTel, info);
    }

    const clientsIndex = await loadExistingClientsIndex();

    const enrichedCompanies = rows.map((c) => {
        const isAlreadyClient = clientsIndex.isAlreadyClient({
            existingExpertId: c.existingExpertId,
            exclusionReason: c.exclusionReason,
            siret: c.sirenOrRegNum,
            email: c.email,
            phone: c.phone,
            website: c.websiteUrl || c.canonicalDomain,
            name: c.name,
        });
        const apifyRefId = c.googlePlaceId || `APIFY-${c.id}`;
        const normTel = normalizePhone(c.phone);
        const cleanEmail = (c.email || "").trim().toLowerCase();
        const cleanDom = normClientDomain(c.websiteUrl || c.canonicalDomain);
        const directLock =
            (c.humanProspectId ? claimedIdMap.get(c.humanProspectId) : null) ||
            claimedKeyMap.get(apifyRefId) ||
            (c.sirenOrRegNum ? claimedKeyMap.get(c.sirenOrRegNum) : null) ||
            (cleanEmail ? claimedEmailMap.get(cleanEmail) : null) ||
            (cleanDom ? claimedDomainMap.get(cleanDom) : null) ||
            (normTel.length >= 8 ? claimedPhoneMap.get(normTel) : null) ||
            claimedNameMap.get(c.name.trim().toLowerCase());

        const lock =
            directLock ||
            (isAlreadyClient
                ? {
                      prospectId: null,
                      commercialId: FOUNDER_MAROANN_COMMERCIAL_ID,
                      ownerName: FOUNDER_MAROANN_DISPLAY_NAME,
                      status: "DEJA_CLIENT",
                      daysRemaining: 40,
                      isExpired: false,
                      isSold: true,
                  }
                : null);

        const isLockedByOther = lock ? lock.commercialId !== user.id : false;
        const isAssignedToMe = lock ? lock.commercialId === user.id : false;

        const evList = Array.isArray(c.evidencesJson) ? (c.evidencesJson as any[]) : [];
        const rawMapsUrl = evList[0]?.sourceUrl;
        const googleMapsUrl =
            rawMapsUrl && String(rawMapsUrl).includes("google.com/maps")
                ? String(rawMapsUrl)
                : c.googlePlaceId
                  ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name} ${c.city || ""}`)}&query_place_id=${encodeURIComponent(c.googlePlaceId)}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name} ${c.city || ""}`)}`;

        const countryMeta = DOM_CODES.includes(c.countryCode)
            ? { label: `${c.departmentOrRegion || c.countryCode} (Outre-Mer)`, flag: "🌴" }
            : COUNTRY_META[c.countryCode] || { label: c.countryCode, flag: "🌍" };

        const salesDiagnostic = buildSalesDiagnostic(c);

        return {
            id: c.id,
            apifyRefId,
            name: c.name,
            managerName: c.managerName,
            sector: c.sector,
            countryCode: c.countryCode,
            countryLabel: countryMeta.label,
            countryFlag: countryMeta.flag,
            region: c.departmentOrRegion,
            city: c.city,
            postalCode: c.postalCode,
            address: c.address,
            phone: c.phone,
            email: c.email,
            emailVerified: c.emailVerified,
            websiteUrl: c.websiteUrl,
            hasWebsite: Boolean(c.websiteUrl && !c.hasFacebookOnly),
            hasFacebookOnly: c.hasFacebookOnly,
            facebookPageUrl: c.facebookPageUrl,
            linkedinUrl: c.linkedinUrl,
            googleRating: c.googleRating,
            googleReviewsCount: c.googleReviewsCount ?? 0,
            googlePlaceId: c.googlePlaceId,
            googleMapsUrl,
            installedBrands: c.installedBrands || [],
            certifications: c.certifications || [],
            salesDiagnostic,
            isAlreadyClient,
            clientMention: isAlreadyClient ? "Déjà client" : null,
            isLocked: isLockedByOther,
            isAssignedToMe,
            assignedTo: lock ? lock.ownerName : null,
            daysRemaining: lock ? lock.daysRemaining : null,
            myProspectInfo: isAssignedToMe && lock ? lock : null,
        };
    });

    return NextResponse.json({
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(totalMatches / limit)),
        totalMatches,
        kpis: {
            totalMatches,
            noWebsiteCount,
            facebookOnlyCount,
            withEmailCount,
            withPhoneCount,
            betCount,
            diagCount,
        },
        companies: enrichedCompanies,
    });
}
