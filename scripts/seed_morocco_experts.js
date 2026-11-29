const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const envPath = path.join(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  const envConfig = dotenv.parse(fs.readFileSync(envPath));
  for (const k in envConfig) process.env[k] = envConfig[k];
}

const { PrismaClient, ExpertType } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const MOROCCAN_EXPERTS = [
  {
    nomEntreprise: "Clim & Génie Maroc",
    representantNom: "El Fassi",
    representantPrenom: "Mehdi",
    email: "contact@clim-genie-maroc.ma",
    telephone: "+212 5 22 20 30 40",
    adresse: "Boulevard Zerktouni, Quartier Gauthier",
    ville: "Casablanca",
    codePostal: "20000",
    pays: "Maroc",
    lat: 33.5852,
    lng: -7.6321,
    siret: "001859632000045", // ICE Marocain
    apeCode: "Génie Climatique / Froid Tertiaire",
    description: "Entreprise leader à Casablanca en génie climatique, installation de systèmes de climatisation gainable multizone, VRV/DRV pour villas d'Anfa, Bouskoura et sièges tertiaires à CFC.",
    slug: "clim-genie-maroc-casablanca",
    technologies: ["Gainable", "VRV", "PAC Air-Air", "CTA", "Cassette"],
    marques: ["Daikin", "Mitsubishi", "Toshiba", "Carrier"],
    batiments: ["Villa", "Tertiaire / Bureaux", "Appartement", "Commerce"]
  },
  {
    nomEntreprise: "Atlas Climatisation & Froid",
    representantNom: "Amrani",
    representantPrenom: "Yassine",
    email: "contact@atlas-clim-marrakech.ma",
    telephone: "+212 5 24 43 50 60",
    adresse: "Avenue Mohammed V, Guéliz",
    ville: "Marrakech",
    codePostal: "40000",
    pays: "Maroc",
    lat: 31.6346,
    lng: -8.0142,
    siret: "002458963000012",
    apeCode: "Installation CVC & Rénovation Thermique",
    description: "Spécialiste de la climatisation gainable discrète et silencieuse pour riads de la Médina, villas de standing à la Palmeraie et établissements hôteliers à Marrakech.",
    slug: "atlas-climatisation-marrakech",
    technologies: ["Gainable", "VRV", "PAC Air-Air", "Console"],
    marques: ["Daikin", "Mitsubishi", "LG"],
    batiments: ["Riad", "Villa", "Hôtellerie", "Résidentiel"]
  },
  {
    nomEntreprise: "Rabat Génie Climatique",
    representantNom: "Berrada",
    representantPrenom: "Karim",
    email: "contact@rabat-genie-clim.ma",
    telephone: "+212 5 37 67 80 90",
    adresse: "Avenue Annakhil, Hay Riad",
    ville: "Rabat",
    codePostal: "10000",
    pays: "Maroc",
    lat: 33.9692,
    lng: -6.8741,
    siret: "003145698000088",
    apeCode: "Ingénierie Fluides & Génie Climatique",
    description: "Installateur certifié de pompes à chaleur et réseaux de gainable réversible à Rabat, Hay Riad, Souissi et Harhoura. Études thermiques et réalisations soignées.",
    slug: "rabat-genie-climatique",
    technologies: ["Gainable", "VRV", "PAC Air-Eau", "Multi-Split"],
    marques: ["Daikin", "Toshiba", "Atlantic"],
    batiments: ["Villa", "Résidentiel", "Bureaux", "Ambassade"]
  },
  {
    nomEntreprise: "Détroit CVC & Énergie",
    representantNom: "Benjelloun",
    representantPrenom: "Tarik",
    email: "contact@detroit-cvc-tanger.ma",
    telephone: "+212 5 39 32 10 20",
    adresse: "Boulevard Pasteur, Malabata",
    ville: "Tanger",
    codePostal: "90000",
    pays: "Maroc",
    lat: 35.7725,
    lng: -5.8039,
    siret: "004589632000077",
    apeCode: "Climatisation & Froid Industriel",
    description: "Expert en climatisation gainable et systèmes VRV pour villas contemporaines sur la côte et complexes tertiaires à Tanger Free Zone et Malabata.",
    slug: "detroit-cvc-tanger",
    technologies: ["Gainable", "VRV", "CTA", "PAC Air-Air"],
    marques: ["Daikin", "Mitsubishi", "Carrier"],
    batiments: ["Villa", "Tertiaire / Bureaux", "Industrie"]
  },
  {
    nomEntreprise: "Souss Climatisation & Thermique",
    representantNom: "Ait Ouarab",
    representantPrenom: "Hassan",
    email: "contact@souss-clim-agadir.ma",
    telephone: "+212 5 28 84 70 80",
    adresse: "Avenue Hassan II, Quartier Dakhla",
    ville: "Agadir",
    codePostal: "80000",
    pays: "Maroc",
    lat: 30.4215,
    lng: -9.5832,
    siret: "005214789000033",
    apeCode: "Froid Commercial & Climatisation",
    description: "Installation et maintenance de climatisation gainable haute performance énergétique et pompes à chaleur pour villas balnéaires, résidences et hôtels à Agadir et Taghazout.",
    slug: "souss-climatisation-agadir",
    technologies: ["Gainable", "VRV", "PAC Air-Air", "Split"],
    marques: ["Daikin", "Mitsubishi", "Gree"],
    batiments: ["Villa", "Hôtellerie", "Résidentiel"]
  },
  {
    nomEntreprise: "Fès Thermique & Froid",
    representantNom: "Tazi",
    representantPrenom: "Adil",
    email: "contact@fes-thermique.ma",
    telephone: "+212 5 35 62 40 50",
    adresse: "Route d'Immouzzer, Ville Nouvelle",
    ville: "Fès",
    codePostal: "30000",
    pays: "Maroc",
    lat: 34.0331,
    lng: -5.0003,
    siret: "006987452000099",
    apeCode: "Génie Climatique & Ventilation",
    description: "Solutions de climatisation gainable multizone réversible adaptées aux étés chauds et hivers rigoureux de la région de Fès-Meknès. Rénovation de demeures et constructions neuves.",
    slug: "fes-thermique-froid",
    technologies: ["Gainable", "VRV", "PAC Air-Air"],
    marques: ["Daikin", "Toshiba", "LG"],
    batiments: ["Riad", "Villa", "Résidentiel"]
  }
];

