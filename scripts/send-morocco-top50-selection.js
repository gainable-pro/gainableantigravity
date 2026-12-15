/**
 * Campagne officielle de lancement Gainable.ma — Sélection des 50 premiers professionnels CVC référencés au Maroc
 *
 * Modes d'utilisation :
 *   1. Aperçu HTML local (aucun envoi) :
 *      node --env-file=.env.local scripts/send-morocco-top50-selection.js --preview
 *
 *   2. Email de TEST nominatif envoyé uniquement à contact@gainable.fr :
 *      node --env-file=.env.local scripts/send-morocco-top50-selection.js --test=contact@gainable.fr
 *
 *   3. Programmer l'envoi via le compte Resend Outreach (gainable.eu) ou principal :
 *      node --env-file=.env.local scripts/send-morocco-top50-selection.js --schedule="2026-12-16T08:00:00+01:00"
 *
 *   4. Envoi immédiat (uniquement après GO explicite) :
 *      node --env-file=.env.local scripts/send-morocco-top50-selection.js --send-now
 */

const fs = require("fs");
const path = require("path");

const { PrismaClient } = require("@prisma/client");
const { Resend } = require("resend");

const prisma = new PrismaClient();

// Prefer RESEND_OUTREACH_API_KEY (compte Resend gmaroann@gmail.com avec Full Access & anti-spam open/click tracking off)
const useOutreachAccount = Boolean(process.env.RESEND_OUTREACH_API_KEY);
const resend = new Resend(process.env.RESEND_OUTREACH_API_KEY || process.env.RESEND_API_KEY);

const MANIFEST_PATH = path.resolve(__dirname, "..", "scratch", "morocco-top50-onboarding.json");
const SEND_LOG_PATH = path.resolve(__dirname, "..", "scratch", "morocco-top50-send-log-v2.json");
const PREVIEW_HTML_PATH = path.resolve(
    __dirname,
    "..",
    "emails_marketing",
    "preview_selection_maroc_gainable_ma.html"
);

const VIDEO_THUMB_MA =
    "https://mppxucdjziuaovdfeknj.supabase.co/storage/v1/object/public/gainable-assets/uploads/email-video-thumb-ma-v3.jpg";
