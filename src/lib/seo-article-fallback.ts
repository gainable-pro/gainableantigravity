import slugify from "slugify";

function capitalizeWords(s: string): string {
    return s
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w))
        .join(" ");
}

function extractTargetCityFromTopic(topic: string, fallbackCity: string): string {
    // Match "à Lyon", "a lyon", "sur Marseille", "près de Bordeaux", "en région de Nantes"
    const m = topic.match(
        /\b(?:à|a|sur|vers|dans|près de|pres de|autour de)\s+([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]{2,}(?:\s+(?:sur|en|les|lès|le|la|du|de|des|-)\s*[A-Za-zÀ-ÖØ-öø-ÿ'-]{2,})?)/i
    );
    if (m && m[1]) {
        const candidate = m[1].trim();
        const stopWords = new Set([
            "difficulte",
            "dificulte",
            "carrotage",
            "carottage",
            "gainable",
            "climatisation",
            "airzone",
            "maison",
            "appartement",
            "combles",
            "plafond",
        ]);
        const firstWord = candidate.split(/\s+/)[0].toLowerCase();
        if (!stopWords.has(firstWord)) {
            return capitalizeWords(firstWord.length >= 3 ? firstWord : candidate);
        }
    }
    return fallbackCity || "votre secteur";
}

function extractTechnicalHighlights(topic: string): {
    cleanSubjectTitle: string;
    equipmentNote: string;
    constraintNote: string;
} {
    const clean = topic.replace(/\s+/g, " ").trim();
    const hasAirzone = /airzone/i.test(clean);
    const modelMatch = clean.match(/\b(FBA\s?\d+|FDQ\s?\d+|PEAD[-\w]*|SEZ[-\w]*|ARXG[-\w]*|RAV[-\w]*|VRV|DRV)\b/i);
    const hasCarottage = /carot+age|dificult|difficult|b[eé]ton|poutre|passage/i.test(clean);

    const modelStr = modelMatch ? modelMatch[1].toUpperCase() : "unité gainable moyenne pression Inverter";
    const airzoneStr = hasAirzone
        ? "associée à une régulation multizone intelligente Airzone (plénum motorisé et thermostats pièce par pièce)"
        : "associée à une régulation multizone par registres motorisés indépendants";
    const constraintStr = hasCarottage
        ? "Le chantier intègre également des contraintes structurelles spécifiques de percement et de carottage (voiles béton, poutres porteuses ou traversées de dalles) nécessitant un repérage préalable des réseaux et un dimensionnement aéraulique sur mesure."
        : "L'intégration en faux-plafond ou en combles exige un dimensionnement aéraulique rigoureux des gaines isolées et des plénums afin de garantir un fonctionnement quasi inaudible sous les 22 dB(A).";

    return {
        cleanSubjectTitle: capitalizeWords(clean),
        equipmentNote: `${modelStr} ${airzoneStr}`,
        constraintNote: constraintStr,
    };
}

export function buildExpertFallbackSeoArticle(params: {
    topic: string;
    companyName: string;
    baseCity: string;
    expertType: string;
}) {
    const city = extractTargetCityFromTopic(params.topic, params.baseCity || "France");
    const company = params.companyName || "Expert Vérifié Gainable.fr";
    const tech = extractTechnicalHighlights(params.topic);
    const isDiag = params.expertType === "diagnostics_dpe";
    const isBet = params.expertType === "bureau_detude";

    if (isDiag) {
        const title = `Diagnostic Immobilier & Audit Énergétique à ${city} : ${tech.cleanSubjectTitle}`;
        return {
            title,
            slug: slugify(`${title}-${Date.now().toString(36).slice(-4)}`, { lower: true, strict: true }),
            targetCity: city,
            metaDesc: `${company} réalise vos diagnostics immobiliers certifiés (DPE, Audit énergétique, Amiante, Gaz, Électricité) à ${city}. Devis direct sans intermédiaire.`.slice(0, 158),
            introduction: `Pour sécuriser une vente, une mise en location ou un projet de rénovation globale à ${city}, la réalisation d'un dossier de diagnostic technique (DDT) complet et opposable constitue une étape réglementaire incontournable. L'entreprise certifiée ${company} accompagne les propriétaires, agences immobilières, syndics et notaires sur ${city} avec une expertise rigoureuse couvrant le DPE, l'audit énergétique réglementaire et l'ensemble des contrôles obligatoires.`,
            imagePrompt: `Photographie réaliste d'un diagnostiqueur immobilier certifié réalisant un contrôle thermique et DPE dans une maison moderne à ${city}`,
            secondaryImagePrompt: `Gros plan professionnel sur une caméra thermique et les instruments de mesure d'un diagnostiqueur immobilier`,
            imageUrl: "",
            sections: [
                {
                    title: `Quels sont les diagnostics immobiliers obligatoires pour votre bien à ${city} ?`,
                    content: `<p>À ${city}, la constitution d'un Dossier de Diagnostic Technique (DDT) dépend de l'année de construction du bâtiment, de l'ancienneté des installations intérieures et de la nature de la transaction (vente ou bail d'habitation). Selon l'expertise de <strong>${company}</strong>, le Diagnostic de Performance Énergétique (DPE) opposable sur 10 ans reste la pierre angulaire de toute mise sur le marché, complété par l'état d'amiante (permis avant juillet 1997), le constat de risque d'exposition au plomb (avant 1949), ainsi que les diagnostics gaz et électricité dès que les installations dépassent 15 ans.</p><p>Chaque contrôle effectué par ${company} sur le secteur de ${city} fait l'objet d'un relevé normé sur site, garantissant la protection juridique du vendeur au titre de la garantie des vices cachés et une transparence totale pour l'acquéreur.</p>`,
                },
                {
                    title: `Comment l'audit énergétique éclaire-t-il le futur dimensionnement CVC et pompe à chaleur à ${city} ?`,
                    content: `<p>Au-delà de la simple étiquette énergétique (classes A à G), le DPE et l'audit énergétique réalisés à ${city} fournissent une cartographie précise des déperditions thermiques de l'enveloppe (toiture, menuiseries, ponts thermiques, ventilation). Pour les logements classés E, F ou G, ces calculs constituent la base indispensable avant de consulter un bureau d'études thermiques ou un installateur de climatisation réversible gainable et pompe à chaleur.</p><ul><li><strong>Analyse fine du bâti local :</strong> prise en compte de l'inertie des murs et de l'orientation solaire propre à ${city}.</li><li><strong>Scénarios de travaux chiffrés :</strong> hiérarchisation entre isolation, ventilation et système thermodynamique à haut SCOP.</li><li><strong>Valorisation patrimoniale :</strong> sécurisation de la valeur verte du bien immobilier lors de la négociation.</li></ul>`,
                },
                {
                    title: `Pourquoi mandater directement ${company} sur ${city} sans passer par un comparateur ?`,
                    content: `<p>Faire appel en direct à <strong>${company}</strong> à ${city} via la plateforme des experts vérifiés Gainable.fr permet d'éviter les intermédiaires et revendeurs de leads qui compriment le temps passé sur place au détriment de la précision des mesures. Un métré Carrez ou Boutin rigoureux, une inspection minutieuse des combles et une saisie thermique vérifiée évitent toute contestation notariale et accélèrent la signature du compromis de vente.</p>`,
                },
                {
                    title: `Quels délais et quelles garanties d'assurance pour une intervention à ${city} ?`,
                    content: `<p>L'entreprise <strong>${company}</strong> dispose de l'ensemble des certifications individuelles accréditées COFRAC et d'une assurance responsabilité civile professionnelle dédiée au diagnostic immobilier. Les rapports réglementaires complets, accompagnés de leurs numéros d'enregistrement ADEME officiels pour le DPE et l'audit, sont transmis rapidement après la visite sur ${city} afin de ne jamais retarder vos démarches commerciales ou notariales.</p>`,
                },
            ],
            faq: [
                {
                    question: `Quelle est la durée de validité d'un DPE réalisé à ${city} ?`,
                    response: `Un Diagnostic de Performance Énergétique (DPE) conforme à la méthode 3CL en vigueur est valable 10 ans. ${company} vérifie systématiquement la validité de vos anciens diagnostics avant intervention.`,
                },
                {
                    question: `Quand l'audit énergétique réglementaire devient-il obligatoire lors d'une vente ?`,
                    response: `L'audit énergétique réglementaire est obligatoire pour la vente des maisons individuelles et immeubles en monopropriété classés F ou G, et s'étend aux logements classés E selon le calendrier légal en vigueur.`,
                },
                {
                    question: `Comment prendre rendez-vous directement avec ${company} à ${city} ?`,
                    response: `Les coordonnées téléphoniques et le formulaire direct de ${company} sont accessibles en clair et sans commission sur sa fiche officielle Gainable.fr.`,
                },
            ],
        };
    }

    if (isBet) {
        const title = `Bureau d'Études Thermiques & Ingénierie CVC à ${city} : ${tech.cleanSubjectTitle}`;
        return {
            title,
            slug: slugify(`${title}-${Date.now().toString(36).slice(-4)}`, { lower: true, strict: true }),
            targetCity: city,
            metaDesc: `Étude thermique RE2020, dimensionnement CVC, gainable et VRV à ${city} par ${company}. Ingénierie indépendante et contact direct.`.slice(0, 158),
            introduction: `La réussite d'un projet de construction neuve, de réhabilitation tertiaire ou d'intégration CVC haute performance à ${city} repose avant tout sur la précision des calculs thermiques et aérauliques en amont du chantier. Le bureau d'études ${company} accompagne maîtres d'ouvrage, architectes et installateurs sur ${city} pour garantir conformité RE2020, confort quatre saisons et sobriété énergétique.`,
            imagePrompt: `Ingénieur thermicien en bureau d'études analysant des plans CVC et courbes thermiques RE2020 à ${city}`,
            secondaryImagePrompt: `Plans techniques d'un réseau aéraulique gainable et modélisation thermique 3D`,
            imageUrl: "",
            sections: [
                {
                    title: `Pourquoi réaliser un calcul précis des charges thermiques et aérauliques à ${city} ?`,
                    content: `<p>À ${city}, le sous-dimensionnement ou le surdimensionnement d'une installation de génie climatique (gainable, VRV/DRV, pompe à chaleur air-eau ou centrale de traitement d'air) entraîne des cycles courts, une surconsommation électrique et un inconfort acoustique. Le bureau d'études <strong>${company}</strong> modélise pièce par pièce les déperditions hivernales (norme EN 12831) et les apports solaires estivaux afin de définir la puissance nominale exacte et les débits d'air optimaux.</p><p>${tech.constraintNote}</p>`,
                },
                {
                    title: `Comment intégrer les exigences RE2020 et les contraintes techniques du bâti à ${city} ?`,
                    content: `<p>Les indicateurs Bbio, Cep, Cep,nr et DH (degrés-heures d'inconfort d'été) imposent aujourd'hui une synergie complète entre l'enveloppe thermique, la protection solaire et les équipements CVC. Sur le secteur de ${city}, <strong>${company}</strong> conçoit des schémas d'implantation réalistes tenant compte des hauteurs de plénum disponibles, des réservations de carottage dans les structures porteuses et de l'équilibrage des pertes de charge.</p>`,
                },
                {
                    title: `Quel accompagnement ${company} apporte-t-il aux architectes et installateurs CVC ?`,
                    content: `<p>En intervenant en toute neutralité vis-à-vis des fabricants, <strong>${company}</strong> produit des cahiers des clauses techniques particulières (CCTP), des bilans de puissance et des plans de réservations fluides/aérauliques directement exploitables par les entreprises d'exécution à ${city}. Cette méthodologie sécurise le chiffrage, élimine les imprévus de chantier et garantit la performance réelle à la réception.</p>`,
                },
            ],
            faq: [
                {
                    question: `À quel moment solliciter ${company} pour un projet à ${city} ?`,
                    response: `Idéalement dès la phase esquisse ou avant-projet (APS/APD) afin d'anticiper les réservations techniques, faux-plafonds et passages de gaines sans surcoût structurel.`,
                },
                {
                    question: `Une étude de dimensionnement CVC est-elle utile en rénovation ?`,
                    response: `Oui : elle évite d'installer une machine surdimensionnée après isolation et garantit des vitesses d'air silencieuses dans chaque bouche de soufflage.`,
                },
                {
                    question: `Comment contacter directement ${company} sur ${city} ?`,
                    response: `Vous pouvez joindre ${company} en direct et sans intermédiaire depuis sa fiche vérifiée sur Gainable.fr.`,
                },
            ],
        };
    }

    // Default: Installateur Climatisation Gainable / CVC (ex: FBA100 + Airzone 6 + Lyon + difficulté carottage)
    const title = `Installation Climatisation Gainable à ${city} : Étude Technique & Chantier (${tech.cleanSubjectTitle})`;
    return {
        title,
        slug: slugify(`installation-climatisation-gainable-${city}-${Date.now().toString(36).slice(-4)}`, {
            lower: true,
            strict: true,
        }),
        targetCity: city,
        metaDesc: `Installation de climatisation gainable réversible (${tech.equipmentNote.slice(0, 55)}) à ${city} par ${company}, expert vérifié RGE. Étude et devis direct.`.slice(0, 158),
        introduction: `Installer une climatisation gainable réversible à ${city} exige une maîtrise technique pointue, tant sur le dimensionnement aéraulique que sur l'adaptation aux contraintes structurelles du bâtiment. Spécialiste reconnu du génie climatique, ${company} met en œuvre des solutions encastrées haute performance — notamment ${tech.equipmentNote} — pour offrir un confort thermique quatre saisons totalement invisible et silencieux à ${city}.`,
        imagePrompt: `Photographie architecturale réaliste d'un salon contemporain à ${city} équipé de grilles de diffusion linéaires discrètes pour climatisation gainable encastrée`,
        secondaryImagePrompt: `Photographie technique propre d'une unité intérieure gainable moyenne pression avec plénum motorisé Airzone et gaines isolées en faux-plafond`,
        imageUrl: "",
        sections: [
            {
                title: `Comment réussir l'intégration d'une climatisation gainable (${tech.equipmentNote.split(" ")[0]}) à ${city} ?`,
                content: `<p>À ${city}, face aux épisodes caniculaires estivaux de plus en plus marqués et aux besoins de chauffage réversible économique en hiver, la climatisation gainable s'impose comme la solution de référence en maison individuelle comme en plateau tertiaire. Selon l'entreprise spécialisée <strong>${company}</strong> intervenant à ${city}, le choix d'une ${tech.equipmentNote} permet d'atteindre d'excellents rendements saisonniers (SEER élevé en rafraîchissement et SCOP performant en mode pompe à chaleur) tout en conservant une pression statique disponible adaptée aux réseaux de gaines complexes.</p><p>Contrairement aux splits muraux apparents, l'ensemble du groupe intérieur disparaît dans les combles ou un faux-plafond technique : seules de fines grilles linéaires de soufflage et de reprise restent visibles dans les pièces de vie.</p>`,
            },
            {
                title: `Comment gérer les contraintes de passage de réseaux et les difficultés de carottage sur chantier à ${city} ?`,
                content: `<p>${tech.constraintNote}</p><p>Sur le bâti ancien, les immeubles en béton armé ou les villas à niveaux multiples autour de ${city}, <strong>${company}</strong> procède systématiquement à une visite technique approfondie avant travaux :</p><ul><li><strong>Repérage structurel précis :</strong> vérification des murs porteurs, poutres béton, planchers hourdis et cheminements des liaisons frigorifiques et d'évacuation des condensats (pompe de relevage sécurisée ou écoulement gravitaire).</li><li><strong>Carottage propre au diamant :</strong> réalisation des percements à eau ou à sec avec aspiration haute efficacité pour préserver l'intégrité structurelle et la propreté des lieux occupés.</li><li><strong>Calfeutrement acoustique et thermique :</strong> rebouchage coupe-feu et manchonnage isolant anti-condensation sur chaque traversée de paroi.</li></ul>`,
            },
            {
                title: `Quels avantages apporte la régulation multizone pièce par pièce type Airzone à ${city} ?`,
                content: `<p>Coupler une unité gainable Inverter à un système de zonification motorisé (jusqu'à 6 zones indépendantes ou plus via plénum motorisé Airzone) transforme radicalement le confort quotidien et la sobriété énergétique d'un logement à ${city}. Chaque chambre, bureau et séjour dispose de son propre thermostat mural ou radio permettant de régler la température au demi-degré près.</p><p>Lorsqu'une zone atteint sa consigne, son registre motorisé se referme automatiquement et la carte de communication adapte en temps réel la vitesse du ventilateur ainsi que la fréquence du compresseur Inverter. Résultat constaté par <strong>${company}</strong> : jusqu'à 30 % d'économies d'électricité supplémentaires par rapport à un gainable monozone classique et un niveau sonore inférieur à 20-22 dB(A) dans les chambres la nuit.</p>`,
            },
            {
                title: `Quel budget prévoir pour une installation de climatisation gainable complète à ${city} ?`,
                content: `<p>Le tarif d'une installation complète de climatisation gainable réversible de qualité professionnelle à ${city} — incluant l'unité extérieure et intérieure de marque reconnue (Daikin, Mitsubishi Electric, Toshiba), le plénum de régulation multizone Airzone, le réseau aéraulique isolé, les grilles architecturales, les travaux de faux-plafond ou de carottage technique et la mise en service par un frigoriste certifié — se situe dans une fourchette réaliste comprise entre <strong>10 000 € et 20 000 € TTC</strong> selon la surface, le nombre de zones et la complexité structurelle du bâtiment.</p><p><strong>${company}</strong> réalise un chiffrage transparent et détaillé après relevé technique sur site à ${city}, couvert par l'assurance décennale et l'attestation de capacité de manipulation des fluides frigorigènes.</p>`,
            },
            {
                title: `Pourquoi confier votre projet gainable à ${company}, professionnel vérifié à ${city} ?`,
                content: `<p>Choisir <strong>${company}</strong> en direct via Gainable.fr à ${city}, c'est échanger sans aucun intermédiaire ni revente de contact avec une entreprise qualifiée dont les assurances, l'immatriculation et le savoir-faire frigorifique ont été vérifiés. De l'étude de dimensionnement thermique initiale jusqu'à l'équilibrage final des débits d'air et au contrat de maintenance préventive, ${company} demeure votre interlocuteur unique sur ${city} et son agglomération.</p>`,
            },
        ],
        faq: [
            {
                question: `Quel est le prix moyen d'un système gainable complet avec régulation multizone Airzone à ${city} ?`,
                response: `Pour une installation complète et pérenne (matériel Inverter, plénum motorisé multizone Airzone, réseau de gaines isolées, grilles de diffusion, carottages éventuels et mise en service certifiée), le budget démarre à partir de 10 000 € et évolue généralement entre 10 000 € et 20 000 € selon le nombre de pièces et les contraintes techniques du chantier à ${city}.`,
            },
            {
                question: `Peut-on installer un gainable lorsqu'il y a des murs porteurs en béton nécessitant un carottage ?`,
                response: `Oui, sous réserve d'une visite technique préalable réalisée par ${company} pour valider l'emplacement des réservations hors zones de précontrainte et effectuer un carottage diamant propre, suivi d'une isolation phonique et thermique soignée des traversées.`,
            },
            {
                question: `Quelle hauteur de faux-plafond faut-il prévoir pour encastrer une unité type FBA100 et son plénum ?`,
                response: `Une unité gainable moyenne pression compacte affiche généralement environ 245 mm d'épaisseur, soit une réservation de faux-plafond d'environ 28 à 32 cm dans la zone technique (couloir, dégagement, buanderie ou WC), permettant de conserver toute la hauteur sous plafond dans le salon et les chambres.`,
            },
        ],
    };
}
