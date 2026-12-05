/**
 * Synchronise les éventuelles fiches/emails manquants de apify_9_countries_master.jsonl
 * vers AiSalesCompany (ZÉRO fusion avec CvcCompanyBase) et enrichit systématiquement
 * le champ departmentOrRegion (Région / Province / État / Land / Canton) pour les 11 pays
 * afin que le filtre Pays -> Région -> Ville fonctionne à 100% pour les commerciaux.
 */
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env.local") });
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Mapping Départements FR -> Régions officielles
const FR_DEPT_TO_REGION = {
  "75": "Île-de-France", "77": "Île-de-France", "78": "Île-de-France", "91": "Île-de-France",
  "92": "Île-de-France", "93": "Île-de-France", "94": "Île-de-France", "95": "Île-de-France",
  "04": "Provence-Alpes-Côte d'Azur", "05": "Provence-Alpes-Côte d'Azur", "06": "Provence-Alpes-Côte d'Azur",
  "13": "Provence-Alpes-Côte d'Azur", "83": "Provence-Alpes-Côte d'Azur", "84": "Provence-Alpes-Côte d'Azur",
  "01": "Auvergne-Rhône-Alpes", "03": "Auvergne-Rhône-Alpes", "07": "Auvergne-Rhône-Alpes",
  "15": "Auvergne-Rhône-Alpes", "26": "Auvergne-Rhône-Alpes", "38": "Auvergne-Rhône-Alpes",
  "42": "Auvergne-Rhône-Alpes", "43": "Auvergne-Rhône-Alpes", "63": "Auvergne-Rhône-Alpes",
  "69": "Auvergne-Rhône-Alpes", "73": "Auvergne-Rhône-Alpes", "74": "Auvergne-Rhône-Alpes",
  "09": "Occitanie", "11": "Occitanie", "12": "Occitanie", "30": "Occitanie", "31": "Occitanie",
  "32": "Occitanie", "34": "Occitanie", "46": "Occitanie", "48": "Occitanie", "65": "Occitanie",
  "66": "Occitanie", "81": "Occitanie", "82": "Occitanie",
  "16": "Nouvelle-Aquitaine", "17": "Nouvelle-Aquitaine", "19": "Nouvelle-Aquitaine", "23": "Nouvelle-Aquitaine",
  "24": "Nouvelle-Aquitaine", "33": "Nouvelle-Aquitaine", "40": "Nouvelle-Aquitaine", "47": "Nouvelle-Aquitaine",
  "64": "Nouvelle-Aquitaine", "79": "Nouvelle-Aquitaine", "86": "Nouvelle-Aquitaine", "87": "Nouvelle-Aquitaine",
  "02": "Hauts-de-France", "59": "Hauts-de-France", "60": "Hauts-de-France", "62": "Hauts-de-France", "80": "Hauts-de-France",
  "08": "Grand Est", "10": "Grand Est", "51": "Grand Est", "52": "Grand Est", "54": "Grand Est",
  "55": "Grand Est", "57": "Grand Est", "67": "Grand Est", "68": "Grand Est", "88": "Grand Est",
  "22": "Bretagne", "29": "Bretagne", "35": "Bretagne", "56": "Bretagne",
  "44": "Pays de la Loire", "49": "Pays de la Loire", "53": "Pays de la Loire", "72": "Pays de la Loire", "85": "Pays de la Loire",
  "14": "Normandie", "27": "Normandie", "50": "Normandie", "61": "Normandie", "76": "Normandie",
  "21": "Bourgogne-Franche-Comté", "25": "Bourgogne-Franche-Comté", "39": "Bourgogne-Franche-Comté",
  "58": "Bourgogne-Franche-Comté", "70": "Bourgogne-Franche-Comté", "71": "Bourgogne-Franche-Comté",
  "89": "Bourgogne-Franche-Comté", "90": "Bourgogne-Franche-Comté",
  "18": "Centre-Val de Loire", "28": "Centre-Val de Loire", "36": "Centre-Val de Loire",
  "37": "Centre-Val de Loire", "41": "Centre-Val de Loire", "45": "Centre-Val de Loire",
  "20": "Corse", "2A": "Corse", "2B": "Corse",
  "971": "Guadeloupe", "972": "Martinique", "973": "Guyane", "974": "La Réunion", "976": "Mayotte",
};

