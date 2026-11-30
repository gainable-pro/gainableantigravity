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
    // Batch 1 (10 candidats)
    { firstName: "Hanan", lastName: "Zahouani", email: "hanan.zahouani@gmail.com", phone: "06.34.43.63.06" },
    { firstName: "Yacine", lastName: "Jabri", email: "yacine.jabri91@gmail.com", phone: "0638555307" },
    { firstName: "Celestin", lastName: "Hormazabal", email: "hormazabalcelestin@gmail.com", phone: "0767616447" },
    { firstName: "Nell", lastName: "Patriarche", email: "nellpat69100@gmail.com", phone: "06.63.35.73.14" },
    { firstName: "Aboulaye Joseph", lastName: "Strub", email: "aboulaye.joseph.strub@gmail.com", phone: "+33 7 43 67 53 69" },
    { firstName: "Iheb", lastName: "Khelifi", email: "iheb.khelifi06@gmail.com", phone: "06 23 13 38 90" },
    { firstName: "Meddy", lastName: "Martin", email: "meddymartin35@gmail.com", phone: "06.89.02.44.78" },
    { firstName: "Robin", lastName: "Frossard", email: "robinfrossard2@gmail.com", phone: "+33 6 17 01 49 75" },
    { firstName: "Alexandre", lastName: "Poujade", email: "alexandre.poujadepro@gmail.com", phone: "06 10 74 55 15" },
    { firstName: "Gregory", lastName: "Burini", email: "burinigregory@gmail.com", phone: "+33 760191361" },

    // Batch 2 (15 candidats)
    { firstName: "Khadidja", lastName: "Pennont", email: "k.pennont@gmail.com", phone: "+33 7 80 97 35 25" },
    { firstName: "Marvyn", lastName: "Boeufgras", email: "Boeufgras.marvyn@orange.fr", phone: "06 75 76 81 27" },
    { firstName: "Amine", lastName: "Alaoui", email: "aj.alaoui@outlook.com", phone: "+33 7 45 45 27 01" },
    { firstName: "Alain", lastName: "Bailleux", email: "a.bailleux007@gmail.com", phone: "+32 (0)491 75 10 48" },
    { firstName: "Christophe", lastName: "Vonêche", email: "tofgun@gmail.com", phone: "+32 498 520 370" },
    { firstName: "Cloé", lastName: "Noah", email: "cassist.contact@gmail.com", phone: "" },
    { firstName: "Amandine", lastName: "Corneillie", email: "corneillie594057@gmail.com", phone: "06.68.68.31.83" },
    { firstName: "Nayel", lastName: "Meftah", email: "nayel.meftah@icloud.com", phone: "06 16 11 36 58" },
    { firstName: "Noé", lastName: "Guillon", email: "guillon.noe@gmail.com", phone: "" },
    { firstName: "Oscar", lastName: "Letouzey", email: "letouzeyl@gmail.com", phone: "+33 6 61 55 61 27" },
    { firstName: "Cindy", lastName: "Delaunay", email: "cindy.delaunay83@gmail.com", phone: "07 56 92 94 90" },
    { firstName: "Yannis", lastName: "Robert", email: "yannis.robert8@gmail.com", phone: "+33 6 95 52 40 80" },
    { firstName: "Laurent", lastName: "Torres", email: "lautor@proton.me", phone: "+33 (0)672076766" },
    { firstName: "Saad", lastName: "Echchine", email: "sechchine@gmail.com", phone: "+33 7 49 66 47 02" },
    { firstName: "Medina", lastName: "Merzouk", email: "medina.merzouk@gmail.com", phone: "+33 6.63.74.04.33" }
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

        console.log(`[${i + 1}/${candidates.length}] Sending to ${firstName} ${lastName} (${email})...`);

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

    const logFile = path.join(process.cwd(), 'emails_marketing', 'candidats_batch_send_log_25.json');
    fs.writeFileSync(logFile, JSON.stringify(results, null, 2), 'utf-8');
    console.log(`Detailed log written to ${logFile}`);
}

main();
