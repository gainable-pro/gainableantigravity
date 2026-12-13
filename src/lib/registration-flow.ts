import { hash } from "bcryptjs";
import { sign } from "jsonwebtoken";
import { serialize } from "cookie";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { getJwtSecret } from "@/lib/jwt-secret";
import { generateExpertMetaTitle, generateExpertMetaDescription } from "@/lib/seo-templates";
import { submitUrlsToIndexNow } from "@/lib/indexnow";
import { sendEmail } from "@/lib/email";
import {
    resolveCommercialPromoCode,
    ensureStripeCommercialCoupon,
} from "@/lib/commercial-codes";

export interface StoredRegistrationPayload {
    email: string;
    passwordHash: string;
    expertType: "societe" | "bureau_etude" | "diagnostiqueur";
    representativeName: string;
    nomEntreprise: string;
    description: string;
    website?: string;
    linkedin?: string;
    telephone?: string;
    adresse: string;
    ville: string;
    codePostal: string;
    pays: string;
    siret: string;
    tvaNumber?: string;
    codeApe?: string;
    technologies: string[];
    interventionsClim: string[];
    interventionsEtude: string[];
    interventionsDiag: string[];
    batiments: string[];
    marques: string[];
    certifications: string[];
    attestationCapacite?: string;
    promoCode?: string;
    billingInterval: "yearly" | "monthly";
    isMorocco: boolean;
}

export interface RegistrationAttemptRow {
    id: string;
    email: string;
    nomEntreprise: string;
    representativeName: string;
    telephone: string | null;
    siret: string | null;
    ville: string | null;
    pays: string | null;
    expertType: string;
    planId: string;
    billingInterval: string;
    promoCode: string | null;
    payloadJson: StoredRegistrationPayload | string;
    stripeSessionId: string | null;
    stripeCustomerId: string | null;
    status: string; // PENDING_PAYMENT | COMPLETED | PAYMENT_FAILED | CANCELED | EXPIRED
    errorMessage: string | null;
    adminResolved: boolean;
    createdUserId: string | null;
    createdExpertId: string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
}

let attemptTableInitialized = false;