const CITY_FALLBACK_REGION = {
  // FR
  "paris": "Île-de-France", "boulogne-billancourt": "Île-de-France", "nanterre": "Île-de-France", "versailles": "Île-de-France", "saint-denis": "Île-de-France", "créteil": "Île-de-France", "argenteuil": "Île-de-France", "montreuil": "Île-de-France", "cergy": "Île-de-France", "évry-courcouronnes": "Île-de-France", "meaux": "Île-de-France", "melun": "Île-de-France",
  "marseille": "Provence-Alpes-Côte d'Azur", "nice": "Provence-Alpes-Côte d'Azur", "toulon": "Provence-Alpes-Côte d'Azur", "aix-en-provence": "Provence-Alpes-Côte d'Azur", "avignon": "Provence-Alpes-Côte d'Azur", "cannes": "Provence-Alpes-Côte d'Azur", "antibes": "Provence-Alpes-Côte d'Azur", "fréjus": "Provence-Alpes-Côte d'Azur",
  "lyon": "Auvergne-Rhône-Alpes", "grenoble": "Auvergne-Rhône-Alpes", "saint-étienne": "Auvergne-Rhône-Alpes", "villeurbanne": "Auvergne-Rhône-Alpes", "annecy": "Auvergne-Rhône-Alpes", "clermont-ferrand": "Auvergne-Rhône-Alpes", "valence": "Auvergne-Rhône-Alpes", "chambéry": "Auvergne-Rhône-Alpes",
  "toulouse": "Occitanie", "montpellier": "Occitanie", "nîmes": "Occitanie", "perpignan": "Occitanie", "béziers": "Occitanie", "narbonne": "Occitanie", "tarbes": "Occitanie", "albi": "Occitanie", "montauban": "Occitanie",
  "bordeaux": "Nouvelle-Aquitaine", "limoges": "Nouvelle-Aquitaine", "poitiers": "Nouvelle-Aquitaine", "pau": "Nouvelle-Aquitaine", "la rochelle": "Nouvelle-Aquitaine", "bayonne": "Nouvelle-Aquitaine", "angoulême": "Nouvelle-Aquitaine", "périgueux": "Nouvelle-Aquitaine", "agen": "Nouvelle-Aquitaine",
  "lille": "Hauts-de-France", "amiens": "Hauts-de-France", "calais": "Hauts-de-France", "roubaix": "Hauts-de-France", "tourcoing": "Hauts-de-France", "dunkerque": "Hauts-de-France", "beauvais": "Hauts-de-France", "arras": "Hauts-de-France", "valenciennes": "Hauts-de-France",
  "strasbourg": "Grand Est", "reims": "Grand Est", "metz": "Grand Est", "mulhouse": "Grand Est", "nancy": "Grand Est", "colmar": "Grand Est", "troyes": "Grand Est",
  "rennes": "Bretagne", "brest": "Bretagne", "lorient": "Bretagne", "quimper": "Bretagne", "vannes": "Bretagne", "saint-malo": "Bretagne", "saint-brieuc": "Bretagne",
  "nantes": "Pays de la Loire", "angers": "Pays de la Loire", "le mans": "Pays de la Loire", "saint-nazaire": "Pays de la Loire", "la roche-sur-yon": "Pays de la Loire", "cholet": "Pays de la Loire", "laval": "Pays de la Loire",
  "le havre": "Normandie", "rouen": "Normandie", "caen": "Normandie", "cherbourg-en-cotentin": "Normandie", "évreux": "Normandie", "dieppe": "Normandie",
  "dijon": "Bourgogne-Franche-Comté", "besançon": "Bourgogne-Franche-Comté", "belfort": "Bourgogne-Franche-Comté", "chalon-sur-saône": "Bourgogne-Franche-Comté", "auxerre": "Bourgogne-Franche-Comté", "mâcon": "Bourgogne-Franche-Comté",
  "orléans": "Centre-Val de Loire", "tours": "Centre-Val de Loire", "bourges": "Centre-Val de Loire", "blois": "Centre-Val de Loire", "chartres": "Centre-Val de Loire", "châteauroux": "Centre-Val de Loire",
  "ajaccio": "Corse", "bastia": "Corse", "porto-vecchio": "Corse",
  // BE
  "bruxelles": "Bruxelles-Capitale", "brussels": "Bruxelles-Capitale", "ixelles": "Bruxelles-Capitale", "anderlecht": "Bruxelles-Capitale", "uccle": "Bruxelles-Capitale", "schaerbeek": "Bruxelles-Capitale",
  "liège": "Wallonie", "charleroi": "Wallonie", "namur": "Wallonie", "mons": "Wallonie", "tournai": "Wallonie", "wavre": "Wallonie", "waterloo": "Wallonie", "nivelles": "Wallonie", "verviers": "Wallonie", "arlon": "Wallonie", "marche-en-famenne": "Wallonie", "dinant": "Wallonie", "mouscron": "Wallonie", "la louvière": "Wallonie",
  "antwerpen": "Flandre", "anvers": "Flandre", "gent": "Flandre", "gand": "Flandre", "brugge": "Flandre", "leuven": "Flandre", "mechelen": "Flandre", "hasselt": "Flandre", "kortrijk": "Flandre", "oostende": "Flandre", "aalst": "Flandre", "sint-niklaas": "Flandre", "genk": "Flandre", "roeselare": "Flandre",
  // CH
  "genève": "Suisse Romande", "lausanne": "Suisse Romande", "sion": "Suisse Romande", "fribourg": "Suisse Romande", "neuchâtel": "Suisse Romande", "delémont": "Suisse Romande", "montreux": "Suisse Romande", "nyon": "Suisse Romande", "yverdon-les-bains": "Suisse Romande", "martigny": "Suisse Romande", "bulle": "Suisse Romande", "morges": "Suisse Romande", "vevey": "Suisse Romande", "la chaux-de-fonds": "Suisse Romande", "biel/bienne": "Suisse Romande",
  "zürich": "Suisse Alémanique", "zurich": "Suisse Alémanique", "bern": "Suisse Alémanique", "basel": "Suisse Alémanique", "luzern": "Suisse Alémanique", "winterthur": "Suisse Alémanique", "st. gallen": "Suisse Alémanique", "thun": "Suisse Alémanique", "aarau": "Suisse Alémanique", "zug": "Suisse Alémanique", "schaffhausen": "Suisse Alémanique",
  "lugano": "Tessin (Suisse Italienne)",
  // MA
  "casablanca": "Casablanca-Settat", "mohammedia": "Casablanca-Settat", "el jadida": "Casablanca-Settat", "settat": "Casablanca-Settat", "berrechid": "Casablanca-Settat", "bouskoura": "Casablanca-Settat", "dar bouazza": "Casablanca-Settat",
  "rabat": "Rabat-Salé-Kénitra", "salé": "Rabat-Salé-Kénitra", "kénitra": "Rabat-Salé-Kénitra", "témara": "Rabat-Salé-Kénitra", "khemisset": "Rabat-Salé-Kénitra",
  "marrakech": "Marrakech-Safi", "safi": "Marrakech-Safi", "essaouira": "Marrakech-Safi",
  "tanger": "Tanger-Tétouan-Al Hoceïma", "tétouan": "Tanger-Tétouan-Al Hoceïma", "larache": "Tanger-Tétouan-Al Hoceïma", "al hoceïma": "Tanger-Tétouan-Al Hoceïma",
  "agadir": "Souss-Massa", "fès": "Fès-Meknès", "meknès": "Fès-Meknès", "ifrane": "Fès-Meknès",
  "oujda": "Oriental", "nador": "Oriental", "beni mellal": "Béni Mellal-Khénifra", "khouribga": "Béni Mellal-Khénifra",
  "dakhla": "Sud / Provinces Sahariennes", "laâyoune": "Sud / Provinces Sahariennes", "guelmim": "Sud / Provinces Sahariennes",
};

