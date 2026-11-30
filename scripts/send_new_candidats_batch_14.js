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
    { firstName: "Seif", lastName: "Saada", email: "saifeddinesaada@gmail.com", phone: "+33 6 09 13 29 76" },
    { firstName: "Nicolas", lastName: "Pan", email: "nicolaspan.pro@gmail.com", phone: "06 99 86 94 06" },
    { firstName: "Antoine", lastName: "Hallynck", email: "hallynckantoine@gmail.com", phone: "06 88 41 17 45" },
    { firstName: "Philippe", lastName: "Sellier", email: "philippesellier345@gmail.com", phone: "06 58 71 58 73" },
    { firstName: "Astou", lastName: "Wagne", email: "services77@live.fr", phone: "07 51 89 77 77" },
    { firstName: "Jihene", lastName: "Kraiem", email: "kraiem.ji@gmail.com", phone: "" },
    { firstName: "Rym", lastName: "Marzouki", email: "marzoukiirym@gmail.com", phone: "+33651759868" },
    { firstName: "Estelle", lastName: "Debrand Pessa", email: "Debrandpessa.estelle@gmail.com", phone: "06.14.03.13.94" },
    { firstName: "Cédric", lastName: "Ickowski", email: "cedric.ickowski@gmail.com", phone: "0749709865" },
    { firstName: "", lastName: "Hubert", email: "Hubertassistante76@yahoo.com", phone: "07.60.35.35.12" },
    { firstName: "Yigit", lastName: "Kilinc", email: "yigit.kilinc.pro@gmail.com", phone: "06 28 76 91 59" },
    { firstName: "Abdoul", lastName: "Diallo", email: "abdouldiailadiallo@gmail.com", phone: "06 05 58 46 75" },
    { firstName: "Rokayya", lastName: "Beaulieu", email: "Beaulieu.rokayya@gmail.com", phone: "06-52-83-18-66" },
    { firstName: "Yannis", lastName: "Amielh", email: "yannisamielh@gmail.com", phone: "06 33 65 25 84" }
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

    const baseHtml = fs.readFileSync(htmlPath, 'utf-8');
    const baseTxt = fs.existsSync(txtPath) ? fs.readFileSync(txtPath, 'utf-8') : '';
    const subject = 'Confirmation de candidature — Consultant Commercial B2B Indépendant | Gainable.fr';

    console.log(`Starting personalized batch send for ${candidates.length} candidates...`);

    const results = [];
    let successCount = 0;
    let failureCount = 0;

    for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        const email = c.email.trim();
        const firstName = c.firstName.trim();
        const lastName = c.lastName.trim();

        console.log(`[${i + 1}/${candidates.length}] Sending to ${firstName || lastName} (${email})...`);

        // Personalized HTML
        let personalizedHtml = baseHtml;
        if (firstName) {
            personalizedHtml = personalizedHtml.replace(
                'Bonjour et merci pour votre candidature ! 👋',
                `Bonjour ${firstName} et merci pour votre candidature ! 👋`
            );
        }

        // Personalized Text
        let personalizedTxt = baseTxt;
        if (firstName) {
            personalizedTxt = personalizedTxt.replace(
                'Bonjour,',
                `Bonjour ${firstName},`
            );
        }

        try {
            const response = await resend.emails.send({
                from: 'Gainable Recrutement <contact@gainable.fr>',
                replyTo: 'contact@gainable.fr',
                to: email,
                subject: subject,
                html: personalizedHtml,
                text: personalizedTxt,
                headers: {
                    'List-Unsubscribe': '<https://www.gainable.fr/api/desinscription>',
                    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
                    'X-Entity-Ref-ID': `candidat-${Date.now()}`
                }
            });

            if (response.error) {
                console.error(`❌ Failed [${email}]:`, response.error);
                failureCount++;
                results.push({ ...c, status: 'error', error: response.error, timestamp: new Date().toISOString() });
            } else {
                console.log(`✅ Success [${email}] ID: ${response.data.id}`);
                successCount++;
                results.push({ ...c, status: 'success', resendId: response.data.id, timestamp: new Date().toISOString() });
            }
        } catch (err) {
            console.error(`❌ Exception [${email}]:`, err.message || err);
            failureCount++;
            results.push({ ...c, status: 'error', error: err.message || String(err), timestamp: new Date().toISOString() });
        }

        // Small delay to respect Resend rate limits
        await sleep(350);
    }

    console.log('\n========================================');
    console.log(`BATCH SEND COMPLETED: ${successCount} Successes, ${failureCount} Failures`);
    console.log('========================================\n');

    const logFile = path.join(process.cwd(), 'emails_marketing', 'candidats_batch_send_log_14.json');
    fs.writeFileSync(logFile, JSON.stringify(results, null, 2), 'utf-8');
    console.log(`Detailed log written to ${logFile}`);
}

main();
