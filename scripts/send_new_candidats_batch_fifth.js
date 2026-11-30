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
    { firstName: "Catherine", lastName: "Louis", email: "louiscatherine82@icloud.com", phone: "06 70 10 26 15" },
    { firstName: "Jérémy", lastName: "Sautereau", email: "jeremy.eka05@gmail.com", phone: "06 03 90 02 30" }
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
    console.log(`Starting Batch 5 sending for ${candidates.length} candidates using verified address: ${fromAddress}`);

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

        await sleep(600);
    }

    const logPath = path.join(process.cwd(), 'emails_marketing', 'candidats_batch_send_log_fifth.json');
    fs.writeFileSync(logPath, JSON.stringify(results, null, 2), 'utf8');
    console.log(`\nCompleted Batch 5! Log saved to ${logPath}`);
    console.log(`Success: ${results.filter(r => r.status === 'success').length}/${candidates.length}`);
}

main().catch(console.error);