export async function ensureRegistrationAttemptTable(): Promise<void> {
    if (attemptTableInitialized) return;
    try {
        await prisma.$executeRawUnsafe(`
            CREATE TABLE IF NOT EXISTS "RegistrationCheckoutAttempt" (
                "id" TEXT PRIMARY KEY,
                "email" TEXT NOT NULL,
                "nomEntreprise" TEXT NOT NULL,
                "representativeName" TEXT NOT NULL,
                "telephone" TEXT,
                "siret" TEXT,
                "ville" TEXT,
                "pays" TEXT,
                "expertType" TEXT NOT NULL,
                "planId" TEXT NOT NULL,
                "billingInterval" TEXT NOT NULL DEFAULT 'yearly',
                "promoCode" TEXT,
                "payloadJson" JSONB NOT NULL,
                "stripeSessionId" TEXT UNIQUE,
                "stripeCustomerId" TEXT,
                "status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
                "errorMessage" TEXT,
                "adminResolved" BOOLEAN NOT NULL DEFAULT FALSE,
                "createdUserId" TEXT,
                "createdExpertId" TEXT,
                "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);
        // Enable RLS so table is never exposed via Supabase Data API (anon/authenticated), while Prisma server queries work
        await prisma.$executeRawUnsafe(`
            ALTER TABLE "RegistrationCheckoutAttempt" ENABLE ROW LEVEL SECURITY;
        `);
        await prisma.$executeRawUnsafe(`
            CREATE INDEX IF NOT EXISTS "RegistrationCheckoutAttempt_status_createdAt_idx"
            ON "RegistrationCheckoutAttempt" ("status", "createdAt" DESC);
        `);
        await prisma.$executeRawUnsafe(`
            CREATE INDEX IF NOT EXISTS "RegistrationCheckoutAttempt_email_idx"
            ON "RegistrationCheckoutAttempt" ("email", "createdAt" DESC);
        `);
        attemptTableInitialized = true;
    } catch (err) {
        console.error("[REGISTRATION_ATTEMPT_TABLE_INIT]", err);
    }
}

export function buildAuthCookieHeader(user: { id: string; email: string; role: string }, rememberMe = true): string {
    const tokenDurationStr = rememberMe ? "30d" : "7d";
    const tokenDurationSec = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;

    const token = sign(
        { userId: user.id, email: user.email, role: user.role },
        getJwtSecret(),
        { expiresIn: tokenDurationStr }
    );

    // Use sameSite: "lax" so session cookies persist across Stripe Checkout redirects and email links
    return serialize("auth_token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: tokenDurationSec,
        path: "/",
    });
}

export function resolveStripePriceId(params: {
    planId: string;
    interval: string;
    isMorocco: boolean;
}): string | null {
    const { planId, interval, isMorocco } = params;
    if (isMorocco && (planId === "cvc" || planId === "cvc_ma")) {
        return interval === "monthly"
            ? process.env.STRIPE_PRICE_CVC_MA_MONTHLY || "price_1Uh8crGfw444kXxvg4ktAjar"
            : process.env.STRIPE_PRICE_CVC_MA_YEARLY || "price_1Uh8UlGfw444kXxvKFy2BP7F";
    }
    if (planId === "cvc") {
        return interval === "monthly"
            ? process.env.STRIPE_PRICE_CVC_MONTHLY_120 || "price_1UXruXGfw444kXxvFJGU7dbA"
            : process.env.STRIPE_PRICE_CVC_1200 || "price_1UXru5Gfw444kXxv9AB77PIA";
    }
    if (planId === "diag") {
        return interval === "monthly"
            ? process.env.STRIPE_PRICE_DIAG_MONTHLY || "price_1ThvmEGfw444kXxvPDCsSip1"
            : process.env.STRIPE_PRICE_DIAG || "price_1ThvldGfw444kXxv8MArvpef";
    }
    return null;
}

export async function validateAndBuildRegistrationPayload(
    body: any,
    reqHeaders: { origin: string; host: string }
): Promise<
    | { ok: true; payload: StoredRegistrationPayload; isFreeDirect: boolean; isDiag100Promo: boolean }
    | { ok: false; status: number; message: string }
> {
    const {
        email,
        password,
        expertType,
        representativeName,
        nomEntreprise,
        description,
        website,
        linkedin,
        telephone,
        adresse,
        ville,
        codePostal,
        pays,
        siret,
        tvaNumber,
        codeApe,
        technologies,
        interventionsClim,
        interventionsEtude,
        interventionsDiag,
        batiments,
        marques,
        certifications,
        attestationCapacite,
        promoCode,
        billingInterval,
    } = body;

    if (!email || !password || !expertType || !representativeName || !nomEntreprise) {
        return {
            ok: false,
            status: 400,
            message: "Veuillez remplir tous les champs obligatoires (email, mot de passe, représentant, entreprise).",
        };
    }

    if (!["societe", "bureau_etude", "diagnostiqueur"].includes(expertType)) {
        return { ok: false, status: 400, message: "Type de compte invalide." };
    }

    const { origin, host } = reqHeaders;
    const isMoroccoRequest =
        host.includes("gainable.ma") ||
        origin.includes("gainable.ma") ||
        body.country === "MA" ||
        (pays || "").toLowerCase().trim() === "maroc";

    if (host.includes("gainable.ma") || origin.includes("gainable.ma") || body.country === "MA") {
        const cleanPays = (pays || "").toLowerCase().trim();
        const isMoroccan = cleanPays === "maroc" || cleanPays === "morocco" || cleanPays === "ma";
        if (!isMoroccan) {
            return {
                ok: false,
                status: 403,
                message:
                    "Inscription non autorisée : Gainable.ma est exclusivement réservé aux entreprises implantées au Maroc avec une adresse et un siège social marocains (ICE). Pour la France ou l'international, rendez-vous sur Gainable.fr.",
            };
        }
    }

    const VALID_APE_PREFIXES: Record<string, string[]> = {
        bureau_etude: ["71.12", "74.90"],
        diagnostiqueur: ["71.20", "68.31", "71.12", "74.90"],
        societe: ["43.", "41.2", "33.2"],
    };

    const isFrance = !pays || pays === "France";
    const bypassApeCheck = expertType === "societe" && !!attestationCapacite;

    if (isFrance && VALID_APE_PREFIXES[expertType] && !bypassApeCheck) {
        const allowed = VALID_APE_PREFIXES[expertType];
        const cleanApe = codeApe ? String(codeApe).replace(/[\.\s]/g, "") : "";
        const isValid = allowed.some((prefix) => cleanApe.startsWith(prefix.replace(/\./g, "")));

        if (!isValid) {
            return {
                ok: false,
                status: 400,
                message: `CODE APE INVALIDE : Le code ${codeApe || "(vide)"} ne commence pas par ${allowed.join(" ou ")} (requis pour ${expertType}).`,
            };
        }
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanSiret = String(siret || "").replace(/[\s.\-]/g, "").trim();

    // Check existing User email (only real registered accounts exist in User table!)
    const existingUser = await prisma.user.findFirst({
        where: { email: { equals: cleanEmail, mode: "insensitive" } },
    });
    if (existingUser) {
        return {
            ok: false,
            status: 400,
            message: "Cet email est déjà associé à un compte actif. Vous pouvez vous connecter directement depuis l'Espace Pro.",
        };
    }

    // Check existing Expert SIRET
    if (cleanSiret.length >= 9) {
        const siretVariants = Array.from(new Set([cleanSiret, String(siret || "").trim()].filter(Boolean)));
        const existingSiretExpert = await prisma.expert.findFirst({
            where: { siret: { in: siretVariants, mode: "insensitive" } },
            select: { id: true, nom_entreprise: true },
        });
        if (existingSiretExpert) {
            return {
                ok: false,
                status: 400,
                message: `Ce numéro SIRET / identifiant (${cleanSiret}) est déjà inscrit sur Gainable.fr (${existingSiretExpert.nom_entreprise}). Une seule inscription est autorisée par numéro SIRET.`,
            };
        }
    }

    const normalizedPromo = String(promoCode || "").trim().toUpperCase();
    const isDiag100Promo = expertType === "diagnostiqueur" && normalizedPromo === "DIAG100";

    if (isDiag100Promo) {
        const usedCount = await prisma.subscription.count({
            where: { planId: "PROMO_DIAG100_PREMIUM" },
        });
        if (usedCount >= 100) {
            return {
                ok: false,
                status: 400,
                message: "Les 100 places offertes du code promo DIAG100 ont toutes été attribuées.",
            };
        }
    }

    const isFreeDirect = expertType === "bureau_etude" || isDiag100Promo;
    const passwordHash = await hash(String(password), 10);

    const payload: StoredRegistrationPayload = {
        email: cleanEmail,
        passwordHash,
        expertType,
        representativeName: String(representativeName).trim(),
        nomEntreprise: String(nomEntreprise).trim(),
        description: String(description || "").trim(),
        website: website ? String(website).trim() : undefined,
        linkedin: linkedin ? String(linkedin).trim() : undefined,
        telephone: telephone ? String(telephone).trim() : undefined,
        adresse: String(adresse || "").trim(),
        ville: String(ville || "").trim(),
        codePostal: String(codePostal || "").trim(),
        pays: String(pays || (isMoroccoRequest ? "Maroc" : "France")).trim(),
        siret: cleanSiret || String(siret || "").trim(),
        tvaNumber: tvaNumber ? String(tvaNumber).trim() : undefined,
        codeApe: codeApe ? String(codeApe).trim() : undefined,
        technologies: Array.isArray(technologies) ? technologies : [],
        interventionsClim: Array.isArray(interventionsClim) ? interventionsClim : [],
        interventionsEtude: Array.isArray(interventionsEtude) ? interventionsEtude : [],
        interventionsDiag: Array.isArray(interventionsDiag) ? interventionsDiag : [],
        batiments: Array.isArray(batiments) ? batiments : [],
        marques: Array.isArray(marques) ? marques : [],
        certifications: Array.isArray(certifications) ? certifications : [],
        attestationCapacite: attestationCapacite ? String(attestationCapacite).trim() : undefined,
        promoCode: normalizedPromo || undefined,
        billingInterval: billingInterval === "monthly" ? "monthly" : "yearly",
        isMorocco: isMoroccoRequest,
    };

    return { ok: true, payload, isFreeDirect, isDiag100Promo };
}

export async function createUserAndExpertFromPayload(
    payload: StoredRegistrationPayload,
    options: {
        isDiag100Promo?: boolean;
        stripePaid?: {
            stripeCustomerId: string | null;
            stripeSubscriptionId?: string | null;
            stripePlanPriceId?: string | null;
            currentPeriodEnd?: Date;
        };
    } = {}
): Promise<{
    user: { id: string; email: string; role: string };
    expert: { id: string; slug: string; nom_entreprise: string; expert_type: string; status: string };
    remainingDiag100: number | null;
    alreadyExisted: boolean;
}> {
    // Idempotency check if User was already created by concurrent webhook / verify call
    const existing = await prisma.user.findFirst({
        where: { email: { equals: payload.email, mode: "insensitive" } },
        include: { expert: true },
    });

    if (existing && existing.expert) {
        return {
            user: { id: existing.id, email: existing.email, role: existing.role },
            expert: {
                id: existing.expert.id,
                slug: existing.expert.slug,
                nom_entreprise: existing.expert.nom_entreprise,
                expert_type: existing.expert.expert_type,
                status: existing.expert.status,
            },
            remainingDiag100: null,
            alreadyExisted: true,
        };
    }

    let mappedExpertType: "cvc_climatisation" | "bureau_detude" | "diagnostics_dpe" = "cvc_climatisation";
    if (payload.expertType === "societe") mappedExpertType = "cvc_climatisation";
    else if (payload.expertType === "bureau_etude") mappedExpertType = "bureau_detude";
    else if (payload.expertType === "diagnostiqueur") mappedExpertType = "diagnostics_dpe";

    const isImmediatelyActive = Boolean(options.stripePaid || options.isDiag100Promo);

    const created = await prisma.$transaction(async (tx) => {
        let remainingDiag100: number | null = null;
        if (options.isDiag100Promo) {
            const usedCount = await tx.subscription.count({
                where: { planId: "PROMO_DIAG100_PREMIUM" },
            });
            if (usedCount >= 100) {
                throw new Error("DIAG100_EXHAUSTED");
            }
            remainingDiag100 = 100 - (usedCount + 1);
        }

        const user = await tx.user.create({
            data: {
                email: payload.email,
                password_hash: payload.passwordHash,
                role: "PRO",
                lastLoginAt: new Date(),
                lastActiveAt: new Date(),
            },
        });

        const nameParts = payload.representativeName.trim().split(/\s+/);
        const nomRep = nameParts.length > 1 ? nameParts.slice(1).join(" ") : nameParts[0];
        const prenomRep = nameParts.length > 1 ? nameParts[0] : "";

        let activityKey = "expert";
        if (payload.expertType === "societe") activityKey = "climatisation-pompe-a-chaleur";
        else if (payload.expertType === "bureau_etude") activityKey = "bureau-etude-thermique";
        else if (payload.expertType === "diagnostiqueur") activityKey = "diagnostic-immobilier-dpe";

        const sluggify = (s: string) =>
            s
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "");

        const countrySuffix =
            payload.pays !== "France" && payload.pays
                ? "-" +
                  sluggify(
                      payload.pays === "Suisse"
                          ? "ch"
                          : payload.pays === "Belgique"
                            ? "be"
                            : payload.pays === "Maroc"
                              ? "ma"
                              : payload.pays
                  )
                : "";
        const baseSlug = `${activityKey}-${sluggify(payload.ville || "france")}${countrySuffix}-${sluggify(payload.nomEntreprise)}`;
        const randomSuffix = Math.floor(1000 + Math.random() * 9000);
        const finalSlug = `${baseSlug}-${randomSuffix}`;

        const expert = await tx.expert.create({
            data: {
                user_id: user.id,
                expert_type: mappedExpertType,
                nom_entreprise: payload.nomEntreprise,
                representant_nom: nomRep,
                representant_prenom: prenomRep,
                description: payload.description,
                site_web: payload.website || null,
                linkedin: payload.linkedin || null,
                telephone: payload.telephone || null,
                adresse: payload.adresse,
                ville: payload.ville,
                code_postal: payload.codePostal,
                pays: payload.pays,
                siret: payload.siret || null,
                tva_number: payload.tvaNumber || null,
                ape_code: payload.codeApe || null,
                metaTitle: generateExpertMetaTitle({
                    nomEntreprise: payload.nomEntreprise,
                    ville: payload.ville,
                    codePostal: payload.codePostal,
                }),
                metaDesc: generateExpertMetaDescription({
                    nomEntreprise: payload.nomEntreprise,
                    ville: payload.ville,
                    codePostal: payload.codePostal,
                    description: payload.description,
                }),
                slug: finalSlug,
                status: isImmediatelyActive ? "active" : "pending_validation",
                stripeCustomerId: options.stripePaid?.stripeCustomerId || null,
            },
        });

        if (options.isDiag100Promo) {
            await tx.subscription.create({
                data: {
                    expertId: expert.id,
                    stripeId: `promo_diag100_${expert.id}`,
                    status: "active",
                    planId: "PROMO_DIAG100_PREMIUM",
                    currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                },
            });
        } else if (options.stripePaid?.stripeSubscriptionId) {
            await tx.subscription.upsert({
                where: { stripeId: options.stripePaid.stripeSubscriptionId },
                update: {
                    status: "active",
                    planId: options.stripePaid.stripePlanPriceId || "",
                    currentPeriodEnd:
                        options.stripePaid.currentPeriodEnd || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                },
                create: {
                    expertId: expert.id,
                    stripeId: options.stripePaid.stripeSubscriptionId,
                    status: "active",
                    planId: options.stripePaid.stripePlanPriceId || "",
                    currentPeriodEnd:
                        options.stripePaid.currentPeriodEnd || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                },
            });
        }

        if (payload.batiments?.length) {
            await tx.expertBatiment.createMany({
                data: payload.batiments.map((b) => ({ expert_id: expert.id, value: b })),
            });
        }

        if (payload.expertType === "societe") {
            if (payload.technologies?.length) {
                await tx.expertTechnology.createMany({
                    data: payload.technologies.map((t) => ({ expert_id: expert.id, value: t })),
                });
            }
            if (payload.interventionsClim?.length) {
                await tx.expertInterventionClim.createMany({
                    data: payload.interventionsClim.map((i) => ({ expert_id: expert.id, value: i })),
                });
            }
            if (payload.marques?.length) {
                await tx.expertMarque.createMany({
                    data: payload.marques.map((m) => ({ expert_id: expert.id, value: m })),
                });
            }
        }

        if (payload.expertType === "bureau_etude" && payload.interventionsEtude?.length) {
            await tx.expertInterventionEtude.createMany({
                data: payload.interventionsEtude.map((i) => ({ expert_id: expert.id, value: i })),
            });
        }

        if (payload.interventionsDiag?.length) {
            await tx.expertInterventionDiag.createMany({
                data: payload.interventionsDiag.map((i) => ({ expert_id: expert.id, value: i })),
            });
        }

        const certsToCreate = payload.certifications ? [...payload.certifications] : [];
        if (payload.expertType === "societe" && payload.attestationCapacite) {
            certsToCreate.push(`Attestation de capacité fluide frigorigène : ${payload.attestationCapacite}`);
        }
        if (payload.expertType === "societe" && certsToCreate.length > 0) {
            await tx.expertCertification.createMany({
                data: certsToCreate.map((c) => ({ expert_id: expert.id, value: c })),
            });
        }

        return { user, expert, remainingDiag100 };
    });

    if (isImmediatelyActive && created.expert.slug) {
        submitUrlsToIndexNow([
            `https://www.gainable.fr/pro/${created.expert.slug}`,
            `https://www.ductedexpert.com/pro/${created.expert.slug}`,
        ]).catch(() => {});
    }

    return {
        user: { id: created.user.id, email: created.user.email, role: created.user.role },
        expert: {
            id: created.expert.id,
            slug: created.expert.slug,
            nom_entreprise: created.expert.nom_entreprise,
            expert_type: created.expert.expert_type,
            status: created.expert.status,
        },
        remainingDiag100: created.remainingDiag100,
        alreadyExisted: false,
    };
}