function inferRegion(company) {
  const cc = company.countryCode || "FR";
  const cp = (company.postalCode || "").trim().toUpperCase();
  const cityRaw = (company.city || "").trim();
  const cityLow = cityRaw.toLowerCase();
  const addr = (company.address || "").trim();

  // DOM-TOM country codes
  if (cc === "MQ") return "Martinique";
  if (cc === "GP") return "Guadeloupe";
  if (cc === "RE") return "La Réunion";
  if (cc === "GF") return "Guyane";
  if (cc === "YT") return "Mayotte";
  if (cc === "PF") return "Polynésie Française";
  if (cc === "PM") return "Saint-Pierre-et-Miquelon";
  if (cc === "WF") return "Wallis-et-Futuna";

  if (cc === "FR") {
    if (cityLow.includes("guadeloupe")) return "Guadeloupe";
    if (cityLow.includes("martinique")) return "Martinique";
    if (cityLow.includes("réunion") || cityLow.includes("reunion")) return "La Réunion";
    if (cityLow.includes("guyane")) return "Guyane";
    const m5 = cp.match(/^(\d{5})$/) || addr.match(/\b(\d{5})\b/);
    if (m5) {
      const code = m5[1];
      if (code.startsWith("97")) {
        const d3 = code.slice(0, 3);
        if (FR_DEPT_TO_REGION[d3]) return FR_DEPT_TO_REGION[d3];
      }
      const d2 = code.slice(0, 2);
      if (FR_DEPT_TO_REGION[d2]) return FR_DEPT_TO_REGION[d2];
    }
    if (CITY_FALLBACK_REGION[cityLow]) return CITY_FALLBACK_REGION[cityLow];
    return "France Métropolitaine";
  }

  if (cc === "CA_QC") {
    if (cityLow.includes("new brunswick") || cp.startsWith("E")) return "Nouveau-Brunswick";
    return "Québec";
  }

  if (cc === "CA") {
    if (company.departmentOrRegion) return company.departmentOrRegion;
    if (cityRaw.includes(",")) {
      const part = cityRaw.split(",").pop().trim();
      if (part) return part;
    }
    const first = cp[0];
    if (["K", "L", "M", "N", "P"].includes(first)) return "Ontario";
    if (first === "V") return "British Columbia";
    if (first === "T") return "Alberta";
    if (first === "R") return "Manitoba";
    if (first === "S") return "Saskatchewan";
    if (first === "B") return "Nova Scotia";
    if (first === "E") return "New Brunswick";
    if (first === "A") return "Newfoundland and Labrador";
    if (first === "C") return "Prince Edward Island";
    if (["G", "H", "J"].includes(first)) return "Quebec";
    return "Ontario";
  }

  if (cc === "US") {
    if (company.departmentOrRegion) return company.departmentOrRegion;
    if (cityRaw.includes(",")) {
      const part = cityRaw.split(",").pop().trim();
      if (part && part.length > 1) return part;
    }
    return "United States";
  }

  if (cc === "BE") {
    const m4 = cp.match(/^(\d{4})$/) || addr.match(/\b(\d{4})\b/);
    if (m4) {
      const n = parseInt(m4[1], 10);
      if (n >= 1000 && n <= 1299) return "Bruxelles-Capitale";
      if ((n >= 1300 && n <= 1499) || (n >= 4000 && n <= 7999)) return "Wallonie";
      return "Flandre";
    }
    return CITY_FALLBACK_REGION[cityLow] || "Belgique";
  }

  if (cc === "CH") {
    const m4 = cp.match(/^(\d{4})$/) || addr.match(/\b(\d{4})\b/);
    if (m4) {
      const n = parseInt(m4[1], 10);
      if (n >= 1000 && n <= 2999) return "Suisse Romande";
      if (n >= 6500 && n <= 6999) return "Tessin (Suisse Italienne)";
      return "Suisse Alémanique";
    }
    return CITY_FALLBACK_REGION[cityLow] || "Suisse";
  }

  if (cc === "DE") {
    const m5 = cp.match(/^(\d{5})$/) || addr.match(/\b(\d{5})\b/);
    if (m5) {
      const d1 = m5[1][0];
      const d2 = parseInt(m5[1].slice(0, 2), 10);
      if (d2 >= 10 && d2 <= 14) return "Berlin & Brandebourg";
      if (d2 >= 20 && d2 <= 22) return "Hambourg & Nord";
      if (d1 === "0" || d1 === "1") return "Allemagne de l'Est (Saxe / Berlin)";
      if (d1 === "2") return "Allemagne du Nord (Hambourg / Brême / Basse-Saxe)";
      if (d1 === "3") return "Centre-Nord (Hanovre / Hesse Nord)";
      if (d1 === "4" || d1 === "5") return "Rhénanie-du-Nord-Westphalie & Rhénanie";
      if (d1 === "6") return "Francfort / Rhin-Main / Hesse";
      if (d1 === "7") return "Bade-Wurtemberg (Stuttgart)";
      if (d1 === "8" || d1 === "9") return "Bavière (Munich / Nuremberg)";
    }
    if (cityLow.includes("berlin") || cityLow.includes("potsdam")) return "Berlin & Brandebourg";
    if (cityLow.includes("münchen") || cityLow.includes("nürnberg") || cityLow.includes("augsburg")) return "Bavière (Munich / Nuremberg)";
    if (cityLow.includes("köln") || cityLow.includes("düsseldorf") || cityLow.includes("dortmund") || cityLow.includes("essen")) return "Rhénanie-du-Nord-Westphalie & Rhénanie";
    if (cityLow.includes("stuttgart") || cityLow.includes("karlsruhe") || cityLow.includes("mannheim")) return "Bade-Wurtemberg (Stuttgart)";
    if (cityLow.includes("frankfurt") || cityLow.includes("wiesbaden") || cityLow.includes("darmstadt")) return "Francfort / Rhin-Main / Hesse";
    if (cityLow.includes("hamburg") || cityLow.includes("bremen") || cityLow.includes("kiel")) return "Allemagne du Nord (Hambourg / Brême / Basse-Saxe)";
    return "Allemagne";
  }

  if (cc === "GB") {
    if (cityLow.includes("london") || ["croydon", "romford", "ilford", "harrow", "twickenham", "kingston upon thames"].includes(cityLow)) return "Grand Londres (Greater London)";
    if (["glasgow", "edinburgh", "aberdeen", "dundee", "inverness", "perth", "stirling"].includes(cityLow)) return "Écosse (Scotland)";
    if (["cardiff", "swansea", "newport", "wrexham"].includes(cityLow)) return "Pays de Galles (Wales)";
    if (cityLow === "belfast") return "Irlande du Nord (Northern Ireland)";
    if (["manchester", "liverpool", "warrington", "wigan", "bolton", "preston", "blackpool", "blackburn", "burnley", "chester", "carlisle"].includes(cityLow)) return "Angleterre Nord-Ouest (Manchester / Liverpool)";
    if (["leeds", "sheffield", "bradford", "huddersfield", "wakefield", "doncaster", "rotherham", "hull", "york", "newcastle upon tyne", "sunderland", "middlesbrough", "durham"].includes(cityLow)) return "Angleterre Nord-Est & Yorkshire";
    if (["birmingham", "coventry", "wolverhampton", "stoke-on-trent", "derby", "nottingham", "leicester", "shrewsbury", "telford", "worcester", "hereford"].includes(cityLow)) return "Midlands (Birmingham / Nottingham)";
    if (["bristol", "plymouth", "bournemouth", "exeter", "bath", "gloucester", "cheltenham", "swindon"].includes(cityLow)) return "Angleterre Sud-Ouest (Bristol)";
    return "Angleterre Sud-Est & Est";
  }

  if (cc === "IT") {
    const m5 = cp.match(/^(\d{5})$/) || addr.match(/\b(\d{5})\b/);
    if (m5) {
      const p2 = parseInt(m5[1].slice(0, 2), 10);
      if (p2 >= 20 && p2 <= 27) return "Lombardie (Milan / Brescia)";
      if (p2 >= 10 && p2 <= 15) return "Piémont & Vallée d'Aoste (Turin)";
      if (p2 >= 16 && p2 <= 19) return "Ligurie (Gênes)";
      if (p2 >= 30 && p2 <= 39) return "Vénétie / Trentin / Frioul";
      if (p2 >= 40 && p2 <= 48) return "Émilie-Romagne (Bologne)";
      if (p2 >= 50 && p2 <= 59) return "Toscane (Florence)";
      if (p2 >= 0 && p2 <= 6) return "Latium & Ombrie (Rome)";
      if (p2 >= 60 && p2 <= 67) return "Marches & Abruzzes";
      if (p2 >= 70 && p2 <= 76) return "Pouilles & Basilicate (Bari)";
      if (p2 >= 80 && p2 <= 89) return "Campanie & Calabre (Naples)";
      if (p2 >= 90 && p2 <= 98) return "Sicile & Sardaigne";
    }
    return company.departmentOrRegion || "Italie";
  }

  if (cc === "ES") {
    const m5 = cp.match(/^(\d{5})$/) || addr.match(/\b(\d{5})\b/);
    if (m5) {
      const p2 = m5[1].slice(0, 2);
      if (p2 === "28") return "Communauté de Madrid";
      if (["08", "17", "25", "43"].includes(p2)) return "Catalogne (Barcelone)";
      if (["03", "12", "46"].includes(p2)) return "Communauté Valencienne";
      if (["04", "11", "14", "18", "21", "23", "29", "41"].includes(p2)) return "Andalousie (Séville / Málaga)";
      if (["01", "20", "48"].includes(p2)) return "Pays Basque (Bilbao)";
      if (["15", "27", "32", "36"].includes(p2)) return "Galice";
      if (p2 === "07") return "Îles Baléares";
      if (["35", "38"].includes(p2)) return "Îles Canaries";
      if (p2 === "30") return "Région de Murcie";
      if (["22", "44", "50"].includes(p2)) return "Aragon (Saragosse)";
    }
    return company.departmentOrRegion || "Espagne Intérieure & Nord";
  }

  if (cc === "FI") {
    if (["helsinki", "espoo", "vantaa", "porvoo", "hyvinkää"].includes(cityLow)) return "Uusimaa (Grand Helsinki)";
    if (["tampere", "turku", "salo", "pori", "hämeenlinna", "lahti"].includes(cityLow)) return "Finlande du Sud-Ouest & Pirkanmaa";
    if (["oulu", "rovaniemi", "kokkola", "vaasa", "seinäjoki"].includes(cityLow)) return "Finlande du Nord & Ostrobotnie";
    return "Finlande de l'Est & Lacs";
  }

  if (cc === "MA") {
    return CITY_FALLBACK_REGION[cityLow] || "Maroc";
  }

  return company.departmentOrRegion || cc;
}

