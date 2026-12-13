const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env.local") });
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });
const { PrismaClient } = require("@prisma/client");
const { Resend } = require("resend");

const prisma = new PrismaClient();
const resend = new Resend(process.env.RESEND_API_KEY);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function cleanCompany(raw) {
    const t = (raw || "").trim();
    const m = t.match(/^(.+?)\s*\(\1\)$/i);
    return m ? m[1].trim() : t;
}

function firstName(prenom, nom) {
    const p = (prenom || "").trim();
    const n = (nom || "").trim();
    if (/^sebastienl$/i.test(p)) return "Sébastien";
    if (/^brisset$/i.test(p) && /gr[eé]gory/i.test(n)) return "Grégory";
    if (/^gharbi$/i.test(p) && /^mehdi$/i.test(n)) return "Mehdi";
    return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : "";
}

function buildMail({ email, company, contact, city, slug }) {
    const greeting = contact ? `Bonjour ${contact},` : "Bonjour,";
    const cityTxt = city ? ` sur ${city} et votre secteur` : " sur votre secteur";
    const profileUrl = `https://www.gainable.fr/pro/${slug}`;
    const loginUrl = "https://www.gainable.fr/auth/login?redirect=/dashboard";
    const articlesUrl = "https://www.gainable.fr/auth/login?redirect=/dashboard/articles";
    const subject = `Confirmation de votre inscription Gainable.fr – Finaliser la fiche ${company}`;

    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${subject}</title></head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f6f9;padding:28px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
<tr><td align="center" style="background-color:#ffffff;padding:24px 28px;border-bottom:3px solid #D59B2B;">
<a href="https://www.gainable.fr" target="_blank"><img src="https://www.gainable.fr/gainable-fr-logo-officiel-climatisation.png" alt="Gainable.fr" width="180" style="width:180px;height:auto;display:block;border:0;" /></a>
</td></tr>
<tr><td style="padding:34px 32px 28px 32px;font-size:15px;line-height:1.65;color:#334155;">
<p style="margin:0 0 16px 0;font-size:17px;font-weight:700;color:#1F2D3D;">${greeting}</p>
<p style="margin:0 0 16px 0;">Nous vous confirmons la bonne inscription et l'activation du compte Diagnostiqueur Immobilier de <strong>${company}</strong> sur <strong>Gainable.fr</strong>.</p>
<p style="margin:0 0 22px 0;">Votre fiche publique dédiée est d'ores et déjà en ligne (<a href="${profileUrl}" target="_blank" style="color:#1F2D3D;font-weight:600;text-decoration:underline;">consulter votre fiche</a>). Toutefois, <strong>une simple inscription ne suffit pas</strong> pour capter pleinement les demandes de particuliers et de professionnels${cityTxt} ni pour tirer tout le bénéfice SEO de votre référencement.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #1F2D3D;border-radius:8px;margin:0 0 20px 0;"><tr><td style="padding:20px 22px;">
<p style="margin:0 0 10px 0;font-size:16px;font-weight:700;color:#1F2D3D;">1. Complétez votre fiche pour rassurer vos clients et booster votre propre site web</p>
<ul style="margin:0;padding-left:18px;font-size:14px;color:#334155;">
<li style="margin-bottom:8px;"><strong>Votre logo et vos photos</strong> (interventions terrain, matériel de diagnostic, cabinet) : une fiche illustrée inspire immédiatement confiance et génère beaucoup plus de prises de contact directes.</li>
<li><strong>L'adresse de votre site web officiel</strong> : l'ajout de votre URL sur votre fiche Gainable.fr crée un <strong>backlink (lien retour qualifié)</strong> vers votre site internet, ce qui renforce directement l'autorité et le référencement Google de votre propre site.</li>
</ul></td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fffbeb;border:1px solid #fde68a;border-left:4px solid #D59B2B;border-radius:8px;margin:0 0 26px 0;"><tr><td style="padding:20px 22px;">
<p style="margin:0 0 8px 0;font-size:16px;font-weight:700;color:#1F2D3D;">2. Exploitez vos 120 articles SEO inclus avec l'Agent IA intégré</p>
<p style="margin:0;font-size:14px;color:#475569;">Votre compte inclut la publication de <strong>120 articles SEO sur l'année</strong> (jusqu'à 10 articles par mois). Grâce à <strong>l'Agent IA intégré</strong> dans votre tableau de bord, vous pouvez rédiger et publier en quelques clics des articles experts ciblés sur vos villes d'intervention (DPE, audit énergétique, obligations vente et location). Chaque article publié est rattaché à votre fiche et démultiplie votre visibilité locale sur Google ainsi que la puissance du lien vers votre site.</p>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;"><tr><td align="center">
<a href="${loginUrl}" target="_blank" style="background-color:#1F2D3D;color:#ffffff;padding:14px 28px;border-radius:8px;font-weight:700;font-size:15px;text-decoration:none;display:inline-block;">Accéder à mon Espace Pro et finaliser ma fiche</a>
</td></tr><tr><td align="center" style="padding-top:10px;font-size:12px;color:#64748b;">Identifiant : <strong>${email}</strong> • <a href="${articlesUrl}" target="_blank" style="color:#D59B2B;font-weight:600;text-decoration:underline;">Ouvrir l'outil Articles SEO IA</a></td></tr></table>
<p style="margin:24px 0 0 0;font-size:14px;color:#1F2D3D;">Bien cordialement,<br><strong>L'équipe Gainable.fr</strong><br><span style="color:#64748b;font-size:13px;"><a href="mailto:contact@gainable.fr" style="color:#D59B2B;text-decoration:none;">contact@gainable.fr</a></span></p>
</td></tr>
<tr><td style="background-color:#f8fafc;padding:16px 28px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #e2e8f0;">Cet e-mail vous est adressé suite à l'inscription professionnelle de ${company} sur www.gainable.fr. Contact : contact@gainable.fr</td></tr>
</table></td></tr></table></body></html>`;

    const text = `${greeting}\n\nNous vous confirmons la bonne inscription du compte Diagnostiqueur Immobilier de ${company} sur Gainable.fr (${profileUrl}).\n\nUne simple inscription ne suffit pas pour capter pleinement les demandes${cityTxt} :\n1. Ajoutez votre logo, vos photos et l'URL de votre site web officiel (génère un backlink SEO qui booste votre propre site sur Google).\n2. Exploitez vos 120 articles SEO/an (10/mois) rédigeables en quelques clics avec l'Agent IA intégré.\n\nConnexion Espace Pro (${email}) : ${loginUrl}\n\nBien cordialement,\nL'équipe Gainable.fr - contact@gainable.fr`;

    return { subject, html, text };
}

(async () => {
    const users = await prisma.user.findMany({
        where: {
            expert: { expert_type: "diagnostics_dpe" },
            NOT: [{ email: { contains: "brice", mode: "insensitive" } }],
        },
        include: { expert: true },
        orderBy: { created_at: "desc" },
    });

    console.log(`Envoi à ${users.length} diagnostiqueurs (Brice exclu)...`);
    for (const u of users) {
        if (!u.expert || /brice/i.test(`${u.email} ${u.expert.nom_entreprise} ${u.expert.representant_prenom}`)) continue;
        const mail = buildMail({
            email: u.email.trim(),
            company: cleanCompany(u.expert.nom_entreprise),
            contact: firstName(u.expert.representant_prenom, u.expert.representant_nom),
            city: u.expert.ville || "",
            slug: u.expert.slug,
        });
        const res = await resend.emails.send({
            from: "Gainable.fr <contact@gainable.fr>",
            replyTo: "contact@gainable.fr",
            to: [u.email.trim()],
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
        });
        console.log(res.error ? `❌ ${u.email}: ${res.error.message}` : `✅ ${u.email} (${res.data.id})`);
        await sleep(2500);
    }
    await prisma.$disconnect();
})();