export async function sendRegistrationConfirmationEmail(params: {
    to: string;
    nomEntreprise: string;
    representativeName: string;
    expertType: "societe" | "bureau_etude" | "diagnostiqueur";
    isMorocco?: boolean;
    paidOrPromoActivated?: boolean;
}): Promise<void> {
    const { to, nomEntreprise, representativeName, expertType, isMorocco, paidOrPromoActivated } = params;

    const baseDomain = isMorocco ? "https://www.gainable.ma" : "https://www.gainable.fr";
    const siteLabel = isMorocco ? "Gainable.ma" : "Gainable.fr";
    const dashboardUrl = `${baseDomain}/dashboard`;
    const loginUrl = `${baseDomain}/auth/login?redirect=/dashboard`;

    const profileLabel =
        expertType === "societe"
            ? "Installateur / Expert CVC"
            : expertType === "diagnostiqueur"
              ? "Diagnostiqueur Immobilier"
              : "Bureau d'étude Thermique & Fluides";

    const showLabelSection = expertType === "societe";

    const subject = showLabelSection
        ? `Confirmation d'inscription ${siteLabel} – Finalisez votre fiche entreprise`
        : `Confirmation d'inscription ${siteLabel} – Connectez-vous pour finaliser votre fiche`;

    const labelSectionHtml = showLabelSection
        ? `
        <div style="background-color: #fff8ed; border-left: 4px solid #D59B2B; padding: 20px; margin: 28px 0; border-radius: 0 8px 8px 0;">
            <h3 style="color: #D59B2B; margin-top: 0; margin-bottom: 8px;">Le Label ${siteLabel}</h3>
            <p style="color: #1F2D3D; margin: 0 0 10px 0;">Le Label ${siteLabel} s’inscrit dans une démarche volontaire de qualité et d’alignement professionnel.</p>
            <p style="color: #1F2D3D; margin: 0;">Un membre de notre équipe prendra contact avec vous afin d’échanger et de valider l'attribution du badge Compte Certifié sur votre fiche.</p>
        </div>
        `
        : "";

    const statusLine = paidOrPromoActivated
        ? `Votre inscription et l'activation de votre abonnement <strong>${profileLabel}</strong> pour <strong>${nomEntreprise}</strong> sont bien confirmées.`
        : `Votre inscription <strong>${profileLabel}</strong> pour <strong>${nomEntreprise}</strong> a bien été enregistrée.`;

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>${subject}</title>
</head>
<body style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f7fa; margin: 0; padding: 20px 0;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.08);">
        <div style="background-color: #ffffff; padding: 24px; text-align: center; border-bottom: 3px solid #D59B2B;">
            <img src="https://www.gainable.fr/gainable-fr-logo-officiel-climatisation.png" alt="${siteLabel}" style="height: 42px;">
        </div>

        <div style="padding: 36px 30px; color: #1F2D3D; line-height: 1.6;">
            <h1 style="font-size: 22px; font-weight: bold; margin-top: 0; margin-bottom: 18px; color: #1F2D3D;">
                Bonjour ${representativeName || ""},
            </h1>

            <p style="font-size: 16px; margin-bottom: 16px;">
                Nous vous souhaitons la bienvenue au sein du réseau <strong>${siteLabel}</strong> !<br>
                ${statusLine}
            </p>

            <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 20px; margin: 24px 0;">
                <p style="margin: 0 0 8px 0; font-weight: bold; color: #065f46; font-size: 16px;">
                    ✅ Vous pouvez dès maintenant vous connecter pour finaliser votre fiche
                </p>
                <p style="margin: 0; font-size: 14px; color: #047857;">
                    Connectez-vous à votre <strong>Espace Pro</strong> avec votre adresse e-mail (<strong>${to}</strong>) et le mot de passe choisi lors de votre inscription afin de compléter et mettre en valeur votre fiche entreprise.
                </p>
            </div>

            <div style="margin: 30px 0; text-align: center;">
                <a href="${dashboardUrl}" style="background-color: #D59B2B; color: #ffffff; padding: 15px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block;">
                    Me connecter et finaliser ma fiche ➜
                </a>
                <p style="margin: 12px 0 0 0; font-size: 12px; color: #64748b;">
                    Lien direct de connexion : <a href="${loginUrl}" style="color: #1F2D3D; text-decoration: underline;">${loginUrl}</a>
                </p>
            </div>

            <h2 style="color: #1F2D3D; font-size: 17px; margin-top: 28px; border-bottom: 1px solid #eee; padding-bottom: 8px;">
                Les étapes recommandées pour finaliser votre fiche :
            </h2>

            <ul style="padding-left: 20px; color: #334155; font-size: 14px;">
                <li style="margin-bottom: 8px;">Ajouter votre <strong>logo</strong> ainsi que vos <strong>photos et vidéos</strong> de réalisations (une simple inscription ne suffit pas : une fiche illustrée génère beaucoup plus de contacts),</li>
                <li style="margin-bottom: 8px;">Renseigner l'URL de votre <strong>site web officiel</strong> afin de créer un <strong>backlink SEO qualifié</strong> depuis Gainable.fr pour booster le référencement Google de votre propre site,</li>
                <li style="margin-bottom: 8px;">Exploiter vos <strong>120 articles SEO inclus par an</strong> (jusqu'à 10 articles / mois) rédigeables en quelques clics grâce à <strong>l'Agent IA intégré</strong> pour démultiplier votre visibilité locale,</li>
                <li style="margin-bottom: 8px;">Vérifier votre zone d'intervention et vos coordonnées de contact direct (0 % de commission sur vos demandes).</li>
            </ul>

            ${labelSectionHtml}

            <p style="margin-top: 32px; font-size: 14px; color: #475569;">
                Notre équipe reste à votre entière disposition à l'adresse <a href="mailto:contact@gainable.fr" style="color: #D59B2B; font-weight: bold;">contact@gainable.fr</a> si vous avez besoin d'accompagnement.
            </p>

            <p style="margin-top: 24px; font-size: 14px; color: #1F2D3D;">
                Cordialement,<br>
                <strong>L’équipe ${siteLabel}</strong>
            </p>
        </div>

        <div style="background-color: #f8fafc; padding: 18px 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0 0 6px 0;">
                Contact &amp; Support : <a href="mailto:contact@gainable.fr" style="color: #64748b; text-decoration: underline;">contact@gainable.fr</a>
            </p>
            <p style="margin: 0;">${siteLabel} – La plateforme des experts vérifiés</p>
        </div>
    </div>
</body>
</html>
    `;

    const text = `Bonjour ${representativeName || ""},

Bienvenue sur ${siteLabel} !
Votre inscription (${profileLabel}) pour ${nomEntreprise} est bien confirmée.

VOUS POUVEZ DÈS MAINTENANT VOUS CONNECTER POUR FINALISER VOTRE FICHE :
Rendez-vous sur votre Espace Pro avec votre email (${to}) et votre mot de passe :
${loginUrl}

Depuis votre Espace Pro (${dashboardUrl}), vous pouvez :
- Ajouter votre logo, vos photos et vidéos de réalisations,
- Configurer votre rayon d'intervention et vos expertises,
- Publier vos articles SEO pré-optimisés pour renforcer votre visibilité locale.

Pour toute question, écrivez-nous à contact@gainable.fr.

Cordialement,
L'équipe ${siteLabel}`;

    const res = await sendEmail({
        to,
        subject,
        html,
        text,
        forceFrom: "Gainable.fr <contact@gainable.fr>",
    });

    if (!res.success) {
        console.error(`[RegisterEmail] Failed to send confirmation email to ${to}:`, res.error);
    } else {
        console.log(`[RegisterEmail] Confirmation email sent from contact@gainable.fr to ${to}`);
    }
}

