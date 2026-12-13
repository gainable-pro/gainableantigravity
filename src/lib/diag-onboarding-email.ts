export interface DiagOnboardingRecipient {
    email: string;
    companyName: string;
    contactName: string;
    city: string;
    slug: string;
    hasLogo: boolean;
    hasWebsite: boolean;
    photosCount: number;
    articlesCount: number;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export function cleanCompanyDisplayName(rawName: string): string {
    const trimmed = (rawName || "").trim();
    // Clean duplicated "FOO (FOO)" patterns from INSEE/SIRET auto-fill
    const dupMatch = trimmed.match(/^(.+?)\s*\(\1\)$/i);
    return dupMatch ? dupMatch[1].trim() : trimmed;
}

export function buildDiagOnboardingEmail(recipient: DiagOnboardingRecipient): {
    subject: string;
    html: string;
    text: string;
} {
    const cleanCompany = cleanCompanyDisplayName(recipient.companyName);
    const greetingName = recipient.contactName ? `Bonjour ${recipient.contactName},` : "Bonjour,";
    const cityLabel = recipient.city ? ` sur ${recipient.city} et votre secteur` : " sur votre secteur";
    const profileUrl = `https://www.gainable.fr/pro/${recipient.slug}`;
    const loginUrl = "https://www.gainable.fr/auth/login?redirect=/dashboard";
    const articlesUrl = "https://www.gainable.fr/auth/login?redirect=/dashboard/articles";

    // Sober, personalized transactional subject line (zero spam words, zero ALL CAPS, zero emojis, zero exclamation marks)
    const subject = `Confirmation de votre inscription Gainable.fr – Finaliser la fiche ${cleanCompany}`;

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1f2d3d; -webkit-text-size-adjust: 100%;">
    <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; font-size: 1px; line-height: 1px;">
        Votre inscription sur Gainable.fr est bien confirmée. Complétez votre logo, vos photos, votre site web (backlink SEO) et vos 120 articles IA inclus.
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f6f9; padding: 28px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0;">
                    
                    <!-- Header -->
                    <tr>
                        <td align="center" style="background-color: #ffffff; padding: 24px 28px; border-bottom: 3px solid #D59B2B;">
                            <a href="https://www.gainable.fr" target="_blank" style="text-decoration: none;">
                                <img src="https://www.gainable.fr/gainable-fr-logo-officiel-climatisation.png" alt="Gainable.fr" width="180" style="width: 180px; max-width: 180px; height: auto; display: block; border: 0;" />
                            </a>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding: 34px 32px 28px 32px; font-size: 15px; line-height: 1.65; color: #334155;">
                            <p style="margin: 0 0 16px 0; font-size: 17px; font-weight: 700; color: #1F2D3D;">
                                ${escapeHtml(greetingName)}
                            </p>

                            <p style="margin: 0 0 16px 0;">
                                Nous vous confirmons la bonne inscription et l'activation du compte Diagnostiqueur Immobilier de <strong>${escapeHtml(cleanCompany)}</strong> sur <strong>Gainable.fr</strong>.
                            </p>

                            <p style="margin: 0 0 22px 0;">
                                Votre fiche publique dédiée est d'ores et déjà en ligne (<a href="${profileUrl}" target="_blank" style="color: #1F2D3D; font-weight: 600; text-decoration: underline;">consulter votre fiche</a>). Toutefois, <strong>une simple inscription ne suffit pas</strong> pour capter pleinement les demandes de particuliers et de professionnels${escapeHtml(cityLabel)} ni pour tirer tout le bénéfice SEO de votre référencement.
                            </p>

                            <!-- Highlight Box 1: Profile Completion & Backlink -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #1F2D3D; border-radius: 8px; margin: 0 0 20px 0;">
                                <tr>
                                    <td style="padding: 20px 22px;">
                                        <p style="margin: 0 0 10px 0; font-size: 16px; font-weight: 700; color: #1F2D3D;">
                                            1. Complétez votre fiche pour rassurer vos clients et booster votre propre site web
                                        </p>
                                        <p style="margin: 0 0 12px 0; font-size: 14px; color: #475569;">
                                            Depuis votre Espace Pro, prenez quelques minutes pour ajouter ces 3 éléments essentiels :
                                        </p>
                                        <ul style="margin: 0; padding-left: 18px; font-size: 14px; color: #334155;">
                                            <li style="margin-bottom: 8px;">
                                                <strong>Votre logo et vos photos</strong> (interventions terrain, matériel de diagnostic, cabinet) : une fiche illustrée inspire immédiatement confiance et génère beaucoup plus de prises de contact directes.
                                            </li>
                                            <li style="margin-bottom: 0;">
                                                <strong>L'adresse de votre site web officiel</strong> : l'ajout de votre URL sur votre fiche Gainable.fr crée un <strong>backlink (lien retour qualifié)</strong> vers votre site internet, ce qui renforce directement l'autorité et le référencement Google de votre propre site.
                                            </li>
                                        </ul>
                                    </td>
                                </tr>
                            </table>

                            <!-- Highlight Box 2: 120 AI SEO Articles -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #D59B2B; border-radius: 8px; margin: 0 0 26px 0;">
                                <tr>
                                    <td style="padding: 20px 22px;">
                                        <p style="margin: 0 0 8px 0; font-size: 16px; font-weight: 700; color: #1F2D3D;">
                                            2. Exploitez vos 120 articles SEO inclus avec l'Agent IA intégré
                                        </p>
                                        <p style="margin: 0; font-size: 14px; color: #475569;">
                                            Votre compte inclut la publication de <strong>120 articles SEO sur l'année</strong> (jusqu'à 10 articles par mois). Grâce à <strong>l'Agent IA intégré</strong> dans votre tableau de bord, vous pouvez rédiger et publier en quelques clics des articles experts ciblés sur vos villes d'intervention (DPE, audit énergétique, obligations vente et location). Chaque article publié est rattaché à votre fiche et démultiplie votre visibilité locale sur Google ainsi que la puissance du lien vers votre site.
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <!-- CTA Button -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="${loginUrl}" target="_blank" style="background-color: #1F2D3D; color: #ffffff; padding: 14px 28px; border-radius: 8px; font-weight: 700; font-size: 15px; text-decoration: none; display: inline-block;">
                                            Accéder à mon Espace Pro et finaliser ma fiche
                                        </a>
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding-top: 10px; font-size: 12px; color: #64748b;">
                                        Identifiant de connexion : <strong>${escapeHtml(recipient.email)}</strong>
                                        &nbsp;•&nbsp;
                                        <a href="${articlesUrl}" target="_blank" style="color: #D59B2B; font-weight: 600; text-decoration: underline;">Ouvrir l'outil Articles SEO IA</a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569;">
                                Si vous avez oublié votre mot de passe, vous pouvez le réinitialiser en un clic depuis la page de connexion, ou répondre directement à cet e-mail si vous souhaitez que notre équipe vous accompagne dans la mise en valeur de votre fiche.
                            </p>

                            <p style="margin: 24px 0 0 0; font-size: 14px; color: #1F2D3D;">
                                Bien cordialement,<br>
                                <strong>L'équipe Gainable.fr</strong><br>
                                <span style="color: #64748b; font-size: 13px;">Accompagnement Partenaires – <a href="mailto:contact@gainable.fr" style="color: #D59B2B; text-decoration: none;">contact@gainable.fr</a></span>
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 18px 28px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; line-height: 1.5;">
                            <p style="margin: 0 0 4px 0;">
                                Cet e-mail vous est adressé suite à l'inscription professionnelle de ${escapeHtml(cleanCompany)} sur <a href="https://www.gainable.fr" style="color: #64748b; text-decoration: underline;">www.gainable.fr</a>.
                            </p>
                            <p style="margin: 0;">
                                Pour toute question ou assistance sur votre compte : <a href="mailto:contact@gainable.fr" style="color: #64748b; text-decoration: underline;">contact@gainable.fr</a>
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

    const text = `${greetingName}

Nous vous confirmons la bonne inscription et l'activation du compte Diagnostiqueur Immobilier de ${cleanCompany} sur Gainable.fr.

Votre fiche publique dédiée est en ligne : ${profileUrl}

Toutefois, une simple inscription ne suffit pas pour capter pleinement les demandes de particuliers et de professionnels${cityLabel} ni pour tirer tout le bénéfice SEO de votre référencement.

1. COMPLÉTEZ VOTRE FICHE POUR RASSURER VOS CLIENTS ET BOOSTER VOTRE PROPRE SITE WEB
Depuis votre Espace Pro, prenez quelques minutes pour ajouter ces éléments essentiels :
- Votre logo et vos photos (interventions terrain, matériel de diagnostic, cabinet) : une fiche illustrée inspire confiance et génère davantage de contacts directs.
- L'adresse de votre site web officiel : l'ajout de votre URL sur votre fiche Gainable.fr crée un backlink (lien retour qualifié) vers votre site internet, ce qui renforce directement l'autorité et le référencement Google de votre propre site.

2. EXPLOITEZ VOS 120 ARTICLES SEO INCLUS AVEC L'AGENT IA INTÉGRÉ
Votre compte inclut la publication de 120 articles SEO sur l'année (jusqu'à 10 articles par mois). Grâce à l'Agent IA intégré dans votre tableau de bord, vous pouvez rédiger et publier en quelques clics des articles ciblés sur vos villes d'intervention (DPE, audit énergétique, obligations vente et location). Chaque article publié renforce votre visibilité locale sur Google ainsi que la puissance du lien vers votre site.

Accéder à votre Espace Pro (identifiant : ${recipient.email}) :
${loginUrl}

Si vous avez besoin d'aide pour compléter votre fiche, il vous suffit de répondre directement à cet e-mail (contact@gainable.fr).

Bien cordialement,
L'équipe Gainable.fr
https://www.gainable.fr`;

    return { subject, html, text };
}
