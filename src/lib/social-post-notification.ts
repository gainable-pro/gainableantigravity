import { sendEmail } from "@/lib/email";

export type SocialBrandKey = "GAINABLE" | "AIRGENERGIE";

export interface SocialPostNotificationInput {
    brand: SocialBrandKey;
    ok: boolean;
    postId: string;
    title: string;
    caption: string;
    imageUrl?: string | null;
    mediaType: "image" | "video";
    scheduledAt: Date;
    remainingPending: number;
    errorDetail?: string;
}

const BRAND_CONFIG: Record<
    SocialBrandKey,
    {
        displayName: string;
        headerBg: string;
        accentColor: string;
        logoUrl: string;
        linkedinPageUrl: string;
        facebookPageUrl: string;
        makeScenarioUrl: string;
        fromHeader: string;
    }
> = {
    GAINABLE: {
        displayName: "Gainable.fr",
        headerBg: "#1F2D3D",
        accentColor: "#D59B2B",
        logoUrl: "https://www.gainable.fr/gainable-fr-logo-officiel-climatisation.png",
        linkedinPageUrl: "https://www.linkedin.com/company/gainable-fr/posts/?feedView=all",
        facebookPageUrl: "https://www.facebook.com/293866137145910",
        makeScenarioUrl: "https://eu2.make.com/2804609/scenarios/10404420",
        fromHeader: "Gainable.fr Social <contact@gainable.fr>",
    },
    AIRGENERGIE: {
        displayName: "AIR G ÉNERGIE",
        headerBg: "#0F172A",
        accentColor: "#0091DA",
        logoUrl: "https://www.airgenergie.fr/logo.png",
        linkedinPageUrl: "https://www.linkedin.com/company/82019019/posts/?feedView=all",
        facebookPageUrl: "https://www.facebook.com/109199685047705",
        makeScenarioUrl: "https://eu2.make.com/2804609/scenarios/10404927",
        fromHeader: "AIR G ÉNERGIE Social <contact@gainable.fr>",
    },
};

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function formatParisDateTime(date: Date): string {
    try {
        return new Intl.DateTimeFormat("fr-FR", {
            timeZone: "Europe/Paris",
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(date);
    } catch {
        return date.toISOString();
    }
}

export async function sendSocialPostNotificationEmail(
    input: SocialPostNotificationInput
): Promise<{ success: boolean; error?: string }> {
    const recipient = process.env.SOCIAL_NOTIFICATION_EMAIL?.trim() || "airgenergie@gmail.com";
    const cfg = BRAND_CONFIG[input.brand];
    const shortTitle = input.title.length > 68 ? `${input.title.slice(0, 65).trim()}...` : input.title;
    const mediaLabel = input.mediaType === "video" ? "Vidéo MP4" : "Photo HD";
    const nowParis = formatParisDateTime(new Date());
    const scheduledParis = formatParisDateTime(input.scheduledAt);

    const subject = input.ok
        ? `✅ [${cfg.displayName}] Post publié (LinkedIn & Facebook) — ${shortTitle}`
        : `⚠️ [${cfg.displayName}] PROBLÈME publication LinkedIn / Facebook — ${shortTitle}`;

    const statusBannerHtml = input.ok
        ? `<div style="background-color:#ECFDF5;border:1px solid #A7F3D0;border-left:5px solid #059669;border-radius:8px;padding:16px 18px;margin:0 0 22px 0;">
            <p style="margin:0 0 4px 0;font-size:15px;font-weight:700;color:#065F46;">
                ✅ Publication confirmée sur LinkedIn et Facebook (${escapeHtml(cfg.displayName)})
            </p>
            <p style="margin:0;font-size:13px;color:#047857;">
                Le scénario Make a exécuté la diffusion sans erreur sur les deux Pages officielles.
            </p>
        </div>`
        : `<div style="background-color:#FEF2F2;border:1px solid #FECACA;border-left:5px solid #DC2626;border-radius:8px;padding:16px 18px;margin:0 0 22px 0;">
            <p style="margin:0 0 6px 0;font-size:15px;font-weight:700;color:#991B1B;">
                ⚠️ Une anomalie a été détectée lors de la publication (${escapeHtml(cfg.displayName)})
            </p>
            <p style="margin:0;font-size:13px;color:#B91C1C;font-family:monospace;word-break:break-word;">
                ${escapeHtml(input.errorDetail || "Erreur Make ou connexion expirée.")}
            </p>
        </div>`;

    const mediaPreviewHtml = input.imageUrl
        ? input.mediaType === "video"
            ? `<div style="margin:0 0 22px 0;padding:16px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;text-align:center;">
                <p style="margin:0 0 10px 0;font-size:13px;color:#475569;font-weight:600;">🎬 Fichier vidéo associé :</p>
                <a href="${escapeHtml(input.imageUrl)}" target="_blank" style="display:inline-block;background-color:${cfg.accentColor};color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:700;font-size:13px;">
                    Ouvrir la vidéo MP4
                </a>
            </div>`
            : `<div style="margin:0 0 22px 0;text-align:center;">
                <a href="${escapeHtml(input.imageUrl)}" target="_blank" style="text-decoration:none;">
                    <img src="${escapeHtml(input.imageUrl)}" alt="${escapeHtml(cfg.displayName)}" style="width:100%;max-width:460px;height:auto;border-radius:10px;border:1px solid #E2E8F0;display:block;margin:0 auto;" />
                </a>
            </div>`
        : "";

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F1F5F9;padding:24px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E2E8F0;">
                    <!-- Topbar -->
                    <tr>
                        <td style="background-color:${cfg.headerBg};padding:12px 24px;color:#FFFFFF;font-size:12px;font-weight:600;">
                            Rapport automatique Réseaux Sociaux • ${escapeHtml(cfg.displayName)}
                        </td>
                    </tr>
                    <!-- Logo Header -->
                    <tr>
                        <td align="center" style="background-color:#FFFFFF;padding:20px 24px;border-bottom:4px solid ${cfg.accentColor};">
                            <img src="${cfg.logoUrl}" alt="${escapeHtml(cfg.displayName)}" style="max-height:48px;width:auto;display:block;border:0;" />
                        </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                        <td style="padding:26px 26px 22px 26px;">
                            ${statusBannerHtml}

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;margin:0 0 22px 0;font-size:13px;color:#334155;">
                                <tr>
                                    <td style="padding:14px 16px;">
                                        <p style="margin:0 0 6px 0;"><strong>Marque :</strong> ${escapeHtml(cfg.displayName)}</p>
                                        <p style="margin:0 0 6px 0;"><strong>Exécuté le :</strong> ${escapeHtml(nowParis)}</p>
                                        <p style="margin:0 0 6px 0;"><strong>Créneau prévu :</strong> ${escapeHtml(scheduledParis)}</p>
                                        <p style="margin:0 0 6px 0;"><strong>Format :</strong> ${escapeHtml(mediaLabel)} &nbsp;•&nbsp; <strong>ID :</strong> <code>${escapeHtml(input.postId)}</code></p>
                                        <p style="margin:0;"><strong>File d'attente restante :</strong> ${input.remainingPending} publication(s) programmée(s)</p>
                                    </td>
                                </tr>
                            </table>

                            ${mediaPreviewHtml}

                            <p style="margin:0 0 8px 0;font-size:13px;font-weight:700;color:#0F172A;text-transform:uppercase;letter-spacing:0.4px;">
                                Texte du post :
                            </p>
                            <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:16px;font-size:14px;line-height:1.6;color:#1E293B;white-space:pre-wrap;margin:0 0 24px 0;">${escapeHtml(input.caption)}</div>

                            <!-- Quick verification links -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-bottom:10px;">
                                        <a href="${cfg.linkedinPageUrl}" target="_blank" style="display:inline-block;background-color:#0A66C2;color:#FFFFFF;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:700;font-size:13px;margin:4px;">
                                            Vérifier la Page LinkedIn
                                        </a>
                                        <a href="${cfg.facebookPageUrl}" target="_blank" style="display:inline-block;background-color:#1877F2;color:#FFFFFF;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:700;font-size:13px;margin:4px;">
                                            Vérifier la Page Facebook
                                        </a>
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center">
                                        <a href="${cfg.makeScenarioUrl}" target="_blank" style="font-size:12px;color:#64748B;text-decoration:underline;">
                                            Ouvrir l'historique du scénario Make (${escapeHtml(cfg.displayName)})
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

    const text = [
        `${input.ok ? "✅ PUBLICATION CONFIRMÉE" : "⚠️ PROBLÈME DE PUBLICATION"} — ${cfg.displayName}`,
        `Date : ${nowParis}`,
        `Format : ${mediaLabel} (ID: ${input.postId})`,
        `File restante : ${input.remainingPending} post(s)`,
        input.errorDetail ? `Erreur : ${input.errorDetail}` : "",
        input.imageUrl ? `Média : ${input.imageUrl}` : "",
        "",
        "--- TEXTE DU POST ---",
        input.caption,
        "---------------------",
        "",
        `Page LinkedIn : ${cfg.linkedinPageUrl}`,
        `Page Facebook : ${cfg.facebookPageUrl}`,
        `Scénario Make : ${cfg.makeScenarioUrl}`,
    ]
        .filter(Boolean)
        .join("\n");

    const res = await sendEmail({
        to: recipient,
        subject,
        html,
        text,
        forceFrom: cfg.fromHeader,
    });

    return { success: Boolean(res?.success), error: res?.error ? String(res.error) : undefined };
}
