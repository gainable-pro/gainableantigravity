export interface MoroccoCityProfile {
    slug: string;
    name: string;
    arabicName: string;
    region: string;
    economicPillar: string;
    hvacFocus: string;
    keyProjects: string[];
    refrigerantAdvice: string;
    imageHero: string;
    metaTitle: string;
    metaDesc: string;
    editorialH2: string;
    editorialText: string;
    stats: {
        visitorsOrBiz: string;
        energySavingTarget: string;
        keyTech: string;
    };
}

export const MOROCCO_CITIES_PROFILES: Record<string, MoroccoCityProfile> = {
    casablanca: {
        slug: "casablanca",
        name: "Casablanca",
        arabicName: "الدار البيضاء",
        region: "Casablanca-Settat",
        economicPillar: "Poumon financier, sièges multinationaux, CFC (Casablanca Finance City), centres d'appels & Grand Stade Hassan II (115 000 places)",
        hvacFocus: "Systèmes VRV/DRV 3 tubes à récupération d'énergie, centrales de traitement d'air (CTA) pour open spaces, climatisation gainable grand volume pour villas de standing (Anfa, Bouskoura, Dar Bouazza).",
        keyProjects: ["Casablanca Finance City (CFC)", "Grand Stade Hassan II Benslimane (115 000 places - CDM 2030)", "Tour Mohammed VI / Marina Anfa", "Parcs industriels Midparc & Nouaceur (Aéronautique)"],
        refrigerantAdvice: "Transition impérative vers le R32 et solutions Inverter haute performance sous la norme marocaine NM ISO 5149 et directives AMPF pour anticiper les quotas HFC de l'amendement de Kigali.",
        imageHero: "https://images.unsplash.com/photo-1577147443647-81856d5151af?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Devis Climatisation Casablanca】 Gainable & VRV | Prix en Dirhams & Experts AMPF",
        metaDesc: "Installation & étude de climatisation gainable, VRV/DRV et CTA à Casablanca (CFC, Maarif, Bouskoura, Anfa). Devis gratuit en Dirhams par des frigoristes certifiés.",
        editorialH2: "Casablanca, Métropole d'Affaires & Mondial 2030 : L'Exigence d'un Génie Climatique de Haute Précision",
        editorialText: "Première place financière d'Afrique et locomotive industrielle du Royaume, Casablanca connaît un essor immobilier sans précédent. Entre les gratte-ciels de Casablanca Finance City (CFC), les centres de services numériques et la préparation des infrastructures du Mondial 2030 (dont le futur Grand Stade de 115 000 places), la gestion thermique ne tolère aucune improvisation. Les entreprises et gestionnaires de parcs tertiaires exigent des systèmes VRV/DRV inverter capables de moduler la température bureau par bureau tout en réduisant la facture énergétique de 35% à 50%. Dans les quartiers résidentiels haut de gamme comme Anfa Supérieur, Bouskoura Golf City et Dar Bouazza, le gainable encastré avec régulation Airzone s'impose comme le standard absolu d'élégance acoustique et de discrétion.",
        stats: {
            visitorsOrBiz: "1er Hub Financier Africain (CFC)",
            energySavingTarget: "-40% avec VRV Inverter",
            keyTech: "VRV 3 tubes / Gainable Airzone",
        }
    },
    marrakech: {
        slug: "marrakech",
        name: "Marrakech",
        arabicName: "مراكش",
        region: "Marrakech-Safi",
        economicPillar: "Capitale touristique mondiale (record historique de plus de 19,8 millions de touristes au Maroc), resorts 5 étoiles, riads d'exception & résidences Airbnb",
        hvacFocus: "Climatisation gainable ultra-silencieuse pour suites hôtelières et riads de la Médina, VRF multi-zones pour resorts de la Palmeraie, pompes à chaleur réversibles face aux amplitudes thermiques (0°C l'hiver, +47°C l'été).",
        keyProjects: ["Programme Cap Hospitality & rénovation hôtelière de luxe", "Modernisation du Grand Stade de Marrakech (CAN & Mondial 2030)", "Extension de l'Aéroport International Marrakech-Ménara", "Grands resorts éco-responsables de la Palmeraie & Chrifia"],
        refrigerantAdvice: "Face aux canicules intenses de Marrakech dépassant 46°C, choix strict de compresseurs tropicaux T3 au R32 avec surdimensionnement des échangeurs, validés selon le cahier des charges AMPF.",
        imageHero: "https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Climatisation Gainable Marrakech】 Hôtels, Riads & Villas | Devis Gratuit MAD",
        metaDesc: "Installation climatisation gainable silencieuse & VRV à Marrakech (Hivernage, Guéliz, Palmeraie, Médina). Spécialiste hôtellerie et villas. Devis en Dirhams.",
        editorialH2: "Marrakech : Confort Acoustique & Climatisation Haute Température T3 pour l'Hôtellerie de Prestige",
        editorialText: "Avec un ensoleillement généreux et des pics estivaux dépassant fréquemment 45°C, la ville ocre requiert des équipements de génie climatique tropicaux éprouvés. Dans un marché touristique qui bat tous les records avec la feuille de route 2023-2026, la discrétion sonore est un impératif pour les hôtels-boutiques, riads rénovés et villas privées de la Palmeraie. Nos artisans et bureaux d'études certifiés dimensionnent des réseaux de gaines aérauliques calorifugées et micro-perforées, associées à des unités intérieures gainables extra-plates n'altérant ni les plafonds traditionnels en plâtre ciselé (zouak) ni l'architecture contemporaine. Les installations respectent scrupuleusement les exigences de décarbonation du programme Cap Hospitality.",
        stats: {
            visitorsOrBiz: "Record historique d'arrivées touristiques",
            energySavingTarget: "Unités tropicalisées T3 jusqu'à +52°C",
            keyTech: "Gainable ultra-silencieux < 21 dB",
        }
    },
    rabat: {
        slug: "rabat",
        name: "Rabat",
        arabicName: "الرباط",
        region: "Rabat-Salé-Kénitra",
        economicPillar: "Capitale royale et administrative, ambassades, pôles ministériels, Technopolis, université internationale & industrie pharmaceutique/biotechnologie",
        hvacFocus: "Climatisation centralisée à haute efficacité énergétique (SEER > 8), filtration médicale HEPA pour laboratoires pharmaceutiques et cliniques, gainables réversibles pour villas d'ambassades à Souissi et Hay Riad.",
        keyProjects: ["Grand Théâtre de Rabat & Tour Mohammed VI", "Nouveau Complexe Sportif Prince Moulay Abdellah (Mondial 2030)", "Extension Technopolis & hubs de biotechnologie", "Ligne LGV Sud & Tunnels ferroviaires ONCF"],
        refrigerantAdvice: "Conformité stricte aux normes de transition écologique étatiques et directives d'efficacité énergétique de l'AMEE (Agence Marocaine pour l'Efficacité Énergétique).",
        imageHero: "https://images.unsplash.com/photo-1569383746724-6f1b882b8f46?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Climatisation Gainable Rabat】 Souissi, Hay Riad & Sièges | Devis Pro",
        metaDesc: "Experts en climatisation gainable et génie climatique à Rabat. Villas diplomatiques, bureaux et laboratoires. Devis gratuit sans intermédiaire.",
        editorialH2: "Rabat 'Ville Lumière, Capitale Marocaine de la Culture' : Climatisation Bas Carbone & Bâtiments d'Excellence",
        editorialText: "Rabat incarne l'avant-garde architecturale et institutionnelle du Royaume. Le développement de quartiers d'affaires comme Hay Riad et des zones diplomatiques de Souissi et Bir Kacem exige des installations CVC de premier ordre. Au-delà du confort d'été, l'humidité atlantique et les hivers frais imposent des pompes à chaleur réversibles inverter performantes. Les installateurs référencés sur Gainable.ma intègrent des systèmes de filtration d'air haute performance (filtration PM2.5, ionisation et cassettes gainables à débit variable) pour garantir une qualité d'air intérieur optimale dans les ministères, sièges d'entreprises et résidences privées.",
        stats: {
            visitorsOrBiz: "Pôle Diplomatique & Technopolis",
            energySavingTarget: "Conformité HQE & AMEE",
            keyTech: "Filtration HEPA / PAC Réversible",
        }
    },
    tanger: {
        slug: "tanger",
        name: "Tanger",
        arabicName: "طنجة",
        region: "Tanger-Tétouan-Al Hoceïma",
        economicPillar: "Tanger Med (1er port à conteneurs de Méditerranée et d'Afrique), hub automobile Renault/Stellantis, zones franches TAC & logistique internationale",
        hvacFocus: "Froid industriel, climatisation de grands entrepôts logistiques, traitement d'air anti-corrosion marine, climatisation gainable pour résidences côtières (Malabata, Cap Spartel).",
        keyProjects: ["Complexe Portuaire Tanger Med et zones logistiques", "Agrandissement du Grand Stade Ibn Batouta (Mondial 2030)", "Tanger Automotive City & Cité Mohammed VI Tanger Tech", "Nouvelle corniche et marina Tanja Marina Bay"],
        refrigerantAdvice: "Protection renforcée anti-corrosion Gold Fin / Blue Fin contre l'air salin du détroit et adoption des fluides frigorigènes éco-conçus conformément aux recommandations de l'AMPF.",
        imageHero: "https://images.unsplash.com/photo-1549144511-f099e773c147?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Installateur Climatisation Tanger】 Tanger Med & Résidentiel | Gainable.ma",
        metaDesc: "Génie climatique et climatisation gainable à Tanger (Malabata, Tanger Tech, Tanger Med). Devis gratuit et frigoristes qualifiés au Maroc.",
        editorialH2: "Tanger, Porte de l'Afrique et Carrefour Mondial : Solutions Aérauliques Résistantes et Froid Logistique",
        editorialText: "Tanger est devenue en deux décennies une métropole industrielle et logistique planétaire. Entre les parcs de production automobile de Melloussa et les quais de Tanger Med, les exigences en traitement d'air et en froid commercial sont maximales. Sur le plan résidentiel, l'essor des résidences de vacances et des tours modernes de la baie de Tanger nécessite des systèmes de climatisation dotés d'échangeurs protégés contre les agressions salines marines. Nos experts CVC à Tanger déploient des solutions de gainable réversible Inverter et de DRV spécialement adaptées aux conditions côtières du détroit.",
        stats: {
            visitorsOrBiz: "1er Port Méditerranéen (Tanger Med)",
            energySavingTarget: "Échangeurs traités anti-sel Gold Fin",
            keyTech: "VRV Tertiaire & Froid Industriel",
        }
    },
    agadir: {
        slug: "agadir",
        name: "Agadir",
        arabicName: "أكادير",
        region: "Souss-Massa",
        economicPillar: "1er pôle agroalimentaire du Royaume, stations balnéaires de Taghazout Bay, industrie halieutique & tourisme toute l'année",
        hvacFocus: "Froid industriel pour stations de conditionnement maraîchères et agrumes, climatisation VRV pour resorts côtiers, pompes à chaleur pour villas de standing (Founty, Sonaba, Taghazout).",
        keyProjects: ["Taghazout Bay Eco-Resort", "Plan d'Accélération Industrielle Souss-Massa & Agropole", "Grand Stade d'Agadir (Adrar) - Mondial 2030", "Usine géante de dessalement de Chtouka Aït Baha"],
        refrigerantAdvice: "Accompagnement des stations maraîchères et hôtels vers des fluides naturels (CO2, NH3) et R32 pour réduire l'empreinte carbone à l'export vers l'Europe.",
        imageHero: "https://images.unsplash.com/photo-1572252009286-268acec5ca0a?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Climatisation Gainable Agadir】 Taghazout & Souss-Massa | Devis Gratuit",
        metaDesc: "Spécialiste climatisation gainable, VRV et froid agroalimentaire à Agadir et Taghazout. Devis gratuit sans intermédiaire.",
        editorialH2: "Agadir & Taghazout : Synergie entre Tourisme Balnéaire et Froid Agro-Industriel",
        editorialText: "Bénéficiant de 300 jours de soleil par an, Agadir conjugue une industrie agricole d'exportation de premier rang avec le prestige de Taghazout Bay. Le froid commercial et industriel y est le garant direct de la fraîcheur des fruits et légumes primeurs destinés aux marchés européens. Côté hôtellerie et villas côtières, la climatisation gainable réversible inverter permet de maintenir une température tempérée sans courant d'air, évitant l'encombrement visuel des unités murales classiques.",
        stats: {
            visitorsOrBiz: "1ère Région Exportatrice de Fruits & Légumes",
            energySavingTarget: "Contrôle d'hygrométrie et froid positif",
            keyTech: "Gainable Taghazout & Froid Primeurs",
        }
    },
    dakhla: {
        slug: "dakhla",
        name: "Dakhla",
        arabicName: "الداخلة",
        region: "Dakhla-Oued Ed-Dahab",
        economicPillar: "Mégaprojet Port Dakhla Atlantique (chantier stratégique Afrique-Sahel), hub mondial de kitesurf et écotourisme, pôle halieutique et hydrogène vert",
        hvacFocus: "Froid industriel pour la filière pélagique (tunnels de congélation -40°C, entrepôts frigorifiques ONSSA), climatisation solaire et réversible pour écolodges haut de gamme.",
        keyProjects: ["Port Dakhla Atlantique N'Tirift (Grand chantier stratégique)", "Zone franche industrialo-logistique de 1 650 hectares", "Parcs éoliens et futurs complexes d'hydrogène vert", "Resorts éco-touristiques de la lagune de Dakhla"],
        refrigerantAdvice: "Intégration de groupes frigorifiques à très faible PRG et couplage des installations thermiques avec l'énergie éolienne/solaire locale en circuit décarboné.",
        imageHero: "https://images.unsplash.com/photo-1509233725247-49e657c54213?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Froid Industriel & Climatisation Dakhla】 Port Atlantique & Écotourisme",
        metaDesc: "Installations de froid industriel pour la pêche et climatisation réversible pour hôtels et projets du Port Dakhla Atlantique. Devis pro.",
        editorialH2: "Dakhla Atlantique : L'Essor d'un Hub Maritime Mondial Porté par le Froid Industriel et les Énergies Vertes",
        editorialText: "Positionnée comme la porte maritime du Maroc vers l'Afrique subsaharienne, la région de Dakhla vit une métamorphose historique. Le chantier titanesque du Port Dakhla Atlantique et sa zone industrielle requièrent une chaîne du froid infaillible pour valoriser les ressources halieutiques d'exception de la région. En parallèle, l'écotourisme mondial sur la lagune exige des solutions de climatisation éco-énergétiques couplées aux parcs éoliens et photovoltaïques, assurant fraîcheur et respect absolu de la biosphère lagunaire.",
        stats: {
            visitorsOrBiz: "Port Dakhla Atlantique (Projet du Siècle)",
            energySavingTarget: "Couplage 100% Énergies Renouvelables",
            keyTech: "Froid Halieutique & Éco-climatisation",
        }
    },
    laayoune: {
        slug: "laayoune",
        name: "Laâyoune",
        arabicName: "العيون",
        region: "Laâyoune-Sakia El Hamra",
        economicPillar: "Capitale des Provinces du Sud, hub des énergies renouvelables (parc solaire Noor Laâyoune, éolien), valorisation des phosphates et industrie de la pêche",
        hvacFocus: "Climatisation lourde tertiaire, CTA anti-poussière/sable pour milieux désertiques sahariens, installations de froid industriel portuaire à El Marsa.",
        keyProjects: ["Parcs Solaires et Éoliens géants Noor", "Plateforme portuaire et industrielle d'El Marsa", "Cité des Métiers et des Compétences (CMC)", "Grand pôle universitaire et hospitalier CHU de Laâyoune"],
        refrigerantAdvice: "Systèmes de filtration d'air spécifiques anti-sable (pré-filtres cycloniques) et compresseurs renforcés pour supporter les épisodes de chergui et chaleurs extrêmes.",
        imageHero: "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Climatisation & Froid Laâyoune】 Résidentiel & Industrie El Marsa | Gainable.ma",
        metaDesc: "Installation climatisation gainable, split lourd et froid industriel à Laâyoune et port d'El Marsa. Devis direct par des frigoristes agréés.",
        editorialH2: "Laâyoune : Technologies Thermiques Adaptées au Climat Saharien et Énergies Vertes",
        editorialText: "Métropole dynamique du Sud marocain, Laâyoune allie modernité urbaine et climat désertique exigeant. Les températures élevées et les vents chargés de particules imposent des installations CVC de conception robuste dotées de systèmes de filtration avancés et d'unités de condensation tropicalisées. Au port d'El Marsa, les usines de transformation du poisson s'appuient sur des centrales frigorifiques de forte puissance pour maintenir la chaîne du froid sanitaire.",
        stats: {
            visitorsOrBiz: "Hub Énergies Vertes & Port d'El Marsa",
            energySavingTarget: "Pré-filtration cyclonique anti-sable",
            keyTech: "Condenseurs tropicaux & CTA désert",
        }
    },
    fes: {
        slug: "fes",
        name: "Fès",
        arabicName: "فاس",
        region: "Fès-Meknès",
        economicPillar: "Capitale spirituelle et culturelle, pôle universitaire Euromed, artisanat d'art & zones d'accélération industrielle (Sidi Brahim, Ras El Ma)",
        hvacFocus: "Climatisation gainable discrète pour riads et palais de la Médina, VRV réversible pour résidences et bureaux face au climat continental rude (hivers à 3°C, étés à 45°C).",
        keyProjects: ["Restauration et valorisation de la Médina de Fès", "Grand Stade de Fès (modernisation CAN & Mondial 2030)", "Pôle d'Enseignement Supérieur & Université Euromed", "Zones industrielles et parcs logistiques de Ras El Ma"],
        refrigerantAdvice: "Systèmes réversibles au R32 avec régulation Airzone multizone indispensables pour gérer l'écart de température jour/nuit et respecter l'architecture patrimoniale.",
        imageHero: "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Climatisation Gainable Fès】 Riads, Villas & Entreprises | Devis MAD",
        metaDesc: "Génie climatique et climatisation gainable invisible à Fès. Spécialiste riads, hôtellerie et tertiaire. Devis gratuit en Dirhams par des installateurs qualifiés.",
        editorialH2: "Fès, Ville Impériale & Pôle Académique : L'Alliance du Confort Moderne et du Patrimoine",
        editorialText: "Caractérisée par un climat continental marqué par des amplitudes thermiques extrêmes entre les nuits fraîches et la fournaise estivale, Fès nécessite des pompes à chaleur réversibles de haute précision. Dans la plus grande médina piétonne au monde, la climatisation gainable s'impose pour préserver les boiseries en cèdre sculpté et les plâtres traditionnels sans aucune tuyauterie apparente. Pour les nouveaux quartiers d'affaires et les campus universitaires, les groupes VRV Inverter garantissent une efficacité énergétique maximale conforme aux orientations de l'AMEE et de l'AMPF.",
        stats: {
            visitorsOrBiz: "Patrimoine Mondial UNESCO & Économie du Savoir",
            energySavingTarget: "Rendement saisonnier SEER > 7.5",
            keyTech: "Gainable intégré Riads & VRV Inverter",
        }
    },
    kenitra: {
        slug: "kenitra",
        name: "Kénitra",
        arabicName: "القنيطرة",
        region: "Rabat-Salé-Kénitra",
        economicPillar: "Hub automobile majeur (Atlantic Free Zone - Stellantis), plateformes de sous-traitance industrielle & carrefour logistique LGV",
        hvacFocus: "Traitement d'air industriel (CTA), climatisation de grands open spaces tertiaires et gainable pour résidences côtières et villas (Mehdia, Bir Rami).",
        keyProjects: ["Atlantic Free Zone (AFZ) & gigafactories de batteries", "Gare LGV Kénitra & pôle d'échange multimodal", "Développement urbain de Mehdia Plage", "Nouvelles zones d'activités économiques durables"],
        refrigerantAdvice: "Compresseurs Inverter haute efficacité et fluides R32 / R290 répondant aux standards environnementaux de l'industrie automobile mondiale et de l'AMPF.",
        imageHero: "https://images.unsplash.com/photo-1577147443647-81856d5151af?auto=format&fit=crop&w=1200&q=80",
        metaTitle: "【Climatisation Kénitra】 Atlantic Free Zone & Résidentiel | Gainable.ma",
        metaDesc: "Installation climatisation gainable et VRV tertiaire à Kénitra (AFZ, Bir Rami, Mehdia). Devis en Dirhams par des frigoristes expérimentés.",
        editorialH2: "Kénitra, Locomotive Industrielle & Automobile : Solutions Thermiques pour Usines et Tertiaire",
        editorialText: "Avec l'essor spectaculaire de l'Atlantic Free Zone et l'arrivée des géants mondiaux de l'automobile et de l'électronique, Kénitra connaît une croissance économique fulgurante. Les usines de haute technologie et les sièges administratifs exigent un contrôle rigoureux de l'air ambiant, tant en température qu'en hygrométrie et filtration. Pour les résidences de cadres et les villas en périphérie, les systèmes de climatisation gainable réversible apportent un confort thermique discret, fiable et économique toute l'année.",
        stats: {
            visitorsOrBiz: "1er Pôle de Production Automobile au Maroc",
            energySavingTarget: "Économies d'énergie jusqu'à 45%",
            keyTech: "Traitement d'air AFZ & Gainable Résidentiel",
        }
    }
};

export function getMoroccoCityProfile(slug: string): MoroccoCityProfile | null {
    return MOROCCO_CITIES_PROFILES[slug] || null;
}