export async function createDeferredStripeRegistration(params: {
    payload: StoredRegistrationPayload;
    baseUrl: string;
}): Promise<{ checkoutUrl: string; attemptId: string; sessionId: string }> {
    const { payload, baseUrl } = params;
    await ensureRegistrationAttemptTable();

    const planId =
        payload.expertType === "diagnostiqueur"
            ? "diag"
            : payload.isMorocco
              ? "cvc_ma"
              : "cvc";

    const priceId = resolveStripePriceId({
        planId,
        interval: payload.billingInterval,
        isMorocco: payload.isMorocco,
    });

    if (!priceId) {
        throw new Error("Configuration du tarif Stripe introuvable.");
    }

    const attemptId = `reg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

    await prisma.$executeRawUnsafe(
        `
        INSERT INTO "RegistrationCheckoutAttempt"
            ("id", "email", "nomEntreprise", "representativeName", "telephone", "siret", "ville", "pays",
             "expertType", "planId", "billingInterval", "promoCode", "payloadJson", "status")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, 'PENDING_PAYMENT')
        `,
        attemptId,
        payload.email,
        payload.nomEntreprise,
        payload.representativeName,
        payload.telephone || null,
        payload.siret || null,
        payload.ville || null,
        payload.pays || null,
        payload.expertType,
        planId,
        payload.billingInterval,
        payload.promoCode || null,
        JSON.stringify(payload)
    );

    // Resolve commercial promo code (-5% / -10% / tracking) OR Stripe promotion code
    let commercialId: string | null = null;
    let canonicalPromoCode = payload.promoCode || "";
    let discountPercent: 0 | 5 | 10 = 0;
    let stripePromotionCodeId: string | null = null;

    if (payload.promoCode) {
        const resolved = await resolveCommercialPromoCode(payload.promoCode).catch(() => null);
        if (resolved) {
            commercialId = resolved.commercial.id;
            canonicalPromoCode = resolved.canonicalCode;
            discountPercent = resolved.discountPercent;
        }
        if (!discountPercent) {
            try {
                const promoList = await stripe.promotionCodes.list({
                    code: payload.promoCode,
                    active: true,
                    limit: 1,
                });
                if (promoList.data.length > 0) {
                    stripePromotionCodeId = promoList.data[0].id;
                }
            } catch (promoErr) {
                console.warn("[StripePromoLookup] Could not lookup promo code:", promoErr);
            }
        }
    }

    try {
        const sessionParams: Stripe.Checkout.SessionCreateParams = {
            mode: "subscription",
            payment_method_types: ["card"],
            customer_email: payload.email,
            line_items: [{ price: priceId, quantity: 1 }],
            metadata: {
                registrationAttemptId: attemptId,
                expertType: payload.expertType,
                planId,
                commercialId: commercialId || "",
                promoCode: canonicalPromoCode || "",
                discountPercent: String(discountPercent),
                email: payload.email,
                nomEntreprise: payload.nomEntreprise.slice(0, 120),
            },
            subscription_data: {
                metadata: {
                    registrationAttemptId: attemptId,
                    email: payload.email,
                    nomEntreprise: payload.nomEntreprise.slice(0, 120),
                    commercialId: commercialId || "",
                    promoCode: canonicalPromoCode || "",
                    discountPercent: String(discountPercent),
                },
            },
            automatic_tax: { enabled: true },
            success_url: `${baseUrl}/inscription/paiement/succes?success=true&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${baseUrl}/inscription?payment_canceled=1&attempt_id=${encodeURIComponent(attemptId)}`,
        };

        // Apply -5% or -10% commercial coupon automatically, else Stripe PromotionCode, else allow_promotion_codes
        if (discountPercent === 5 || discountPercent === 10) {
            const couponId = await ensureStripeCommercialCoupon(
                stripe,
                discountPercent,
                payload.billingInterval === "monthly" ? "monthly" : "yearly"
            );
            sessionParams.discounts = [{ coupon: couponId }];
        } else if (stripePromotionCodeId) {
            sessionParams.discounts = [{ promotion_code: stripePromotionCodeId }];
        } else {
            sessionParams.allow_promotion_codes = true;
        }

        const session = await stripe.checkout.sessions.create(sessionParams);
        if (!session.url) {
            throw new Error("Stripe n'a pas retourné d'URL de paiement.");
        }

        await prisma.$executeRawUnsafe(
            `
            UPDATE "RegistrationCheckoutAttempt"
            SET "stripeSessionId" = $1, "updatedAt" = NOW()
            WHERE "id" = $2
            `,
            session.id,
            attemptId
        );

        return { checkoutUrl: session.url, attemptId, sessionId: session.id };
    } catch (stripeErr: any) {
        const errMsg = stripeErr?.message || "Erreur lors de l'initialisation du paiement Stripe";
        await recordRegistrationPaymentFailure({
            attemptId,
            status: "PAYMENT_FAILED",
            errorMessage: `Erreur création session Stripe : ${errMsg}`,
        });
        throw stripeErr;
    }
}

export async function getRegistrationAttemptById(attemptId: string): Promise<RegistrationAttemptRow | null> {
    await ensureRegistrationAttemptTable();
    const rows = await prisma.$queryRawUnsafe<RegistrationAttemptRow[]>(
        `SELECT * FROM "RegistrationCheckoutAttempt" WHERE "id" = $1 LIMIT 1`,
        attemptId
    );
    return rows[0] || null;
}

export async function getRegistrationAttemptBySessionId(sessionId: string): Promise<RegistrationAttemptRow | null> {
    await ensureRegistrationAttemptTable();
    const rows = await prisma.$queryRawUnsafe<RegistrationAttemptRow[]>(
        `SELECT * FROM "RegistrationCheckoutAttempt" WHERE "stripeSessionId" = $1 LIMIT 1`,
        sessionId
    );
    return rows[0] || null;
}

export async function recordRegistrationPaymentFailure(params: {
    attemptId?: string | null;
    stripeSessionId?: string | null;
    email?: string | null;
    status: "PAYMENT_FAILED" | "CANCELED" | "EXPIRED";
    errorMessage: string;
}): Promise<void> {
    await ensureRegistrationAttemptTable();
    const { attemptId, stripeSessionId, email, status, errorMessage } = params;

    let target: RegistrationAttemptRow | null = null;
    if (attemptId) {
        target = await getRegistrationAttemptById(attemptId);
    }
    if (!target && stripeSessionId) {
        target = await getRegistrationAttemptBySessionId(stripeSessionId);
    }
    if (!target && email) {
        const rows = await prisma.$queryRawUnsafe<RegistrationAttemptRow[]>(
            `
            SELECT * FROM "RegistrationCheckoutAttempt"
            WHERE LOWER("email") = LOWER($1)
              AND "status" IN ('PENDING_PAYMENT', 'PAYMENT_FAILED')
            ORDER BY "createdAt" DESC
            LIMIT 1
            `,
            email.trim()
        );
        target = rows[0] || null;
    }

    if (!target || target.status === "COMPLETED") return;

    // Never overwrite a real card decline (PAYMENT_FAILED) with a generic CANCELED/EXPIRED status
    const nextStatus =
        target.status === "PAYMENT_FAILED" && (status === "CANCELED" || status === "EXPIRED")
            ? "PAYMENT_FAILED"
            : status;

    const nextError =
        target.status === "PAYMENT_FAILED" && target.errorMessage && status !== "PAYMENT_FAILED"
            ? target.errorMessage
            : errorMessage.slice(0, 500);

    await prisma.$executeRawUnsafe(
        `
        UPDATE "RegistrationCheckoutAttempt"
        SET "status" = $1,
            "errorMessage" = $2,
            "adminResolved" = FALSE,
            "updatedAt" = NOW()
        WHERE "id" = $3 AND "status" <> 'COMPLETED'
        `,
        nextStatus,
        nextError,
        target.id
    );
}

export async function completePaidRegistrationFromSession(session: Stripe.Checkout.Session): Promise<{
    user: { id: string; email: string; role: string };
    expert: { id: string; slug: string; nom_entreprise: string; expert_type: string; status: string };
} | null> {
    await ensureRegistrationAttemptTable();

    const attemptId = session.metadata?.registrationAttemptId;
    let attempt: RegistrationAttemptRow | null = null;

    if (attemptId) {
        attempt = await getRegistrationAttemptById(attemptId);
    }
    if (!attempt && session.id) {
        attempt = await getRegistrationAttemptBySessionId(session.id);
    }
    if (!attempt) {
        return null;
    }

    const payload: StoredRegistrationPayload =
        typeof attempt.payloadJson === "string"
            ? JSON.parse(attempt.payloadJson)
            : (attempt.payloadJson as StoredRegistrationPayload);

    const stripeCustomerId =
        typeof session.customer === "string"
            ? session.customer
            : session.customer?.id || null;

    const subscriptionId =
        typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id || null;

    let stripePlanPriceId: string | null = null;
    let currentPeriodEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    if (subscriptionId) {
        try {
            const sub = await stripe.subscriptions.retrieve(subscriptionId);
            stripePlanPriceId = sub.items.data[0]?.price?.id ?? null;
            if ((sub as any).current_period_end) {
                currentPeriodEnd = new Date((sub as any).current_period_end * 1000);
            }
        } catch (err) {
            console.warn("[CompletePaidRegistration] Could not retrieve Stripe subscription details:", err);
        }
    }

    const created = await createUserAndExpertFromPayload(payload, {
        stripePaid: {
            stripeCustomerId,
            stripeSubscriptionId: subscriptionId,
            stripePlanPriceId,
            currentPeriodEnd,
        },
    });

    // Ensure subscription & stripeCustomerId are linked even if account was created 1s earlier by concurrent call
    if (created.alreadyExisted && (stripeCustomerId || subscriptionId)) {
        if (stripeCustomerId) {
            await prisma.expert
                .update({
                    where: { id: created.expert.id },
                    data: { stripeCustomerId, status: "active" },
                })
                .catch(() => {});
        }
        if (subscriptionId) {
            await prisma.subscription
                .upsert({
                    where: { stripeId: subscriptionId },
                    update: {
                        status: "active",
                        planId: stripePlanPriceId || "",
                        currentPeriodEnd,
                    },
                    create: {
                        expertId: created.expert.id,
                        stripeId: subscriptionId,
                        status: "active",
                        planId: stripePlanPriceId || "",
                        currentPeriodEnd,
                    },
                })
                .catch(() => {});
        }
    }

    // Sync initial paid invoice if session already attached one (handles race when invoice.payment_succeeded fires before checkout.session.completed)
    const invoiceId = typeof session.invoice === "string" ? session.invoice : session.invoice?.id || null;
    if (invoiceId) {
        try {
            const inv = await stripe.invoices.retrieve(invoiceId);
            if (inv && inv.status === "paid") {
                await prisma.invoice.upsert({
                    where: { stripeId: inv.id },
                    update: {
                        amount: inv.total,
                        status: "paid",
                        pdfUrl: inv.hosted_invoice_url || inv.invoice_pdf,
                    },
                    create: {
                        expertId: created.expert.id,
                        stripeId: inv.id,
                        amount: inv.total,
                        status: "paid",
                        pdfUrl: inv.hosted_invoice_url || inv.invoice_pdf,
                    },
                });
            }
        } catch {
            // Non-blocking; /dashboard/factures also syncs invoices live from Stripe
        }
    }

    // Atomically mark attempt as COMPLETED; only the first caller that transitions status !== 'COMPLETED' sends the email!
    const transitionedCount = await prisma.$executeRawUnsafe(
        `
        UPDATE "RegistrationCheckoutAttempt"
        SET "status" = 'COMPLETED',
            "stripeSessionId" = COALESCE("stripeSessionId", $1),
            "stripeCustomerId" = COALESCE($2, "stripeCustomerId"),
            "createdUserId" = $3,
            "createdExpertId" = $4,
            "adminResolved" = TRUE,
            "updatedAt" = NOW()
        WHERE "id" = $5 AND "status" <> 'COMPLETED'
        `,
        session.id,
        stripeCustomerId,
        created.user.id,
        created.expert.id,
        attempt.id
    );

    // Also auto-resolve any older failed/canceled attempts for the same email now that the client succeeded!
    await prisma
        .$executeRawUnsafe(
            `
            UPDATE "RegistrationCheckoutAttempt"
            SET "adminResolved" = TRUE, "updatedAt" = NOW()
            WHERE LOWER("email") = LOWER($1) AND "id" <> $2
            `,
            payload.email,
            attempt.id
        )
        .catch(() => {});

    if (Number(transitionedCount) > 0 && !created.alreadyExisted) {
        await sendRegistrationConfirmationEmail({
            to: payload.email,
            nomEntreprise: payload.nomEntreprise,
            representativeName: payload.representativeName,
            expertType: payload.expertType,
            isMorocco: payload.isMorocco,
            paidOrPromoActivated: true,
        });
    }

    return {
        user: created.user,
        expert: created.expert,
    };
}

export async function listAdminPaymentIssues(includeResolved = false): Promise<RegistrationAttemptRow[]> {
    await ensureRegistrationAttemptTable();
    // Auto-flag stale PENDING_PAYMENT attempts older than 45 minutes as EXPIRED so abandoned checkouts also surface!
    await prisma
        .$executeRawUnsafe(
            `
            UPDATE "RegistrationCheckoutAttempt"
            SET "status" = 'EXPIRED',
                "errorMessage" = COALESCE("errorMessage", 'Paiement non finalisé sur Stripe (session abandonnée ou expirée)'),
                "updatedAt" = NOW()
            WHERE "status" = 'PENDING_PAYMENT'
              AND "createdAt" < NOW() - INTERVAL '45 minutes'
            `
        )
        .catch(() => {});

    const rows = await prisma.$queryRawUnsafe<RegistrationAttemptRow[]>(
        `
        SELECT
            "id", "email", "nomEntreprise", "representativeName", "telephone",
            "siret", "ville", "pays", "expertType", "planId", "billingInterval",
            "promoCode", "stripeSessionId", "stripeCustomerId", "status",
            "errorMessage", "adminResolved", "createdUserId", "createdExpertId",
            "createdAt", "updatedAt"
        FROM "RegistrationCheckoutAttempt"
        WHERE "status" IN ('PAYMENT_FAILED', 'CANCELED', 'EXPIRED')
          ${includeResolved ? "" : `AND "adminResolved" = FALSE`}
        ORDER BY "updatedAt" DESC
        LIMIT 200
        `
    );
    return rows;
}
