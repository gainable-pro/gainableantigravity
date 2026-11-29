const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const envPath = path.join(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  const envConfig = dotenv.parse(fs.readFileSync(envPath));
  for (const k in envConfig) process.env[k] = envConfig[k];
}

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const all = await prisma.expert.findMany({
    select: { id: true, nom_entreprise: true, ville: true, pays: true, status: true, lat: true, lng: true }
  });
  console.log('Total experts in DB:', all.length);
  const ma = all.filter(e => {
    const p = (e.pays || '').toLowerCase();
    return p.includes('maroc') || p.includes('morocco') || p === 'ma';
  });
  console.log('Moroccan experts in DB:', ma.length);
  console.log(JSON.stringify(ma, null, 2));

  const french = all.filter(e => {
    const p = (e.pays || '').toLowerCase();
    return p.includes('france') || p === 'fr';
  });
  console.log('French experts in DB:', french.length);
}

main().catch(console.error).finally(() => prisma.$disconnect());