const VIDEO_URL_MA = "https://www.gainable.ma/pourquoi-gainable";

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
    const city = escapeHtml(item.city || "Maroc");
    const email = escapeHtml(item.email);
    const phone = escapeHtml(item.phone || "");
    const websiteDisplay = item.websiteUrl
        ? escapeHtml(item.websiteUrl.replace(/^https?:\/\//i, "").replace(/\/$/, ""))
        : "";
    const websiteHref = item.websiteUrl ? escapeHtml(item.websiteUrl) : "https://www.gainable.ma";

    const profileUrl = item.profileUrl || `https://www.gainable.ma/pro/${item.slug}`;
    const activateUrl = `https://www.gainable.ma/auth/reset-password?email=${encodeURIComponent(item.email || "")}`;

    // Objet sobre, nominatif et institutionnel (zéro mot spam)
    const subject = `Gainable.ma — Votre vitrine professionnelle ${item.companyName} est en ligne`;

    const logoBlockHtml = item.logoUrl
        ? `
        <td width="86" valign="middle" style="padding-right:16px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:74px;height:74px;border-radius:10px;background-color:#ffffff;border:1px solid #e2e8f0;">
                <tr>
                    <td align="center" valign="middle" style="padding:6px;">
                        <img src="${escapeHtml(item.logoUrl)}" alt="${company}" width="62" style="max-width:62px;max-height:60px;width:auto;height:auto;display:block;margin:0 auto;border:0;" />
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
                                La plateforme des experts — Climatisation &amp; Génie Climatique au Maroc
                            </p>
                        </td>
                    </tr>

                    <!-- CORPS DU MESSAGE -->
                    <tr>
                        <td style="padding:32px 32px 28px 32px;font-size:15px;line-height:1.68;color:#334155;">
                            <p style="margin:0 0 16px 0;font-size:18px;font-weight:800;color:#1F2D3D;">
                                Bonjour l'équipe ${company},
                            </p>

                            <p style="margin:0 0 14px 0;">
                                À l'occasion du lancement de <strong><a href="https://www.gainable.ma" target="_blank" style="color:#1F2D3D;text-decoration:underline;">Gainable.ma</a></strong>, plateforme spécialisée dans la mise en relation directe en climatisation, pompe à chaleur et génie climatique au Maroc, nous avons souhaité intégrer votre entreprise parmi les <strong>50 premiers professionnels référencés</strong> dans le cadre de notre lancement.
                            </p>

                            <p style="margin:0 0 18px 0;font-weight:600;color:#1F2D3D;">
                                Votre vitrine professionnelle est dès à présent disponible sur notre plateforme :
                            </p>

                            <!-- APERÇU NOMINATIF DE LA VITRINE -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #D59B2B;border-radius:10px;margin:0 0 22px 0;">
                                <tr>
                                    <td style="padding:18px 20px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                ${logoBlockHtml}
                                                <td valign="middle">
                                                    <div style="font-size:16px;font-weight:800;color:#1F2D3D;margin-bottom:4px;">
                                                        ${company} — ${city}
                                                    </div>
                                                    ${websiteDisplay ? `<div style="font-size:13px;color:#475569;margin-bottom:2px;">🌐 Site web lié : <a href="${websiteHref}" target="_blank" style="color:#1F2D3D;font-weight:600;text-decoration:underline;">${websiteDisplay}</a></div>` : ""}
                                                    ${phone ? `<div style="font-size:13px;color:#475569;margin-bottom:6px;">📞 Contact direct : <strong>${phone}</strong></div>` : ""}
                                                    <div>
                                                        <a href="${escapeHtml(profileUrl)}" target="_blank" style="font-size:13px;font-weight:700;color:#B88622;text-decoration:underline;">
                                                            Consulter notre vitrine en ligne →
                                                        </a>
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- VIDÉO DE PRÉSENTATION -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="${VIDEO_URL_MA}" target="_blank" style="text-decoration:none;display:block;">
                                            <img src="${VIDEO_THUMB_MA}" alt="Découvrir Gainable.ma en vidéo" width="556" style="width:100%;max-width:556px;height:auto;border-radius:12px;border:2px solid #D59B2B;display:block;margin:0 auto;" />
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <!-- ACCÈS INTÉGRALEMENT OFFERT -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fffdf7;border:1px solid #f3d999;border-radius:10px;margin:0 0 22px 0;">
                                <tr>
                                    <td style="padding:18px 22px;">
                                        <p style="margin:0 0 8px 0;font-size:16px;font-weight:800;color:#1F2D3D;">
                                            Un accès professionnel intégralement offert
                                        </p>
                                        <p style="margin:0;font-size:14px;line-height:1.65;color:#334155;">
                                            En tant qu'entreprise sélectionnée pour notre lancement, vous bénéficiez <strong>gratuitement</strong> de l'ensemble des fonctionnalités de votre espace professionnel, <strong>sans engagement et sans carte bancaire</strong>.
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:0 0 10px 0;font-size:15px;font-weight:800;color:#1F2D3D;">
                                Vos avantages exclusifs :
                            </p>
                            <ul style="margin:0 0 20px 18px;padding:0;color:#334155;font-size:14.5px;line-height:1.7;">
                                <li style="margin-bottom:6px;">Publication de <strong>jusqu'à 120 articles web</strong> optimisés pour le référencement naturel.</li>
                                <li style="margin-bottom:6px;">Réception directe des <strong>demandes de devis et des appels clients, sans commission</strong>.</li>
                                <li style="margin-bottom:6px;">Mise en valeur de vos réalisations et de votre savoir-faire.</li>
                                <li style="margin-bottom:6px;">Visibilité auprès des particuliers et des professionnels de votre région.</li>
                                <li style="margin-bottom:4px;">Lien direct vers votre site internet et vos réseaux sociaux.</li>
                            </ul>

                            <p style="margin:0 0 22px 0;">
                                Nous vous invitons à personnaliser votre vitrine afin de présenter votre expertise et vos réalisations à nos visiteurs (connexion avec votre adresse <strong>${email}</strong>).
                            </p>

                            <!-- BOUTON PRINCIPAL -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="${escapeHtml(activateUrl)}" target="_blank" style="display:inline-block;background-color:#D59B2B;color:#ffffff;font-size:15px;font-weight:800;text-decoration:none;padding:14px 28px;border-radius:9px;">
                                            Activer mon espace professionnel
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:0 0 18px 0;">
                                Nous sommes heureux de vous compter parmi les premières entreprises référencées sur <strong>Gainable.ma</strong>.
                            </p>

                            <p style="margin:0;font-size:14.5px;color:#334155;">
                                Bien cordialement,<br /><br />
                                <strong style="color:#1F2D3D;">L'équipe Gainable.ma</strong><br />
                                <span style="color:#B88622;font-weight:600;">La plateforme des experts</span><br />
                                <a href="https://www.gainable.ma" target="_blank" style="color:#64748b;text-decoration:none;font-size:13px;">www.gainable.ma</a> • <a href="mailto:contact@gainable.fr" style="color:#64748b;text-decoration:none;font-size:13px;">contact@gainable.fr</a>
                            </p>
                        </td>
                    </tr>

                    <!-- MENTION LÉGALE TRANSPARENTE -->
                    <tr>
                        <td align="center" style="background-color:#f8fafc;padding:16px 26px;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.55;color:#64748b;">
                            Votre fiche a été créée à partir d'informations professionnelles accessibles au public. Vous pouvez demander gratuitement sa modification, sa suppression ou la désactivation des demandes de devis en nous contactant à <a href="mailto:contact@gainable.fr" style="color:#475569;text-decoration:underline;">contact@gainable.fr</a>.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

    const text = `Bonjour l'équipe ${item.companyName},

À l'occasion du lancement de Gainable.ma, plateforme spécialisée dans la mise en relation directe en climatisation, pompe à chaleur et génie climatique au Maroc, nous avons souhaité intégrer votre entreprise parmi les 50 premiers professionnels référencés dans le cadre de notre lancement.

Votre vitrine professionnelle est dès à présent disponible sur notre plateforme :
${profileUrl}

Découvrir Gainable.ma en vidéo :
${VIDEO_URL_MA}

Un accès professionnel intégralement offert
En tant qu'entreprise sélectionnée pour notre lancement, vous bénéficiez gratuitement de l'ensemble des fonctionnalités de votre espace professionnel, sans engagement et sans carte bancaire.

Vos avantages exclusifs :
- Publication de jusqu'à 120 articles web optimisés pour le référencement naturel.
- Réception directe des demandes de devis et des appels clients, sans commission.
- Mise en valeur de vos réalisations et de votre savoir-faire.
- Visibilité auprès des particuliers et des professionnels de votre région.
- Lien direct vers votre site internet et vos réseaux sociaux.

Nous vous invitons à personnaliser votre vitrine afin de présenter votre expertise et vos réalisations à nos visiteurs.

Activer mon espace professionnel : ${activateUrl}

Nous sommes heureux de vous compter parmi les premières entreprises référencées sur Gainable.ma.

Bien cordialement,

L'équipe Gainable.ma
La plateforme des experts

Votre fiche a été créée à partir d'informations professionnelles accessibles au public. Vous pouvez demander gratuitement sa modification, sa suppression ou la désactivation des demandes de devis en nous contactant (contact@gainable.fr).`;

    return { subject, html, text };
}

(async () => {
    const args = process.argv.slice(2);
    const sendNow = args.includes("--send-now");
    const scheduleArg = args.find((a) => a.startsWith("--schedule="))?.split("=")[1];
    const testEmailArg = args.find((a) => a.startsWith("--test="))?.split("=")[1];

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
        include: { user: true },
    });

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

    const senderFrom = useOutreachAccount
        ? "Gainable.ma <contact@gainable.eu>"
        : "Gainable.ma <contact@gainable.fr>";

    console.log(`📋 ${enrichedItems.length} entreprises marocaines chargées | Expéditeur: ${senderFrom}`);

    const sample =
        enrichedItems.find((x) => /zone fluide/i.test(x.companyName)) || enrichedItems[0];

    if (sample) {
        const sampleMail = buildSelectionEmail(sample);
        fs.mkdirSync(path.dirname(PREVIEW_HTML_PATH), { recursive: true });
        fs.writeFileSync(PREVIEW_HTML_PATH, sampleMail.html, "utf8");
        console.log(`👁️ Aperçu HTML enregistré : ${PREVIEW_HTML_PATH}`);
    }

    if (testEmailArg) {
        // Pour un envoi de test vers contact@gainable.fr (OVH), utiliser la clé/domaine gainable.fr évite le filtre anti-spoofing OVH (From externe + Reply-To interne)
        const isSelfGainableTest = testEmailArg.trim().toLowerCase().endsWith("@gainable.fr") && Boolean(process.env.RESEND_API_KEY);
        const testResend = isSelfGainableTest ? new Resend(process.env.RESEND_API_KEY) : resend;
        const testFrom = isSelfGainableTest ? "Gainable.ma <contact@gainable.fr>" : senderFrom;
        const mail = buildSelectionEmail(sample);
        const res = await testResend.emails.send({
            from: testFrom,
            replyTo: "contact@gainable.fr",
            to: [testEmailArg.trim()],
            subject: `Aperçu Maroc — ${mail.subject}`,
            html: mail.html,
            text: mail.text,
        });
        console.log(
            res.error
                ? `❌ Erreur envoi test : ${res.error.message}`
                : `✅ Email de TEST Maroc envoyé à ${testEmailArg} depuis ${testFrom} (Resend ID: ${res.data?.id})`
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
    let errorCount = 0;
    const outreachDomains = ["gainable.eu", "gainables.ch", "gainable.be"];
    const prefixes = ["contact", "reseau", "partenaires", "equipe"];

    for (let i = 0; i < enrichedItems.length; i++) {
        const item = enrichedItems[i];
        const em = (item.email || "").trim().toLowerCase();
        if (!em || em.endsWith("@gainable.ma") || em.endsWith("@gainable.fr")) continue;
        if (previousLog[em]?.status === "sent" || previousLog[em]?.status === "scheduled") continue;

        const mail = buildSelectionEmail(item);
        const chosenDomain = outreachDomains[i % outreachDomains.length];
        const chosenPrefix = prefixes[Math.floor(i / outreachDomains.length) % prefixes.length];
        const rotatingFrom = useOutreachAccount
            ? `Gainable.ma <${chosenPrefix}@${chosenDomain}>`
            : senderFrom;

        const payload = {
            from: rotatingFrom,
            replyTo: "contact@gainable.fr",
            to: [item.email.trim()],
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
        };
        if (scheduleArg) payload.scheduledAt = scheduleArg;

        const res = await resend.emails.send(payload);
        if (res.error) {
            errorCount++;
            console.error(`[${i + 1}/${enrichedItems.length}] ❌ ${item.email}: ${res.error.message}`);
            previousLog[em] = { status: "error", error: res.error.message, attemptedAt: new Date().toISOString() };
        } else {
            sentCount++;
            console.log(`[${i + 1}/${enrichedItems.length}] ✅ ${scheduleArg ? "Programmé" : "Envoyé"} -> ${item.email} (${item.companyName}) [${res.data?.id}]`);
            previousLog[em] = {
                status: scheduleArg ? "scheduled" : "sent",
                scheduledAt: scheduleArg || null,
                resendId: res.data?.id,
                from: rotatingFrom,
                companyName: item.companyName,
                profileUrl: item.profileUrl,
                timestamp: new Date().toISOString(),
            };
        }
        fs.mkdirSync(path.dirname(SEND_LOG_PATH), { recursive: true });
        fs.writeFileSync(SEND_LOG_PATH, JSON.stringify(previousLog, null, 2), "utf8");
        await sleep(1100);
    }

    console.log(`\n🎉 Terminé ! Envoyés/Programmés: ${sentCount} | Erreurs: ${errorCount}`);
    await prisma.$disconnect();
})();
