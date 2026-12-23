export interface GuideTableData {
    caption: string;
    headers: string[];
    rows: string[][];
}

export interface GuideSection {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
    table?: GuideTableData;
    callout?: {
        title: string;
        text: string;
    };
}

export interface GuideFaq {
    question: string;
    answer: string;
}

export interface AeoGuide {
    slug: string;
    category: string;
    readingTime: string;
    title: string;
    metaTitle: string;
    metaDescription: string;
    directAnswer: string;
    updatedAt: string;
    youtubeVideoId: string;
    youtubeVideoTitle: string;
    youtubeVideoDescription: string;
    youtubeUploadDate: string;
    sections: GuideSection[];
    faqs: GuideFaq[];
    ctaLabel: string;
    ctaHref: string;
}

export const AEO_GUIDES: AeoGuide[] = [
    {
        slug: 'budget-climatisation-gainable-criteres',
        category: 'Budget & Chiffrage CVC',
        readingTime: '6 min',
        title: 'Quel budget prévoir pour une climatisation gainable en France ? Fourchettes et critères techniques',
        metaTitle: 'Budget Climatisation Gainable : Fourchettes & Critères de Devis',
        metaDescription:
            "Pourquoi une climatisation gainable n'a jamais de prix fixe au m² : fourchettes indicatives par configuration, facteurs techniques et obligation de visite sur place.",
        directAnswer:
            "En France, une climatisation gainable réversible ne peut pas être chiffrée sérieusement au téléphone ni sur un tarif fixe au m². Selon l'accessibilité des combles, la création éventuelle de faux-plafonds, le réseau aéraulique et la régulation multizone, les projets résidentiels s'inscrivent dans des fourchettes larges allant d'environ 7 000 € à plus de 18 000 € TTC pose comprise, uniquement validables après visite technique sur place.",
        updatedAt: '2026-12-23',
        youtubeVideoId: '3bDj-I9hohs',
        youtubeVideoTitle: 'Gainable.fr | Choisir un expert vérifié en climatisation gainable et pompe à chaleur',
        youtubeVideoDescription:
            "Comprendre le rôle d'un frigoriste certifié et d'une visite technique sur place pour dimensionner et chiffrer un système de climatisation gainable en France.",
        youtubeUploadDate: '2026-11-29T06:27:56+00:00',
        sections: [
            {
                heading: 'Pourquoi un prix fixe au m² est trompeur en climatisation gainable ?',
                paragraphs: [
                    "Contrairement à un radiateur électrique ou à un climatiseur monobloc, une pompe à chaleur gainable est une installation aéraulique encastrée sur-mesure. Deux maisons de 100 m² situées dans la même rue peuvent nécessiter des travaux radicalement différents selon la charpente, l'isolation existante, la hauteur sous plafond et le passage des liaisons frigorifiques.",
                    "Annoncer un tarif unique sans avoir inspecté le bâti expose le particulier à deux risques majeurs : un devis d'appel sous-évalué suivi d'avenants en cours de chantier, ou un système sous-dimensionné générant du bruit de soufflage et une surconsommation électrique.",
                ],
                callout: {
                    title: 'Règle professionnelle fondamentale',
                    text: "Un frigoriste ou climaticien sérieux ne signe jamais de devis définitif de gainable sans visite technique préalable et bilan thermique pièce par pièce.",
                },
            },
            {
                heading: 'Quelles sont les grandes fourchettes indicatives observées selon le type de chantier ?',
                paragraphs: [
                    "Les fourchettes ci-dessous sont purement indicatives pour aider à cadrer une réflexion initiale en France métropolitaine (fourniture, réseau aéraulique, accessoires et mise en service par un professionnel habilité, hors gros travaux de maçonnerie ou refonte complète d'un tableau électrique ancien).",
                ],
                table: {
                    caption: 'Fourchettes indicatives constatées selon la configuration technique du logement',
                    headers: [
                        'Configuration du bâti',
                        'Fourchette indicative TTC',
                        'Ce qui fait varier le chiffrage artisan',
                    ],
                    rows: [
                        [
                            'Maison plain-pied avec combles perdus accessibles (3 à 4 pièces traitées, mono-zone)',
                            'Environ 6 500 € à 10 500 €',
                            'Puissance kW requise, isolation des gaines en volume non chauffé, longueur cuivre, accès groupe extérieur',
                        ],
                        [
                            'Maison ou appartement familial avec régulation multizone pièce par pièce (type Airzone / Koolnova)',
                            'Environ 9 500 € à 15 500 €',
                            'Nombre de registres motorisés, thermostats par chambre, reprise centralisée ou par pièce, pompe de relevage',
                        ],
                        [
                            'Rénovation complexe sans combles ou grande villa (> 130 m², création de faux-plafonds / soffites)',
                            'Environ 13 000 € à 22 000 €+',
                            'Second œuvre plâtrerie/faux-plafond, trappes de visite acoustiques, alimentation triphasée, grilles linéaires architecturales',
                        ],
                    ],
                },
            },
            {
                heading: 'Quels sont les 6 critères techniques vérifiés lors de la visite sur place ?',
                paragraphs: [
                    "Lorsqu'un installateur référencé sur Gainable.fr se déplace chez vous, son chiffrage repose sur six paramètres physiques incontournables :",
                ],
                bullets: [
                    "Le bilan thermique réel : exposition des vitrages, zone climatique (H1, H2, H3), niveau d'isolation des murs et toiture, apports internes.",
                    "L'espace d'encastrement disponible : hauteur libre en faux-plafond (généralement 25 à 35 cm minimum pour l'unité et les plénums) ou nature de la charpente en combles.",
                    "L'architecture aéraulique : diamètre des gaines isolées pour maintenir une vitesse d'air silencieuse et positionnement de la reprise d'air (détalonnage des portes ou reprises dédiées).",
                    "Le mode de régulation : thermostat unique global ou zonification motorisée pièce par pièce permettant d'adapter le débit et la température dans chaque chambre.",
                    "L'évacuation des condensats : écoulement gravitaire naturel (toujours préférable pour le silence et la fiabilité) ou nécessité d'une pompe de relevage.",
                    "L'implantation acoustique de l'unité extérieure : distance avec les limites de propriété, supports anti-vibratiles et protection contre les vents dominants.",
                ],
            },
            {
                heading: 'Pourquoi passer en contact direct sans commission via Gainable.fr ?',
                paragraphs: [
                    "Sur les plateformes de devis généralistes, votre demande est souvent revendue simultanément à 4 ou 5 entreprises. Ce coût d'achat de prospects finit inévitablement répercuté dans les devis ou pousse certains acteurs à rogner sur la qualité des gaines, des plénums et du temps de mise en service.",
                    "Gainable.fr fonctionne à l'inverse : 0 % de commission sur vos travaux et aucun intermédiaire. Vous sélectionnez et contactez directement des frigoristes, installateurs CVC et bureaux d'études thermiques dont le SIRET, l'assurance décennale et les habilitations ont été vérifiés.",
                ],
            },
        ],
        faqs: [
            {
                question: 'La climatisation gainable est-elle éligible à MaPrimeRénov’ en France ?',
                answer:
                    "Une climatisation gainable étant une pompe à chaleur air-air, elle n'ouvre pas droit à MaPrimeRénov' en rénovation individuelle classique. Certaines primes CEE (Certificats d'Économies d'Énergie) restent parfois mobilisables selon le coefficient de performance (SCOP) et les barèmes en vigueur, ce que votre installateur vérifiera lors de l'étude.",
            },
            {
                question: 'Faut-il inclure les travaux de placo (faux-plafond) dans le budget gainable ?',
                answer:
                    "En présence de combles perdus au-dessus des pièces à climatiser, la création d'un faux-plafond n'est souvent pas nécessaire : seules les découpes des bouches et de la reprise sont réalisées. En appartement ou sous dalle béton, il faut prévoir un faux-plafond ou un caisson (soffite) dans le couloir distribuant les pièces adjacentes.",
            },
            {
                question: 'Combien de devis faut-il comparer pour un projet gainable ?',
                answer:
                    "Comparer 2 à 3 propositions établies après visite technique réelle suffit. Comparez toujours à périmètre égal : marque et gamme de l'unité (pression statique disponible), qualité d'isolation des gaines, présence ou non d'une régulation multizone et inclusion d'une trappe d'accès pour la maintenance.",
            },
        ],
        ctaLabel: 'Contacter un installateur vérifié près de chez vous (0 % commission)',
        ctaHref: '/trouver-installateur',
    },
    {
        slug: 'gainable-vs-multisplit-comparatif',
        category: 'Comparatif Technologies',
        readingTime: '5 min',
        title: 'Climatisation gainable invisible ou multi-split mural : comparatif technique complet',
        metaTitle: 'Climatisation Gainable vs Multi-Split : Comparatif Bruit & Confort',
        metaDescription:
            'Comparatif objectif entre climatisation gainable encastrée et système multi-split mural : esthétique, niveau sonore en chambre, travaux, entretien et confort.',
        directAnswer:
            "La climatisation gainable dissimule une seule unité intérieure en combles ou faux-plafond et diffuse l'air par de fines grilles silencieuses, offrant un confort acoustique et esthétique supérieur. Le multi-split mural place un appareil visible dans chaque pièce : il nécessite moins de travaux d'encastrement en rénovation légère, mais génère davantage de souffle direct et d'unités à entretenir.",
        updatedAt: '2026-12-23',
        youtubeVideoId: '00uYCTTrev4',
        youtubeVideoTitle: 'Gainable.fr : Experts CVC, climatisation gainable, bureaux d’études et diagnostics',
        youtubeVideoDescription:
            'Tour d’horizon des technologies de génie climatique : climatisation gainable, split, multi-split, VRV/DRV et dimensionnement thermique.',
        youtubeUploadDate: '2026-09-16T04:58:50+00:00',
        sections: [
            {
                heading: 'Quelles différences fondamentales entre un réseau gainable et un multi-split ?',
                paragraphs: [
                    "Les deux solutions reposent sur la même technologie thermodynamique : une pompe à chaleur air-air Inverter capable de rafraîchir l'été et de chauffer l'hiver. La différence réside dans le mode de distribution de l'air à l'intérieur du logement.",
                    "Dans un multi-split, l'unité extérieure alimente par liaisons frigorifiques 2 à 5 unités murales (ou consoles) fixées directement dans les chambres et le séjour. Dans un système gainable, l'unité extérieure alimente un caisson centralisé caché, qui distribue l'air traité via un réseau de gaines aérauliques isolées.",
                ],
                table: {
                    caption: 'Tableau comparatif : Climatisation Gainable vs Multi-Split Mural',
                    headers: ['Critère', 'Climatisation Gainable', 'Multi-Split Mural'],
                    rows: [
                        [
                            'Impact visuel intérieur',
                            'Quasi invisible (uniquement grilles linéaires ou diffuseurs affleurants)',
                            'Un bloc mural de ~80 à 95 cm visible au-dessus de chaque mur',
                        ],
                        [
                            'Confort acoustique en chambre',
                            'Très silencieux si réseau bien dimensionné (moteur déporté hors de la chambre)',
                            'Ventilateur présent dans la chambre (~19 à 28 dB(A) selon vitesse)',
                        ],
                        [
                            'Homogénéité de la température',
                            'Diffusion douce sans sensation de courant d’air direct',
                            'Brassage plus direct à proximité du split',
                        ],
                        [
                            'Contraintes de pose',
                            'Nécessite combles accessibles ou création de faux-plafond / soffite couloir',
                            'Pose rapide par percement mural et goulottes ou saignées',
                        ],
                        [
                            'Entretien courant',
                            '1 seul filtre centralisé à nettoyer (sur grille de reprise ou caisson)',
                            'Filtres et bacs à condensats à nettoyer dans chaque unité murale',
                        ],
                    ],
                },
            },
            {
                heading: 'Dans quels cas privilégier le gainable plutôt que le multi-split ?',
                paragraphs: [
                    "Le gainable s'impose dès lors que vous traitez 3 pièces ou plus et que la configuration du logement offre un volume technique (combles perdus, dégagement central abaissable en faux-plafond ou construction neuve). Il valorise fortement le bien immobilier car il s'intègre à l'architecture sans encombrer les murs.",
                    "À l'inverse, le split ou bi-split reste pertinent lorsqu'il s'agit d'équiper uniquement une pièce isolée (bureau, véranda, salon seul) ou dans un appartement ancien à plafond bas (< 2,40 m) sans couloir permettant de créer un soffite de distribution.",
                ],
            },
            {
                heading: 'Peut-on combiner gainable pour les chambres et split ou console ailleurs ?',
                paragraphs: [
                    "Oui. Sur certains groupes extérieurs multi-sorties (Daikin, Mitsubishi Electric, Toshiba, Hitachi), un frigoriste peut concevoir une installation hybride : par exemple un petit gainable ultra-discret desservant l'espace nuit via le faux-plafond du couloir, associé à une console ou un mural dans des combles aménagés à l'étage.",
                ],
            },
        ],
        faqs: [
            {
                question: 'Un système gainable consomme-t-il plus d’électricité qu’un multi-split ?',
                answer:
                    "À puissance équivalente et avec un réseau de gaines correctement isolé (classe R suffisante en combles non chauffés) complété par une régulation multizone, la consommation est très proche voire optimisée grâce à l'arrêt automatique des zones inoccupées.",
            },
            {
                question: 'Comment accède-t-on à l’unité gainable en cas de maintenance ?',
                answer:
                    "En combles accessibles, le technicien intervient par la trappe de combles sur un platelage sécurisé. En faux-plafond, l'installateur prévoit obligatoirement une trappe de visite dimensionnée au droit de la carte électronique, de la turbine et du bac à condensats.",
            },
        ],
        ctaLabel: 'Faire étudier la faisabilité par un frigoriste local',
        ctaHref: '/trouver-installateur',
    },
    {
        slug: 'regulation-multizone-airzone-gainable',
        category: 'Régulation & Économies',
        readingTime: '5 min',
        title: 'Régulation multizone (Airzone, Koolnova) sur climatisation gainable : comment ça fonctionne ?',
        metaTitle: 'Régulation Multizone Airzone sur Climatisation Gainable : Guide CVC',
        metaDescription:
            'Fonctionnement technique de la zonification (Airzone, Koolnova) sur climatisation gainable : plénum motorisé, thermostats par pièce, confort et économies.',
        directAnswer:
            "La régulation multizone (telle qu'Airzone ou Koolnova) équipe la sortie de l'unité gainable d'un plénum à registres motorisés relié à un thermostat dans chaque pièce. Chaque volet s'ouvre ou se ferme selon la consigne de la chambre tout en dialoguant avec la carte Inverter de la pompe à chaleur pour moduler sa puissance et réduire la consommation.",
        updatedAt: '2026-12-23',
        youtubeVideoId: '3bDj-I9hohs',
        youtubeVideoTitle: 'Gainable.fr | La plateforme des experts en climatisation gainable et pompe à chaleur',
        youtubeVideoDescription:
            'Mise en relation directe avec des spécialistes de la climatisation gainable et de la régulation multizone connectée en France.',
        youtubeUploadDate: '2026-11-29T06:27:56+00:00',
        sections: [
            {
                heading: 'Pourquoi un gainable sans zonification montre vite ses limites ?',
                paragraphs: [
                    "Sur un gainable mono-zone classique, un seul thermostat (souvent placé dans le séjour) pilote toute la maison. Lorsque le salon exposé plein sud demande du rafraîchissement à 23 °C, l'air froid est soufflé simultanément dans la chambre d'enfant exposée au nord, au risque de la sur-refroidir. L'hiver, une cheminée ou une baie vitrée ensoleillée au salon coupe le chauffage alors que les chambres restent fraîches.",
                    "La zonification résout définitivement ce déséquilibre en transformant un réseau centralisé unique en 3 à 8 zones thermiques indépendantes.",
                ],
            },
            {
                heading: 'Quels sont les composants d’un système gainable multizone bien conçu ?',
                paragraphs: [
                    "Une régulation multizone moderne ne se contente pas de fermer des clapets mécaniques ; elle communique nativement avec le protocole constructeur de l'unité intérieure :",
                ],
                bullets: [
                    "Le plénum motorisé isolé : fixé sur le soufflage du gainable, il intègre un registre circulaire motorisé par gaine.",
                    "La passerelle de communication constructeur : connectée au bus de données de la machine (Daikin, Mitsubishi Electric, Atlantic, Hitachi, Panasonic, Toshiba), elle ajuste automatiquement la vitesse du ventilateur et la fréquence du compresseur Inverter.",
                    "Les thermostats de zone (filaires ou radio) : placés dans chaque pièce de vie et chaque chambre, ils mesurent la température et l'hygrométrie locales.",
                    "La gestion de la surpression aéraulique (Q-Adapt / Bypass proportionnel) : évite tout sifflement dans les grilles lorsqu'une seule petite chambre est en demande.",
                ],
            },
            {
                heading: 'Mono-zone vs Multizone : que choisir selon votre logement ?',
                paragraphs: [
                    "Le tableau suivant résume les cas d'usage recommandés par les bureaux d'études et installateurs CVC :",
                ],
                table: {
                    caption: 'Comparaison entre gainable mono-zone et gainable multizone régulé',
                    headers: ['Paramètre', 'Gainable Mono-Zone', 'Gainable Multizone (type Airzone)'],
                    rows: [
                        [
                            'Usage idéal',
                            'Plateau ouvert (open-space, commerce, séjour/cuisine seul)',
                            'Maison ou appartement avec séjour + plusieurs chambres/bureau',
                        ],
                        [
                            'Réglage des températures',
                            '1 seule consigne globale pour toutes les bouches',
                            'Consigne individuelle au demi-degré dans chaque pièce (ex. 19 °C nuit, 21 °C salon)',
                        ],
                        [
                            'Sobriété énergétique',
                            'Souffle aussi dans les pièces inoccupées',
                            'Coupure totale des chambres d’amis ou bureaux vides + modulation Inverter',
                        ],
                        [
                            'Pilotage connecté',
                            'Télécommande constructeur globale',
                            'Application mobile par pièce, programmation horaire par zone et domotique',
                        ],
                    ],
                },
            },
        ],
        faqs: [
            {
                question: 'Peut-on ajouter un système Airzone sur un gainable déjà installé ?',
                answer:
                    "Oui, dans la majorité des cas si les combles ou le faux-plafond permettent d'accéder au plénum de soufflage existant et si l'unité intérieure dispose d'un port de communication compatible. Un frigoriste vérifiera la référence exacte de votre unité intérieure.",
            },
            {
                question: 'Thermostats filaires ou radio sans fil : que privilégier ?',
                answer:
                    "En construction neuve ou rénovation lourde, le câblage filaire bus évite tout remplacement de piles sur 15 ans. En rénovation dans une maison habitée, les thermostats radio offrent une pose propre sans saignée dans les cloisons.",
            },
        ],
        ctaLabel: 'Trouver un installateur spécialiste Gainable & Airzone',
        ctaHref: '/trouver-installateur',
    },
    {
        slug: 'verifier-installateur-climatisation-certifications',
        category: 'Réglementation & Confiance',
        readingTime: '6 min',
        title: 'Comment vérifier un installateur de climatisation en France ? Attestation fluides, Décennale et RGE',
        metaTitle: 'Vérifier un Installateur de Climatisation : F-Gaz, Décennale & RGE',
        metaDescription:
            "Les 4 vérifications légales obligatoires avant de signer un devis de climatisation gainable en France : attestation de capacité fluides frigorigènes, décennale CVC et SIRET.",
        directAnswer:
            "En France, la loi interdit à toute entreprise de mettre en service une climatisation ou pompe à chaleur split/gainable sans détenir l'Attestation de capacité à la manipulation des fluides frigorigènes (Catégorie I). Avant toute signature, exigez également l'attestation d'assurance décennale CVC en cours de validité, un SIRET actif et une visite technique réelle.",
        updatedAt: '2026-12-23',
        youtubeVideoId: '3bDj-I9hohs',
        youtubeVideoTitle: 'Gainable.fr | Réseau d’installateurs CVC et frigoristes vérifiés en France',
        youtubeVideoDescription:
            'Comment Gainable.fr contrôle les entreprises de génie climatique (SIRET, assurance décennale, habilitations fluides) et assure une mise en relation directe sans commission.',
        youtubeUploadDate: '2026-11-29T06:27:56+00:00',
        sections: [
            {
                heading: 'Quelles sont les obligations légales strictes pour poser une climatisation en France ?',
                paragraphs: [
                    "La pose et la mise en service d'un système thermodynamique (climatisation gainable, split, VRV/DRV, pompe à chaleur) sont encadrées par le Code de l'environnement (articles R.543-75 et suivants). Faire appel à un poseur non habilité annule immédiatement la garantie constructeur (Daikin, Mitsubishi Electric, Atlantic, Hitachi…) et vous prive de couverture assurantielle en cas de dégât des eaux lié aux condensats ou d'incendie électrique.",
                ],
                bullets: [
                    "L'Attestation de capacité aux fluides frigorigènes (obligatoire) : délivrée pour 5 ans à l'entreprise par un organisme agréé (Socotec, Bureau Veritas, Dekra, Qualiclima…), elle prouve que le personnel est diplômé et dispose de l'outillage étalonné (manomètres, pompe à vide, station de récupération, balance électronique, détecteur de fuites).",
                    "L'Assurance Responsabilité Civile et Décennale mentionnant explicitement le génie climatique / pompe à chaleur : une décennale limitée à la plomberie sanitaire ou à l'électricité générale ne couvre pas toujours une installation de climatisation gainable encastrée.",
                    "Un numéro SIRET actif et un établissement identifiable : privilégiez un artisan implanté dans votre département ou région pour garantir l'entretien périodique et le dépannage rapide.",
                    "La qualification RGE QualiPAC : gage de compétence reconnu et indispensable lorsque des dispositifs CEE ou un couplage pompe à chaleur air-eau entrent dans le projet.",
                ],
            },
            {
                heading: 'Courtiers revendeurs de leads vs Mise en relation directe (Gainable.fr) : quelle différence ?',
                paragraphs: [
                    "Lorsqu'un particulier cherche un installateur sur Internet, il tombe fréquemment sur des formulaires de courtage généralistes sans savoir comment ses coordonnées sont traitées :",
                ],
                table: {
                    caption: 'Comparaison entre une plateforme de revente de leads et l’annuaire direct Gainable.fr',
                    headers: [
                        'Critère pour le client et l’artisan',
                        'Plateformes généralistes de vente de leads',
                        'Annuaire spécialisé Gainable.fr',
                    ],
                    rows: [
                        [
                            'Modèle économique',
                            'Revente payante de la fiche client à 3 à 5 entreprises simultanément',
                            'Mise en relation directe (0 % de commission sur les chantiers)',
                        ],
                        [
                            'Choix du professionnel',
                            'Attribution opaque au plus offrant sans choisir qui vous appelle',
                            'Vous consultez librement la fiche, la ville, les marques et contactez l’expert choisi',
                        ],
                        [
                            'Spécialisation métier',
                            'Tous travaux confondus (fenêtres, toiture, peinture, chauffage)',
                            '100 % dédié au génie climatique (frigoristes, bureaux d’études CVC, diagnostiqueurs)',
                        ],
                        [
                            'Contrôle documentaire',
                            'Souvent déclaratif à l’inscription',
                            'Vérification SIRET, décennale CVC et habilitations professionnelles (Label Expert Vérifié)',
                        ],
                    ],
                },
            },
            {
                heading: 'Les 4 signaux d’alerte qui doivent vous faire refuser un devis',
                paragraphs: [
                    "Sur le terrain, quatre pratiques permettent de repérer immédiatement une démarche peu sérieuse :",
                ],
                bullets: [
                    "Un devis ferme envoyé par e-mail ou téléphone sans aucune visite technique de vos combles, tableaux électriques et emplacements extérieurs.",
                    "L'absence du numéro d'attestation de capacité fluides frigorigènes et des coordonnées de l'assureur décennal sur le devis.",
                    "Une puissance en kW jetée au hasard sans détail pièce par pièce ni mention du traitement de la reprise d'air.",
                    "Un démarchage téléphonique agressif promettant une climatisation quasi gratuite via de fausses aides d'État.",
                ],
            },
        ],
        faqs: [
            {
                question: 'Peut-on acheter sa climatisation gainable soi-même sur Internet et la monter seul ?',
                answer:
                    "En France, un distributeur n'a légalement le droit de vendre un équipement préchargé en fluide frigorigène à un particulier que si ce dernier fournit un contrat signé de mise en service conclu avec un professionnel titulaire de l'attestation de capacité (CERFA dédié). De plus, la majorité des artisans refusent de poser du matériel non fourni par leurs soins pour des raisons de garantie décennale et SAV.",
            },
            {
                question: 'Comment fonctionne le label Expert Vérifié sur Gainable.fr ?',
                answer:
                    "Avant d'attribuer le badge Expert Vérifié sur une fiche entreprise, Gainable.fr contrôle l'existence légale active (SIRET), l'attestation d'assurance décennale couvrant les activités CVC/thermiques ainsi que les certificats de capacité fluides frigorigènes ou qualifications RGE/DPE selon le métier.",
            },
        ],
        ctaLabel: 'Consulter l’annuaire des experts CVC vérifiés en France',
        ctaHref: '/trouver-installateur',
    },
    {
        slug: 'etude-thermique-dimensionnement-gainable',
        category: 'Ingénierie & Bureau d’Études',
        readingTime: '6 min',
        title: 'Pourquoi le bilan thermique et le dimensionnement aéraulique sont indispensables pour un gainable ?',
        metaTitle: 'Étude Thermique & Dimensionnement Climatisation Gainable | Guide CVC',
        metaDescription:
            'Pourquoi la règle empirique des 100 W/m² échoue en climatisation gainable : calcul des charges thermiques, vitesse d’air en gaine, pression statique et reprise.',
        directAnswer:
            "Dimensionner une climatisation gainable avec un ratio approximatif de 100 W/m² conduit presque toujours à de l'inconfort acoustique ou thermique. Une étude thermique et aéraulique calcule les déperditions et apports solaires pièce par pièce, sélectionne une unité ayant la bonne pression statique (Pa) et calibre le diamètre des gaines pour maintenir un souffle inaudible sous 2,5 m/s.",
        updatedAt: '2026-12-23',
        youtubeVideoId: '00uYCTTrev4',
        youtubeVideoTitle: 'Gainable.fr : Bureaux d’études thermiques CVC, RE2020 et installateurs gainables',
        youtubeVideoDescription:
            'Collaboration entre bureaux d’études thermiques CVC et installateurs frigoristes pour le dimensionnement aéraulique, la RE2020 et les systèmes gainables.',
        youtubeUploadDate: '2026-09-16T04:58:50+00:00',
        sections: [
            {
                heading: 'Pourquoi le calcul approximatif « 100 W par m² » est une erreur en génie climatique ?',
                paragraphs: [
                    "Une maison récente conforme à la RE2020 (ou RT2012 bien isolée) peut n'avoir besoin que de 35 à 55 W/m² en chauffage, tout en subissant de forts apports solaires d'été si elle possède une grande baie vitrée exposée sud-ouest sans brise-soleil. À l'inverse, une bâtisse ancienne sous toiture peu isolée peut exiger plus de 110 W/m².",
                    "Surdimensionner une pompe à chaleur gainable provoque des courts-cycles (arrêts/redémarrages incessants du compresseur qui usent la machine et dégradent la déshumidification d'été) ainsi qu'un débit d'air excessif impossible à passer silencieusement dans un réseau domestique.",
                ],
            },
            {
                heading: 'Les 4 paramètres clés d’un dimensionnement aéraulique réussi',
                paragraphs: [
                    "Au-delà de la puissance frigorifique et calorifique en kilowatts (kW), la réussite d'un gainable repose à 80 % sur l'aéraulique :",
                ],
                table: {
                    caption: 'Paramètres aérauliques contrôlés par un bureau d’études CVC ou un frigoriste expert',
                    headers: ['Paramètre technique', 'Objectif de conception', 'Conséquence si mal calculé'],
                    rows: [
                        [
                            'Vitesse de l’air dans les gaines secondaires (chambres)',
                            'Maintenir une vitesse modérée (~2,0 à 3,0 m/s en conduit souple isolé tendu)',
                            'Sifflement permanent dans les grilles et vibrations nocturnes',
                        ],
                        [
                            'Pression statique disponible (Pa) de l’unité intérieure',
                            'Adapter la gamme (basse, moyenne ou haute pression : 30 à 150 Pa) aux pertes de charge du réseau',
                            'Les pièces les plus éloignées du caisson ne reçoivent presque plus d’air',
                        ],
                        [
                            'Dimensionnement de la reprise d’air',
                            'Surface libre de reprise au moins équivalente au débit total soufflé + transit d’air libre',
                            'Mise en dépression du caisson, bruit sourd à la grille de reprise et chute du rendement',
                        ],
                        [
                            'Isolation thermique des gaines en combles perdus',
                            'Laine minérale haute épaisseur (25 à 50 mm selon passage en volume hors enveloppe)',
                            'Condensation extérieure sur les gaines l’été (taches au plafond) et pertes thermiques l’hiver',
                        ],
                    ],
                },
            },
            {
                heading: 'Quand faire intervenir un bureau d’études thermiques CVC indépendant ?',
                paragraphs: [
                    "Pour une construction neuve (conformité RE2020), une rénovation globale d'ampleur, une villa d'architecte à grandes hauteurs sous plafond ou un local tertiaire (bureaux, commerce, hôtel, cabinet médical avec VRV/DRV et centrale de traitement d'air), faire réaliser un plan d'exécution aéraulique par un bureau d'études CVC avant de consulter les entreprises garantit que tous les artisans chiffrent exactement le même cahier des charges.",
                    "Gainable.fr référence sur une même plateforme à la fois des bureaux d'études thermiques spécialisés, des diagnostiqueurs DPE/audit énergétique et des installateurs frigoristes sur toute la France.",
                ],
            },
        ],
        faqs: [
            {
                question: 'Faut-il une grille de reprise dans chaque chambre ou une reprise centralisée dans le couloir ?',
                answer:
                    "Une reprise centralisée dans le dégagement fonctionne bien si les portes des chambres disposent d'un détalonnage suffisant (environ 1,5 à 2 cm sous porte) ou de grilles de transfert acoustiques. Pour une isolation phonique totale entre chambres avec portes acoustiques étanches, une reprise dédiée par pièce est fortement recommandée.",
            },
            {
                question: 'Une climatisation gainable remplace-t-elle la VMC de la maison ?',
                answer:
                    "Non. Le gainable recycle et traite thermiquement l'air intérieur des pièces sèches, tandis que la VMC (simple ou double flux) extrait l'air vicié et l'humidité des pièces d'eau (cuisine, salle de bain, WC) pour renouveler l'air hygiénique du logement. Les deux systèmes sont complémentaires.",
            },
        ],
        ctaLabel: 'Contacter un bureau d’études thermiques CVC ou un installateur',
        ctaHref: '/bureau-etude',
    },
];

export function getAeoGuideBySlug(slug: string): AeoGuide | undefined {
    return AEO_GUIDES.find((g) => g.slug === slug);
}