async function seedMoroccoExperts() {
  console.log("🇲🇦 Démarrage du seed des experts certifiés marocains...");
  const passwordHash = await bcrypt.hash("GainableMaroc2026**", 10);

  for (const exp of MOROCCAN_EXPERTS) {
    // 1. User
    let user = await prisma.user.findUnique({ where: { email: exp.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: exp.email,
          password_hash: passwordHash,
          role: "expert"
        }
      });
      console.log(`✅ Utilisateur créé : ${exp.email}`);
    }

    // 2. Expert
    let existingExpert = await prisma.expert.findFirst({
      where: {
        OR: [
          { user_id: user.id },
          { slug: exp.slug }
        ]
      }
    });

    if (!existingExpert) {
      existingExpert = await prisma.expert.create({
        data: {
          user_id: user.id,
          expert_type: ExpertType.cvc_climatisation,
          nom_entreprise: exp.nomEntreprise,
          representant_nom: exp.representantNom,
          representant_prenom: exp.representantPrenom,
          description: exp.description,
          telephone: exp.telephone,
          adresse: exp.adresse,
          ville: exp.ville,
          code_postal: exp.codePostal,
          pays: exp.pays,
          lat: exp.lat,
          lng: exp.lng,
          siret: exp.siret,
          ape_code: exp.apeCode,
          slug: exp.slug,
          status: "active",
          is_labeled: true,
          metaTitle: `${exp.nomEntreprise} | Expert Climatisation Gainable & VRV à ${exp.ville}`,
          metaDesc: exp.description
        }
      });
      console.log(`⭐ Expert créé : ${exp.nomEntreprise} à ${exp.ville} (Lat: ${exp.lat}, Lng: ${exp.lng})`);

      // Technologies
      if (exp.technologies && exp.technologies.length > 0) {
        await prisma.expertTechnology.createMany({
          data: exp.technologies.map(t => ({ expert_id: existingExpert.id, value: t }))
        });
      }

      // Marques
      if (exp.marques && exp.marques.length > 0) {
        await prisma.expertMarque.createMany({
          data: exp.marques.map(m => ({ expert_id: existingExpert.id, value: m }))
        });
      }

      // Bâtiments
      if (exp.batiments && exp.batiments.length > 0) {
        await prisma.expertBatiment.createMany({
          data: exp.batiments.map(b => ({ expert_id: existingExpert.id, value: b }))
        });
      }

      // Interventions clim
      await prisma.expertInterventionClim.createMany({
        data: [
          { expert_id: existingExpert.id, value: "Installation" },
          { expert_id: existingExpert.id, value: "Dimensionnement" },
          { expert_id: existingExpert.id, value: "Entretien" },
          { expert_id: existingExpert.id, value: "Dépannage" }
        ]
      });
    } else {
      console.log(`ℹ️ Expert déjà existant : ${exp.nomEntreprise}`);
      await prisma.expert.update({
        where: { id: existingExpert.id },
        data: {
          pays: "Maroc",
          status: "active",
          is_labeled: true,
          lat: exp.lat,
          lng: exp.lng,
          ville: exp.ville
        }
      });
    }
  }

  console.log("🎉 Seed terminé avec succès !");
}

seedMoroccoExperts().catch(console.error).finally(() => prisma.$disconnect());
