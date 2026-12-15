/**
 * Campagne officielle de lancement Gainable.ma — Sélection des 50 meilleures entreprises CVC du Maroc
 *
 * Modes d'utilisation :
 *   1. Générer uniquement l'aperçu HTML (aucun envoi) :
 *      node --env-file=.env.local scripts/send-morocco-top50-selection.js --preview
 *
 *   2. Envoyer UNIQUEMENT l'email de TEST à l'admin :
 *      node --env-file=.env.local scripts/send-morocco-top50-selection.js --test=contact@gainable.fr
 *
 *   3. Programmer l'envoi aux entreprises :
 *      node --env-file=.env.local scripts/send-morocco-top50-selection.js --schedule="2026-12-16T09:00:00+01:00"
 *
 *   4. Envoyer immédiatement aux entreprises (uniquement après GO explicite) :
 *      node --env-file=.env.local scripts/send-morocco-top50-selection.js --send-now
 */

const fs = require("fs");
const path = require("path");

const { PrismaClient } = require("@prisma/client");
const { Resend } = require("resend");

const prisma = new PrismaClient();
const resend = new Resend(process.env.RESEND_API_KEY);

const MANIFEST_PATH = path.resolve(__dirname, "..", "scratch", "morocco-top50-onboarding.json");
const SEND_LOG_PATH = path.resolve(__dirname, "..", "scratch", "morocco-top50-send-log.json");
const PREVIEW_HTML_PATH = path.resolve(
    __dirname,
    "..",
    "emails_marketing",
    "preview_selection_maroc_gainable_ma.html"
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function buildSelectionEmail(item) {
    const company = escapeHtml(item.companyName);
    const city = escapeHtml(item.city || "votre région");
    const email = escapeHtml(item.email);
    const phone = escapeHtml(item.phone || "");
    const websiteDisplay = item.websiteUrl
        ? escapeHtml(item.websiteUrl.replace(/^https?:\/\//i, "").replace(/\/$/, ""))
        : "";
    const ratingBadge =
        item.googleRating && item.googleReviewsCount
            ? `★ ${item.googleRating}/5 (${item.googleReviewsCount} avis clients)`
            : "Top 50 Entreprises Sélectionnées";

    const profileUrl = item.profileUrl || `https://www.gainable.ma/pro/${item.slug}`;
    const resetPageUrl = "https://www.gainable.ma/auth/reset-password";
    const loginUrl = "https://www.gainable.ma/auth/login?redirect=/dashboard";

    const subject = `Lancement Gainable.ma : ${item.companyName} sélectionnée parmi le Top 50 (Abonnement 100% Offert)`;

    const logoBlockHtml = item.logoUrl
        ? `
        <td width="82" valign="middle" style="padding-right:16px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:72px;height:72px;border-radius:10px;background-color:#ffffff;border:1px solid #e2e8f0;">
                <tr>
                    <td align="center" valign="middle" style="padding:6px;">
                        <img src="${escapeHtml(item.logoUrl)}" alt="${company}" width="60" style="max-width:60px;max-height:58px;width:auto;height:auto;display:block;margin:0 auto;border:0;" />
                    </td>
                </tr>
            </table>
        </td>`
        : "";

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1F2D3D;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f6f9;padding:28px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="620" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:620px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 16px rgba(31,45,61,0.06);">
                    
                    <!-- HEADER CHARTE CLAIRE GAINABLE.MA -->
                    <tr>
                        <td align="center" style="background-color:#ffffff;padding:24px 28px 20px 28px;border-bottom:3px solid #D59B2B;">
                            <a href="https://www.gainable.ma" target="_blank" style="text-decoration:none;">
                                <img src="https://www.gainable.ma/gainable-ma-logo-climatisation-maroc.png" alt="Gainable.ma" width="190" style="width:190px;height:auto;display:block;border:0;margin:0 auto;" />
                            </a>
                            <p style="margin:10px 0 0 0;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#B88622;">
                                1re Plateforme de Mise en Relation Climatisation &amp; Génie Climatique au Maroc
                            </p>
                        </td>
                    </tr>

                    <!-- BODY -->
                    <tr>
                        <td style="padding:32px 32px 28px 32px;font-size:15px;line-height:1.65;color:#334155;">
                            <p style="margin:0 0 16px 0;font-size:18px;font-weight:800;color:#1F2D3D;">
                                Bonjour l'équipe ${company},
                            </p>

                            <p style="margin:0 0 16px 0;">
                                À l'occasion du lancement de <strong><a href="https://www.gainable.ma" target="_blank" style="color:#1F2D3D;text-decoration:underline;">Gainable.ma</a></strong>, première plateforme spécialisée de mise en relation directe en climatisation, pompe à chaleur et génie climatique au Maroc, nous avons le plaisir de vous annoncer que <strong>votre entreprise a été sélectionnée parmi les 50 meilleures entreprises de votre région</strong> au vu de l'excellence de vos retours clients.
                            </p>

                            <p style="margin:0 0 18px 0;">
                                Afin de <strong>booster votre notoriété et votre référencement sur Google</strong>, votre compte professionnel est <strong>accessible dès maintenant</strong> : il vous permet notamment de <strong>diffuser jusqu'à 120 articles web SEO</strong> dédiés à votre activité et de présenter vos chantiers sur <strong>${city}</strong> et sa région.
                            </p>

                            <!-- FICHE APERCU CARD -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #D59B2B;border-radius:10px;margin:22px 0;">
                                <tr>
                                    <td style="padding:18px 20px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                ${logoBlockHtml}
                                                <td valign="middle">
                                                    <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#B88622;margin-bottom:4px;">
                                                        🏆 Top 50 Entreprises Sélectionnées • ${escapeHtml(ratingBadge)}
                                                    </div>
                                                    <div style="font-size:17px;font-weight:800;color:#1F2D3D;margin-bottom:4px;">
                                                        ${company}
                                                    </div>
                                                    <div style="font-size:13px;color:#64748b;">
                                                        📍 ${city}, Maroc${phone ? ` &nbsp;•&nbsp; 📞 ${phone}` : ""}${websiteDisplay ? ` &nbsp;•&nbsp; 🌐 ${websiteDisplay}` : ""}
                                                    </div>
                                                    <div style="margin-top:9px;">
                                                        <a href="${profileUrl}" target="_blank" style="font-size:13px;font-weight:700;color:#D59B2B;text-decoration:underline;">
                                                            Voir votre fiche entreprise déjà en ligne ↗
                                                        </a>
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- OFFRE 100% OFFERTE BOX -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;margin:22px 0;">
                                <tr>
                                    <td style="padding:18px 22px;">
                                        <p style="margin:0 0 6px 0;font-size:15px;font-weight:800;color:#065f46;">
                                            🎁 Votre abonnement est 100 % OFFERT (Totalement Gratuit)
                                        </p>
                                        <p style="margin:0;font-size:14px;color:#047857;line-height:1.55;">
                                            Parce que <strong>${company}</strong> figure parmi les <strong>50 meilleures entreprises sélectionnées</strong> pour le lancement au Maroc, nous vous offrons l'intégralité de votre abonnement gratuitement (aucune carte bancaire, aucun frais).<br/>
                                            <strong>La seule contrepartie demandée :</strong> faire vivre votre espace en <strong>ajoutant vos réalisations</strong> et en <strong>publiant vos articles web SEO</strong> pour développer votre visibilité sur Google.
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <!-- AVANTAGES -->
                            <p style="margin:22px 0 12px 0;font-size:16px;font-weight:800;color:#1F2D3D;">
                                Les avantages concrets inclus dans votre compte Pro :
                            </p>
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:22px;font-size:14px;color:#334155;">
                                <tr>
                                    <td style="padding:6px 0;">
                                        🚀 <strong>Jusqu'à 120 articles web SEO diffusés :</strong> multipliez vos points d'entrée sur Google sur vos spécialités (climatisation gainable, VRV/DRV, pompes à chaleur, froid, ventilation) à ${city} et dans toute votre région.
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:6px 0;">
                                        📞 <strong>Demandes de devis &amp; appels 100 % en direct (0 % de commission) :</strong> les particuliers (villas, résidences) et professionnels (hôtels, commerces, architectes) vous contactent directement, sans intermédiaire.
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:6px 0;">
                                        📸 <strong>Mise en valeur de vos réalisations :</strong> publiez les photos de vos chantiers pour rassurer vos futurs clients et valoriser votre savoir-faire technique.
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:6px 0;">
                                        🌐 <strong>Boost de votre propre site web :</strong> votre vitrine Gainable.ma inclut un lien direct (backlink SEO) vers votre site et vos réseaux sociaux pour renforcer votre autorité en ligne.
                                    </td>
                                </tr>
                            </table>

                            <!-- ETAPES PASSWORD RESET & CONNEXION ESPACE PRO -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFDF7;border:1px solid #F3D999;border-radius:12px;margin:24px 0;">
                                <tr>
                                    <td style="padding:24px;">
                                        <p style="margin:0 0 10px 0;font-size:16px;font-weight:800;color:#1F2D3D;">
                                            🔐 Comment activer votre Espace Pro en 1 minute :
                                        </p>
                                        <p style="margin:0 0 14px 0;font-size:14px;color:#475569;line-height:1.6;">
                                            <strong>1. Réinitialisez votre mot de passe :</strong> cliquez sur le bouton ci-dessous et saisissez votre email professionnel pour créer votre mot de passe personnel.<br/>
                                            <strong>2. Connectez-vous à votre Espace Pro :</strong> ajoutez vos premières photos de réalisations et lancez la publication de vos articles web (jusqu'à 120 articles inclus).
                                        </p>
                                        <p style="margin:0 0 18px 0;font-size:13px;color:#1F2D3D;background-color:#ffffff;padding:10px 14px;border-radius:8px;border:1px solid #E2E8F0;">
                                            Votre identifiant (email de connexion) : <strong>${email}</strong>
                                        </p>
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td align="center" style="padding-bottom:10px;">
                                                    <a href="${resetPageUrl}" target="_blank" style="background-color:#D59B2B;color:#ffffff;padding:14px 26px;border-radius:9px;font-weight:800;font-size:15px;text-decoration:none;display:inline-block;">
                                                        1. Initialiser mon mot de passe ➜
                                                    </a>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td align="center">
                                                    <a href="${loginUrl}" target="_blank" style="font-size:13px;font-weight:700;color:#1F2D3D;text-decoration:underline;">
                                                        2. Se connecter à mon Espace Pro (${loginUrl.replace("?redirect=/dashboard", "")})
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:20px 0 0 0;font-size:14px;color:#475569;">
                                Notre équipe est à votre écoute à l'adresse <a href="mailto:contact@gainable.fr" style="color:#B88622;font-weight:700;text-decoration:none;">contact@gainable.fr</a> si vous souhaitez être accompagné dans la publication de vos réalisations et de vos premiers articles web.
                            </p>

                            <p style="margin:20px 0 0 0;font-size:14px;color:#1F2D3D;">
                                Bien cordialement,<br>
                                <strong>L'équipe Gainable.ma</strong><br>
                                <a href="https://www.gainable.ma" target="_blank" style="color:#D59B2B;text-decoration:none;font-weight:700;">www.gainable.ma</a>
                            </p>
                        </td>
                    </tr>

                    <!-- FOOTER -->
                    <tr>
                        <td style="background-color:#f8fafc;padding:18px 28px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;line-height:1.55;">
                            Cet e-mail est envoyé à <strong>${company}</strong> dans le cadre de la sélection des 50 entreprises partenaires du lancement de <a href="https://www.gainable.ma" style="color:#1F2D3D;text-decoration:underline;">Gainable.ma</a>.<br>
                            Réinitialisation mot de passe : <a href="${resetPageUrl}" style="color:#64748b;text-decoration:underline;">${resetPageUrl}</a> • Espace Pro : <a href="${loginUrl}" style="color:#64748b;text-decoration:underline;">Accès Pro</a>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

    const text = `Bonjour l'équipe ${item.companyName},

À l'occasion du lancement de Gainable.ma, première plateforme spécialisée de mise en relation directe en climatisation, pompe à chaleur et génie climatique au Maroc, nous avons le plaisir de vous annoncer que votre entreprise a été sélectionnée parmi les 50 meilleures entreprises de votre région au vu de l'excellence de vos retours clients.

Afin de booster votre notoriété et votre référencement sur Google, votre compte professionnel est accessible dès maintenant : il vous permet de diffuser jusqu'à 120 articles web SEO dédiés à votre activité et de présenter vos réalisations sur ${item.city || "votre région"}.

Voir votre fiche entreprise déjà en ligne :
${profileUrl}

VOTRE ABONNEMENT EST 100 % OFFERT (TOTALEMENT GRATUIT) :
Parce que ${item.companyName} figure parmi les 50 meilleures entreprises sélectionnées pour le lancement, nous vous offrons l'intégralité de votre abonnement gratuitement.
La seule contrepartie demandée : faire vivre votre espace en ajoutant vos réalisations et en travaillant sur vos articles web SEO (jusqu'à 120 articles inclus) pour booster votre visibilité sur Google.

LES AVANTAGES DE VOTRE ESPACE PRO :
- Jusqu'à 120 articles web SEO diffusés pour propulser votre référencement local sur Google
- Demandes de devis et appels 100 % en direct (0 % de commission, aucun intermédiaire)
- Galerie photos de vos réalisations et chantiers
- Lien direct (backlink SEO) vers votre site web officiel

COMMENT ACTIVER VOTRE COMPTE EN 1 MINUTE :
Votre identifiant (email) : ${item.email}
1. Réinitialisez votre mot de passe sur : ${resetPageUrl}
2. Connectez-vous ensuite à votre Espace Pro pour ajouter vos réalisations et publier vos articles : ${loginUrl}

Notre équipe reste à votre disposition sur contact@gainable.fr.

Bien cordialement,
L'équipe Gainable.ma
https://www.gainable.ma`;

    return { subject, html, text };
}

(async () => {
    const args = process.argv.slice(2);
    const sendNow = args.includes("--send-now");
    const scheduleArg = args.find((a) => a.startsWith("--schedule="))?.split("=")[1];
    const testEmailArg = args.find((a) => a.startsWith("--test="))?.split("=")[1];

    // Load all 50 active Moroccan accounts directly from PostgreSQL (with their newly updated official website logos!)
    const maExperts = await prisma.expert.findMany({
        where: {
            status: { equals: "active", mode: "insensitive" },
            OR: [
                { pays: { contains: "Maroc", mode: "insensitive" } },
                { pays: { equals: "MA", mode: "insensitive" } },
                { pays: { contains: "Morocco", mode: "insensitive" } },
            ],
        },
        orderBy: { created_at: "asc" },
        include: {
            user: true,
        },
    });

    // Optional manifest lookup for Google ratings if available
    const manifestByUserId = new Map();
    if (fs.existsSync(MANIFEST_PATH)) {
        try {
            const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
            for (const m of manifest) manifestByUserId.set(m.userId, m);
        } catch {}
    }

    const enrichedItems = maExperts.map((exp) => {
        const m = manifestByUserId.get(exp.user_id) || {};
        return {
            userId: exp.user_id,
            email: exp.user.email,
            companyName: exp.nom_entreprise,
            city: exp.ville,
            phone: exp.telephone,
            websiteUrl: exp.site_web,
            logoUrl: exp.logo_url,
            slug: exp.slug,
            googleRating: m.googleRating || null,
            googleReviewsCount: m.googleReviewsCount || null,
            profileUrl: `https://www.gainable.ma/pro/${exp.slug}`,
        };
    });

    console.log(`📋 ${enrichedItems.length} entreprises marocaines actives chargées depuis Supabase.`);

    // Sample company for HTML preview & test email (Zone Fluide or first item)
    const sample =
        enrichedItems.find((x) => /zone fluide/i.test(x.companyName)) || enrichedItems[0];

    if (sample) {
        const sampleMail = buildSelectionEmail(sample);
        fs.mkdirSync(path.dirname(PREVIEW_HTML_PATH), { recursive: true });
        fs.writeFileSync(PREVIEW_HTML_PATH, sampleMail.html, "utf8");
        console.log(`👁️ Aperçu HTML enregistré : ${PREVIEW_HTML_PATH}`);
    }

    if (testEmailArg) {
        const mail = buildSelectionEmail(sample);
        const res = await resend.emails.send({
            from: "Gainable.ma <contact@gainable.fr>",
            replyTo: "contact@gainable.fr",
            to: [testEmailArg.trim()],
            subject: `[TEST VALIDATION] ${mail.subject}`,
            html: mail.html,
            text: mail.text,
        });
        console.log(
            res.error
                ? `❌ Erreur envoi test : ${res.error.message}`
                : `✅ Email de TEST envoyé uniquement à ${testEmailArg} (Resend ID: ${res.data?.id})`
        );
        await prisma.$disconnect();
        return;
    }

    if (!sendNow && !scheduleArg) {
        console.log("ℹ️ Mode APERÇU uniquement (aucun email envoyé aux 50 entreprises).");
        await prisma.$disconnect();
        return;
    }

    const previousLog = fs.existsSync(SEND_LOG_PATH)
        ? JSON.parse(fs.readFileSync(SEND_LOG_PATH, "utf8"))
        : {};

    let sentCount = 0;
    let skippedPlaceholderCount = 0;
    let errorCount = 0;

    for (let i = 0; i < enrichedItems.length; i++) {
        const item = enrichedItems[i];
        const em = (item.email || "").trim().toLowerCase();

        // Safety: skip internal placeholder emails if any account doesn't have a real external company email yet
        if (!em || em.endsWith("@gainable.ma") || em.endsWith("@gainable.fr")) {
            skippedPlaceholderCount++;
            console.log(`[${i + 1}/${enrichedItems.length}] ⏭️ Email interne ignoré (pas d'email externe) : ${item.email} (${item.companyName})`);
            continue;
        }

        if (previousLog[em]?.status === "sent" || previousLog[em]?.status === "scheduled") {
            console.log(`[${i + 1}/${enrichedItems.length}] ⏭️ Déjà envoyé : ${item.email}`);
            continue;
        }

        const mail = buildSelectionEmail(item);
        const payload = {
            from: "Gainable.ma <contact@gainable.fr>",
            replyTo: "contact@gainable.fr",
            to: [item.email.trim()],
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
        };
        if (scheduleArg) {
            payload.scheduledAt = scheduleArg;
        }

        const res = await resend.emails.send(payload);
        if (res.error) {
            errorCount++;
            console.error(`[${i + 1}/${enrichedItems.length}] ❌ ${item.email}: ${res.error.message}`);
            previousLog[em] = {
                status: "error",
                error: res.error.message,
                attemptedAt: new Date().toISOString(),
            };
        } else {
            sentCount++;
            console.log(
                `[${i + 1}/${enrichedItems.length}] ✅ ${scheduleArg ? "Programmé" : "Envoyé"} -> ${item.email} (${item.companyName}) [ID: ${res.data?.id}]`
            );
            previousLog[em] = {
                status: scheduleArg ? "scheduled" : "sent",
                scheduledAt: scheduleArg || null,
                resendId: res.data?.id,
                companyName: item.companyName,
                profileUrl: item.profileUrl,
                timestamp: new Date().toISOString(),
            };
        }

        fs.mkdirSync(path.dirname(SEND_LOG_PATH), { recursive: true });
        fs.writeFileSync(SEND_LOG_PATH, JSON.stringify(previousLog, null, 2), "utf8");
        await sleep(1200);
    }

    console.log(`\n🎉 Terminé ! Envoyés: ${sentCount} | Sans email externe: ${skippedPlaceholderCount} | Erreurs: ${errorCount}`);
    await prisma.$disconnect();
})();