function extractCanonicalDomain(rawUrl) {
  if (!rawUrl) return null;
  try {
    const withProto = rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`;
    const u = new URL(withProto);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (/(facebook\.com|instagram\.com|linkedin\.com|pagesjaunes|yelp|tripadvisor|yellowpages|angi\.com|homeadvisor|houzz)/i.test(host)) {
      return null;
    }
    return host || null;
  } catch {
    return null;
  }
}

async function main() {
  // 1. Sync any missed JSONL entries/emails into AiSalesCompany
  const jsonlPath = path.resolve(__dirname, "..", "data", "apify_9_countries_master.jsonl");
  let syncedNew = 0;
  let syncedEmails = 0;

  if (fs.existsSync(jsonlPath)) {
    const existingAll = await prisma.aiSalesCompany.findMany({
      select: { id: true, googlePlaceId: true, canonicalDomain: true, email: true }
    });
    const byPlace = new Map();
    const byDomain = new Map();
    for (const e of existingAll) {
      if (e.googlePlaceId) byPlace.set(e.googlePlaceId, e);
      if (e.canonicalDomain) byDomain.set(e.canonicalDomain, e);
    }

    const lines = fs.readFileSync(jsonlPath, "utf8").split("\n").filter(Boolean);
    console.log(`Lecture de ${lines.length} lignes JSONL Apify...`);

    for (const line of lines) {
      let r;
      try { r = JSON.parse(line); } catch { continue; }
      if (!r?.name) continue;
      const domain = extractCanonicalDomain(r.websiteUrl);
      const found = (r.placeId && byPlace.get(r.placeId)) || (domain && byDomain.get(domain));

      if (found) {
        if (!found.email && r.email) {
          try {
            await prisma.aiSalesCompany.update({
              where: { id: found.id },
              data: { email: r.email, emailVerified: !!r.emailVerified }
            });
            found.email = r.email;
            syncedEmails++;
          } catch {}
        }
      } else if (r.placeId || domain) {
        try {
          const created = await prisma.aiSalesCompany.create({
            data: {
              canonicalDomain: domain || undefined,
              googlePlaceId: r.placeId || undefined,
              name: r.name,
              email: r.email || undefined,
              emailVerified: !!r.emailVerified,
              phone: r.phone || undefined,
              websiteUrl: r.websiteUrl || undefined,
              facebookPageUrl: r.facebookPageUrl || undefined,
              linkedinUrl: r.linkedinUrl || undefined,
              hasWebsite: !!r.hasWebsite,
              hasFacebookOnly: !!r.hasFacebookOnly,
              countryCode: r.countryCode || "FR",
              city: r.city || r.zone || undefined,
              departmentOrRegion: r.stateOrRegion || undefined,
              postalCode: r.postalCode || undefined,
              address: r.address || undefined,
              sector: r.categoryName || "HVAC / Climatisation",
              googleRating: typeof r.googleRating === "number" ? r.googleRating : undefined,
              googleReviewsCount: typeof r.googleReviewsCount === "number" ? r.googleReviewsCount : undefined,
              evidencesJson: [
                {
                  label: "📍 Google Maps Vérifié (Apify)",
                  value: `${r.name} (${r.city || r.zone || ""})${r.googleRating ? ` • ${r.googleRating}/5 (${r.googleReviewsCount || 0} avis)` : ""}`,
                  sourceUrl: r.websiteUrl || "https://maps.google.com",
                  agentCode: "agent_02_apify_maps",
                  verifiedAt: r.scrapedAt || new Date().toISOString(),
                },
              ],
            },
            select: { id: true, googlePlaceId: true, canonicalDomain: true, email: true }
          });
          if (created.googlePlaceId) byPlace.set(created.googlePlaceId, created);
          if (created.canonicalDomain) byDomain.set(created.canonicalDomain, created);
          syncedNew++;
          if (r.email) syncedEmails++;
        } catch {}
      }
    }
  }
  console.log(`Synchro JSONL -> AiSalesCompany : +${syncedNew} nouvelles fiches, +${syncedEmails} emails récupérés.`);

  // 2. Enrich departmentOrRegion + clean city (e.g. "Toronto, Ontario" -> "Toronto")
  const all = await prisma.aiSalesCompany.findMany({
    select: { id: true, countryCode: true, city: true, postalCode: true, address: true, departmentOrRegion: true }
  });
  let updatedRegions = 0;

  // Group updates in batches of 50 for fast execution
  const toUpdate = [];
  for (const c of all) {
    const inferred = inferRegion(c);
    let cleanCity = c.city ? c.city.trim() : null;
    if (cleanCity && cleanCity.includes(",") && ["CA", "CA_QC", "US", "FR"].includes(c.countryCode)) {
      cleanCity = cleanCity.split(",")[0].trim();
    }
    if ((inferred && inferred !== c.departmentOrRegion) || (cleanCity && cleanCity !== c.city)) {
      toUpdate.push({ id: c.id, departmentOrRegion: inferred, city: cleanCity });
    }
  }

  console.log(`Mise à jour des régions / villes propres sur ${toUpdate.length} sociétés...`);
  const BATCH = 60;
  for (let i = 0; i < toUpdate.length; i += BATCH) {
    const slice = toUpdate.slice(i, i + BATCH);
    await Promise.all(
      slice.map((u) =>
        prisma.aiSalesCompany.update({
          where: { id: u.id },
          data: { departmentOrRegion: u.departmentOrRegion, city: u.city },
        }).catch(() => null)
      )
    );
    updatedRegions += slice.length;
  }

  const finalTotal = await prisma.aiSalesCompany.count();
  const finalWithMail = await prisma.aiSalesCompany.count({ where: { email: { not: null } } });
  const finalWithRegion = await prisma.aiSalesCompany.count({ where: { departmentOrRegion: { not: null } } });
  console.log(`✅ Terminé ! Total AiSalesCompany: ${finalTotal} | Avec email: ${finalWithMail} | Avec région: ${finalWithRegion}`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
