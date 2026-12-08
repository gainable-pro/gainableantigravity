import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { checkRateLimit } from '@/lib/rate-limit';
import { prisma } from '@/lib/prisma';

const AIR_G_ENERGIE_EXPERT_ID = 'b6fce27f-cff9-4db6-8348-b7e1052b1291';

const escapeHtml = (str: string | null | undefined) =>
    String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const ALLOWED_ATTACHMENT_EXT = new Set(['jpg', 'jpeg', 'png', 'webp', 'pdf']);
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: Request) {
    const limit = checkRateLimit(req, 'public-contact', 8, 10 * 60 * 1000);
    if (!limit.allowed) {
        return NextResponse.json(
            { error: 'Trop de messages envoyés. Veuillez patienter quelques minutes.' },
            { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
        );
    }

    try {
        const formData = await req.formData();

        // Optional honeypot check
        if (formData.get('honeypot') || formData.get('_robot')) {
            return NextResponse.json({ success: true });
        }

        // Extract fields
        const type = (formData.get('type') as string) || 'contact';
        const specificType = (formData.get('specificType') as string) || '';
        const civility = (formData.get('civility') as string) || '';
        const firstName = (formData.get('firstName') as string) || '';
        const lastName = (formData.get('lastName') as string) || '';
        const email = ((formData.get('email') as string) || '').trim();
        const phone = (formData.get('phone') as string) || '';
        const city = (formData.get('city') as string) || '';
        const zip = (formData.get('zip') as string) || '';
        const message = (formData.get('message') as string) || '';

        // File handling
        const file = formData.get('file') as File | null;

        // Validation simple
        if (!email || !email.includes('@') || !lastName || !message) {
            return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 });
        }

        const resendApiKey = process.env.RESEND_API_KEY;
        if (!resendApiKey) {
            console.warn('⚠️ RESEND_API_KEY missing');
            return NextResponse.json({ success: true, simulated: true });
        }

        const resend = new Resend(resendApiKey);

        // Prepare Safe Attachments
        const attachments = [];
        if (file && file.size > 0) {
            if (file.size > MAX_ATTACHMENT_BYTES) {
                return NextResponse.json({ error: 'Pièce jointe trop volumineuse (max 10 Mo).' }, { status: 413 });
            }
            const ext = file.name.split('.').pop()?.toLowerCase()?.replace(/[^a-z0-9]/g, '') || '';
            if (!ALLOWED_ATTACHMENT_EXT.has(ext)) {
                return NextResponse.json({ error: 'Format de pièce jointe non autorisé (JPG, PNG, WEBP ou PDF).' }, { status: 400 });
            }
            const buffer = Buffer.from(await file.arrayBuffer());
            attachments.push({
                filename: file.name.replace(/[^\w.\-]/g, '_').slice(0, 100),
                content: buffer,
            });
        }

        // Email Content Construction (sanitized against header & HTML injection)
        const cleanHeaderPart = (s: string) => s.replace(/[\r\n]+/g, ' ').trim().slice(0, 80);
        let subject = `[Nouveau Contact] ${cleanHeaderPart(type).toUpperCase()}`;
        if (specificType) subject += ` - ${cleanHeaderPart(specificType)}`;
        subject += ` - ${cleanHeaderPart(lastName)} ${cleanHeaderPart(firstName)}`;

        const htmlContent = `
            <h2>Nouvelle demande de contact via Gainable.fr</h2>
            <p><strong>Type de profil :</strong> ${escapeHtml(type)} ${specificType ? `(${escapeHtml(specificType)})` : ''}</p>
            
            <h3>Coordonnées</h3>
            <ul>
                <li><strong>Nom :</strong> ${escapeHtml(civility)} ${escapeHtml(lastName)} ${escapeHtml(firstName)}</li>
                <li><strong>Email :</strong> ${escapeHtml(email)}</li>
                <li><strong>Téléphone :</strong> ${escapeHtml(phone || 'Non renseigné')}</li>
                <li><strong>Localisation :</strong> ${escapeHtml(zip)} ${escapeHtml(city)}</li>
            </ul>

            <h3>Message</h3>
            <div style="background-color: #f5f5f5; padding: 15px; border-left: 4px solid #D59B2B; white-space: pre-wrap;">
                ${escapeHtml(message)}
            </div>

            <p style="font-size: 12px; color: #888;">Cet email a été envoyé depuis le formulaire de contact de gainable.fr</p>
        `;

        const { error } = await resend.emails.send({
            from: process.env.RESEND_FROM_EMAIL || 'Gainable Contact <contact@gainable.fr>',
            to: ['contact@gainable.fr', 'airgenergie@gmail.com'],
            replyTo: cleanHeaderPart(email),
            subject: subject,
            html: htmlContent,
            attachments: attachments,
        });

        if (error) {
            console.error('Resend API Error:', error);
            return NextResponse.json({ error: "Erreur lors de l'envoi de l'email" }, { status: 500 });
        }

        // Synchroniser également les demandes clients reçues par mail sur le compte AIR G ENERGIE
        const isProDemoBooking =
            type.toLowerCase() === 'professionnel' ||
            specificType.toLowerCase().includes('démo') ||
            specificType.toLowerCase().includes('demo');

        if (!isProDemoBooking) {
            try {
                const now = new Date();
                const cpMatch = String(zip || '').match(/\b(\d{5})\b/);
                await prisma.lead.create({
                    data: {
                        type: type || 'contact',
                        nom: lastName,
                        prenom: firstName || null,
                        email,
                        telephone: phone || 'Non renseigné',
                        code_postal: cpMatch ? cpMatch[1] : '13140',
                        ville: city || 'France',
                        status: 'new',
                        createdAt: now,
                        details: {
                            source: 'gainable_contact_mail',
                            sourceChannel: 'Gainable.fr • Formulaire Contact (Mail)',
                            projet: specificType || type || 'Contact par mail',
                            message,
                            civility: civility || undefined,
                        },
                        assignments: {
                            create: [
                                {
                                    expertId: AIR_G_ENERGIE_EXPERT_ID,
                                    sentAt: now,
                                    status: 'sent',
                                },
                            ],
                        },
                    },
                });
            } catch (syncErr) {
                console.warn('Contact -> AIR G ENERGIE Lead sync warning:', syncErr);
            }
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Contact API Critical Error:', error);
        return NextResponse.json({ error: 'Erreur serveur interne' }, { status: 500 });
    }
}
