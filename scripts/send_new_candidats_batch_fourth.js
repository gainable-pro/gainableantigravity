const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const { Resend } = require('resend');

// Load environment variables
const envFiles = ['.env.development.local', '.env.local', '.env.development', '.env'];
envFiles.forEach(file => {
    const filePath = path.resolve(process.cwd(), file);
    if (fs.existsSync(filePath)) {
        dotenv.config({ path: filePath });
    }
});

const apiKey = process.env.RESEND_API_KEY;
if (!apiKey) {
    console.error('CRITICAL: RESEND_API_KEY missing.');
    process.exit(1);
}

const resend = new Resend(apiKey);

const candidates = [
    { firstName: "Florence", lastName: "Chrétien Bournonville", email: "florence.bournonville@gmail.com", phone: "06 50 41 21 74" },
    { firstName: "Farzad", lastName: "Ghasemzadeh", email: "Farzad.ghsmzd@gmail.com", phone: "+33 6 65 96 85 31" },
    { firstName: "Soraya", lastName: "Benahmed", email: "caprisarah25@gmail.com", phone: "+34 613 336 031" },
    { firstName: "Saman", lastName: "Rabii-Langroudi", email: "samanrabii@aol.com", phone: "06 72 87 56 65" },
    { firstName: "Makhlouf", lastName: "Yalaoui", email: "Makyalaoui59@gmail.com", phone: "07.67.79.00.65" },
    { firstName: "Hugo", lastName: "", email: "hugoemploi@protonmail.com", phone: "Sur demande" },
    { firstName: "Basma", lastName: "Ouaddi", email: "basmaouaddi95@gmail.com", phone: "06 65 60 78 27" },
    { firstName: "Pascal", lastName: "Maria", email: "pascal33520@gmail.com", phone: "" },
    { firstName: "Sofiane", lastName: "Bensaada", email: "sofiane.bensaada@gmail.com", phone: "+33 7 61 82 91 03" },
    { firstName: "Fanilontsoa", lastName: "Andriamparany", email: "ffanilo1526@gmail.com", phone: "(+261) 34 04 159 34" },
    { firstName: "Diane", lastName: "de Villedon", email: "dianedenaide@gmail.com", phone: "+33 7 49 81 49 65" }
];

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
    const htmlPath = path.join(process.cwd(), 'emails_marketing', 'email_candidats_commercial.html');
    const txtPath = path.join(process.cwd(), 'emails_marketing', 'email_candidats_commercial.txt');

    if (!fs.existsSync(htmlPath)) {
        console.error(`HTML file not found at ${htmlPath}`);
        process.exit(1);
    }

    const templateHtml = fs.readFileSync(htmlPath, 'utf8');
    const templateTxt = fs.existsSync(txtPath) ? fs.readFileSync(txtPath, 'utf8') : '';

    const results = [];
    const fromAddress = 'Gainable Recrutement <contact@gainable.fr>';
    console.log(`Starting Batch 4 sending for ${candidates.length} candidates using verified address: ${fromAddress}`);

    for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        const greetingName = c.firstName ? ` ${c.firstName}` : '';

        // Personalize templates
        const personalizedHtml = templateHtml
            .replace(/Bonjour [A-Za-zÀ-ÿ]+,/g, `Bonjour${greetingName},`)
            .replace(/Bonjour,/g, `Bonjour${greetingName},`);

        const personalizedTxt = templateTxt
            .replace(/Bonjour [A-Za-zÀ-ÿ]+,/g, `Bonjour${greetingName},`)
            .replace(/Bonjour,/g, `Bonjour${greetingName},`);

        console.log(`[${i + 1}/${candidates.length}] Sending to ${c.firstName} ${c.lastName} (${c.email})...`);

        try {
            const { data, error } = await resend.emails.send({
                from: fromAddress,
                to: c.email,
                replyTo: 'contact@gainable.fr',
                subject: 'Confirmation de réception de votre candidature – Gainable.fr',
                html: personalizedHtml,
                text: personalizedTxt,
                headers: {
                    'List-Unsubscribe': '<https://www.gainable.fr/api/desinscription>',
                    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
                }
            });

            if (error) {
                console.error(`❌ FAILED for ${c.email}:`, error);
                results.push({
                    name: `${c.firstName} ${c.lastName}`.trim(),
                    email: c.email,
                    phone: c.phone,
                    status: 'error',
                    error: error
                });
            } else {
                console.log(`✅ SUCCESS for ${c.email} (ID: ${data.id})`);
                results.push({
                    name: `${c.firstName} ${c.lastName}`.trim(),
                    email: c.email,
                    phone: c.phone,
                    status: 'success',
                    id: data.id,
                    sentAt: new Date().toISOString()
                });
            }
        } catch (err) {
            console.error(`❌ EXCEPTION for ${c.email}:`, err.message);
            results.push({
                name: `${c.firstName} ${c.lastName}`.trim(),
                email: c.email,
                phone: c.phone,
                status: 'exception',
                error: err.message
            });
        }

        // 600ms throttle to prevent burst rate limit
        await sleep(600);
    }

    const logPath = path.join(process.cwd(), 'emails_marketing', 'candidats_batch_send_log_fourth.json');
    fs.writeFileSync(logPath, JSON.stringify(results, null, 2), 'utf8');
    console.log(`\nCompleted Batch 4! Log saved to ${logPath}`);
    console.log(`Success: ${results.filter(r => r.status === 'success').length}/${candidates.length}`);
}

main().catch(console.error);
