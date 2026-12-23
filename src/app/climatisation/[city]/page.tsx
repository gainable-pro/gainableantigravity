import { CITIES_100 } from "@/data/cities-100";
import { CITIES_EXTENDED } from "@/data/cities-extended";
import { CITIES_MEDIUM } from "@/data/cities-medium";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle, MapPin, ShieldCheck, Star, Wrench, HelpCircle, Info, Timer, Euro, Building2, Zap, TrendingUp, Sparkles, Fan, Snowflake, ShieldAlert, Award } from "lucide-react";
import { ContactWizard } from "@/components/features/contact/contact-wizard";
import { prisma, withDbRetry } from "@/lib/prisma";
import { InternationalLeadForm } from "@/components/features/contact/forms/international-form";
import fs from 'fs';
import path from 'path';
import { InternalLinking } from "@/components/features/seo/internal-linking";
import { getMoroccoCityProfile } from "@/data/morocco-cities-profiles";
import { unstable_cache } from "next/cache";
import { ItemListJsonLd } from "@/components/seo/JsonLd";
import { GainableCountryCode } from "@/lib/seo-directory";
import {
    capitalizeSentence,
    DEDUPED_ALL_CITIES,
    findNearbyHvacExpertsForCity,
    getGeographicNeighborCities,
    resolveTerritoryConfig,
    shouldIndexCityPage,
} from "@/lib/local-seo-engine";

// Force SSG for these pages (24h ISR to prevent crawler storms from exhausting Supabase Disk IO)
export const dynamic = 'force-static';
export const revalidate = 86400;

const SYSTEM_SLUGS_CONST = ['gainable-fr', 'redaction-gainable', 'bureau-etude-gainable'];

const getCachedCitySeoPool = unstable_cache(
    async () => {
        const experts = await prisma.expert.findMany({
            where: {
                status: 'active',
                slug: { notIn: SYSTEM_SLUGS_CONST },
            },
            orderBy: [
                { is_labeled: 'desc' },
                { created_at: 'desc' },
            ],
            select: {
                id: true,
                nom_entreprise: true,
                ville: true,
                code_postal: true,
                adresse: true,
                pays: true,
                telephone: true,
                lat: true,
                lng: true,
                is_labeled: true,
                logo_url: true,
                slug: true,
                expert_type: true,
                photos: { take: 1, select: { photo_url: true } },
                certifications: { select: { value: true } },
            },
        });

        const artisanIds = experts.map((e) => e.id);
        const artisanArticles =
            artisanIds.length > 0
                ? await prisma.article.findMany({
                      where: {
                          status: 'PUBLISHED',
                          expertId: { in: artisanIds },
                      },
                      orderBy: { createdAt: 'desc' },
                      take: 300,
                      select: {
                          id: true,
                          title: true,
                          slug: true,
                          mainImage: true,
                          introduction: true,
                          targetCity: true,
                          expert: { select: { slug: true, code_postal: true } },
                      },
                  })
                : [];
        return { experts, artisanArticles };
    },
    ['city-seo-pool-v4'],
    { revalidate: 3600 }
);

const ALL_CITIES = DEDUPED_ALL_CITIES;

interface PageProps {
    params: Promise<{
        city: string;
    }>;
}

// 1. Generate Static Params for SSG - We only pre-build the top 100 cities to avoid Prisma pool timeouts during Vercel build.
// The other 2,000+ cities will be generated lazily on-demand (ISR) upon first visit.
export async function generateStaticParams() {
    // On-demand ISR avoids hitting Supabase 100+ times during Vercel build while caching every visited city for 24h
    return [];
}

// Deterministic Pseudo-Random Generator based on Slug
function simpleHash(str: string) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash);
}

function pick<T>(seed: number, arr: T[], offset = 0): T {
    return arr[(seed + offset) % arr.length];
}

// 2. SEO Metadata
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { city: citySlug } = await params;
    const city = ALL_CITIES.find(c => c.slug === citySlug);

    if (!city) return {};

    const seed = simpleHash(citySlug);
    const territory = resolveTerritoryConfig(city);
    const moroccoProfile = getMoroccoCityProfile(citySlug);
    const isMorocco = territory.kind === 'MA';
    const isSwitzerland = territory.kind === 'CH';
    const isBelgium = territory.kind === 'BE';
    const isPacific = territory.kind === 'PF_PACIFIC';
    const isDom = territory.kind === 'DOM';

    let isIndexable = false;
    try {
        const { experts: allActiveExperts } = await getCachedCitySeoPool();
        isIndexable = shouldIndexCityPage(city, allActiveExperts, isMorocco);
    } catch {
        isIndexable = shouldIndexCityPage(city, [], isMorocco);
    }

    const robotsDirective = isIndexable
        ? { index: true, follow: true }
        : { index: false, follow: true };

    // Canonical & Domain dynamique : gainable.ma pour les villes marocaines
    const siteDomain = isMorocco ? 'https://www.gainable.ma' : 'https://www.gainable.fr';
    const canonicalUrl = `${siteDomain}/climatisation/${city.slug}`;

    if (moroccoProfile) {
        const rawMaTitle = moroccoProfile.metaTitle.replace(/\s*\|\s*Gainable\.(fr|ma)\s*$/i, '').trim();
        const hasActionIntent = /(installat|soci[eé]t[eé]|entreprise|pose)/i.test(rawMaTitle);
        const commercialMaTitle = hasActionIntent
            ? rawMaTitle
            : /^Climatisation\s+/i.test(rawMaTitle) && rawMaTitle.length <= 52
              ? rawMaTitle.replace(/^Climatisation\s+/i, 'Installation Climatisation ')
              : `Installation Climatisation & Gainable à ${city.name} : Sociétés CVC`;

        const moroccoKeywords = [
            `installation climatisation ${city.name}`,
            `société de climatisation ${city.name}`,
            `entreprise climatisation ${city.name}`,
            `installateur climatisation ${city.name}`,
            `climatisation gainable ${city.name}`,
            `climatisation VRV ${city.name}`,
            `entretien climatisation ${city.name}`,
            `entreprise CVC ${city.name}`,
            `bureau d'étude CVC ${city.name}`,
            `devis climatisation ${city.name} Maroc`,
        ];

        return {
            title: {
                absolute: `${commercialMaTitle} | Gainable.ma`,
            },
            description: moroccoProfile.metaDesc,
            keywords: moroccoKeywords,
            robots: robotsDirective,
            alternates: {
                canonical: canonicalUrl,
            },
            openGraph: {
                title: `${commercialMaTitle} | Gainable.ma`,
                description: moroccoProfile.metaDesc,
                url: canonicalUrl,
                siteName: 'Gainable.ma',
                locale: 'fr_MA',
                type: 'website',
                images: [moroccoProfile.imageHero || '/gainable-fr-climatisation-villa-residentiel.png'],
            }
        };
    }

    const titleChoices = isMorocco ? [
        `Climatisation Gainable & VRV à ${city.name} | Devis & Prix en Dirhams`,
        `Installation Climatisation Réversible à ${city.name} | Spécialiste CVC Maroc`,
        `Climatiseur Gainable & Multi-Split à ${city.name} | Devis Gratuit MAD`,
        `Pose Climatisation Inverter & VRV à ${city.name} | Frigoristes Qualifiés`
    ] : isSwitzerland ? [
        `Climatisation Gainable & PAC à ${city.name} | Devis en CHF & Pros CVC`,
        `Installation Climatisation & Pompe à Chaleur à ${city.name} (Suisse)`,
        `Spécialiste Climatisation Gainable à ${city.name} | Normes MoPEC & Minergie`,
        `Pose Pompe à Chaleur & Climatisation à ${city.name} | Devis Gratuit CHF`
    ] : isBelgium ? [
        `Climatisation Gainable & PAC à ${city.name} | Frigoristes Agréés & PEB`,
        `Installation Climatisation Réversible à ${city.name} (Belgique) | Devis`,
        `Pose Pompe à Chaleur & Climatisation Gainable à ${city.name} | Tarifs`,
        `Installateur HVAC & Climatisation à ${city.name} | Devis Gratuit`
    ] : isPacific ? [
        `Climatisation Gainable & Inverter à ${city.name} | Devis en XPF`,
        `Installation Climatisation Tropicalisée à ${city.name} (${city.region})`,
        `Frigoriste & Climatisation Silencieuse à ${city.name} | Devis Gratuit`
    ] : isDom ? [
        `Climatisation Gainable & Inverter à ${city.name} (${city.zip}) | Devis`,
        `Installation Climatisation Tropicalisée à ${city.name} | Frigoristes`,
        `Pose Climatisation & Déshumidification à ${city.name} (${city.region})`
    ] : [
        `Climatisation Gainable & PAC à ${city.name} (${city.zip}) | Artisans RGE`,
        `Climatisation Réversible à ${city.name} (${city.zip}) | Devis & Tarifs`,
        `Installation Climatisation Gainable à ${city.name} | Étude & Pose`,
        `Pose Pompe à Chaleur & Climatisation à ${city.name} | Devis Gratuit`
    ];

    const descChoices = isMorocco ? [
        `Projet de climatisation à ${city.name} ? Contactez un frigoriste CVC qualifié sur Gainable.ma et obtenez votre devis gratuit en Dirhams (MAD), conforme aux normes RTCM.`,
        `Climatisation gainable et VRV Inverter T3 à ${city.name} : villas, riads et tertiaire. Comparez les devis des installateurs qualifiés au Maroc sans commission.`,
    ] : isSwitzerland ? [
        `Projet de climatisation gainable ou pompe à chaleur à ${city.name} ? Trouvez un spécialiste CVC en Suisse conforme aux normes cantonales MoPEC / Minergie. Devis en CHF.`,
        `Installation de climatisation et PAC réversible à ${city.name} : étude thermique, conformité acoustique OPB et subventions Programme Bâtiments. Devis gratuit en CHF.`,
    ] : isBelgium ? [
        `Besoin d'une climatisation gainable ou pompe à chaleur à ${city.name} ? Comparez les techniciens frigoristes agréés en Belgique (conformité PEB, TVA 6 %). Devis gratuit.`,
        `Installation HVAC, climatisation réversible et PAC à ${city.name} : améliorez votre certificat PEB avec un installateur agréé en Belgique.`,
    ] : (isPacific || isDom) ? [
        `Installation de climatisation gainable et Inverter haute efficacité à ${city.name} (${city.region}). Refroidissement silencieux, déshumidification et protection anti-corrosion.`,
    ] : [
        `Besoin d'une climatisation à ${city.name} (${city.zip}) ? Contactez un installateur CVC ou artisan certifié RGE sur Gainable.fr et obtenez un devis gratuit.`,
        `Installation de climatisation gainable et pompe à chaleur réversible à ${city.name} (${city.zip}) : comparez les tarifs de pose de nos frigoristes vérifiés.`,
    ];

    const pickedTitle = pick(seed, titleChoices, 0);
    return {
        title: isMorocco ? { absolute: `${pickedTitle} | Gainable.ma` } : pickedTitle,
        description: pick(seed, descChoices, 0),
        robots: robotsDirective,
        alternates: {
            canonical: canonicalUrl,
        },
        openGraph: {
            title: `Installateur Climatisation à ${city.name}`,
            description: pick(seed, descChoices, 0),
            url: canonicalUrl,
            siteName: isMorocco ? 'Gainable.ma' : 'Gainable.fr',
            type: 'website',
            images: ['/gainable-fr-climatisation-villa-residentiel.png'],
        }
    };
}

import { B2bCaptureBanner } from "@/components/features/b2b-capture-banner";

function getNearbyCities(currentCity: typeof ALL_CITIES[0]) {
    return getGeographicNeighborCities(currentCity, 6);
}

// 4. Page Component
export default async function CityPage({ params }: PageProps) {
    const { city: citySlug } = await params;
    const city = ALL_CITIES.find(c => c.slug === citySlug);

    if (!city) {
        notFound();
    }

    const seed = simpleHash(city.slug);
    const territory = resolveTerritoryConfig(city);

    const isInternational = territory.countryIso !== 'FR';
    const isMorocco = territory.kind === 'MA';
    const isSwitzerland = territory.kind === 'CH';
    const isBelgium = territory.kind === 'BE';
    const isPacific = territory.kind === 'PF_PACIFIC';
    const isDom = territory.kind === 'DOM';
    const isTropical = territory.isTropical;

    const currency = territory.currencySymbol;
    const currencyCode = territory.currencyCode;
    let priceMultiplier = 1;

    if (isSwitzerland) {
        priceMultiplier = 1.6;
    } else if (isPacific) {
        priceMultiplier = 119.33;
    }

    const priceMinRaw = isMorocco 
        ? 26000 * city.priceIndex 
        : 12000 * city.priceIndex * priceMultiplier;
    const priceMaxRaw = isMorocco 
        ? 52000 * city.priceIndex 
        : 18000 * city.priceIndex * priceMultiplier;

    const roundTo = isPacific ? 10000 : isMorocco ? 500 : 100;
    const priceMin = Math.round(priceMinRaw / roundTo) * roundTo;
    const priceMax = Math.round(priceMaxRaw / roundTo) * roundTo;

    const priceMinStr = priceMin.toLocaleString('fr-FR');
    const priceMaxStr = priceMax.toLocaleString('fr-FR');

    // Pricing table estimates based on local price index & real currency
    const smallRound = isPacific ? 5000 : 100;
    const priceMonoMin = isMorocco 
        ? Math.round((4500 * city.priceIndex) / 100) * 100 
        : Math.round((1500 * city.priceIndex * priceMultiplier) / smallRound) * smallRound;
    const priceMonoMax = isMorocco 
        ? Math.round((8500 * city.priceIndex) / 100) * 100 
        : Math.round((3000 * city.priceIndex * priceMultiplier) / smallRound) * smallRound;

    const priceMultiMin = isMorocco 
        ? Math.round((14000 * city.priceIndex) / 100) * 100 
        : Math.round((3500 * city.priceIndex * priceMultiplier) / smallRound) * smallRound;
    const priceMultiMax = isMorocco 
        ? Math.round((24000 * city.priceIndex) / 100) * 100 
        : Math.round((6500 * city.priceIndex * priceMultiplier) / smallRound) * smallRound;

    const priceGainableMin = priceMin;
    const priceGainableMax = priceMax;

    const priceAirzoneMin = isMorocco 
        ? Math.round((48000 * city.priceIndex) / 500) * 500 
        : Math.round((priceMin * 1.25) / roundTo) * roundTo;
    const priceAirzoneMax = isMorocco 
        ? Math.round((78000 * city.priceIndex) / 500) * 500 
        : Math.round((priceMax * 1.25) / roundTo) * roundTo;

    // ** SPINTAX ENGINE FOR UNIQUE TEXT (100% TERRITORY-ACCURATE) **
    const zipSuffix = (!isInternational && city.zip && /^\d{4,5}$/.test(city.zip)) ? ` (${city.zip})` : '';
    const heroH1 = pick(seed, isMorocco ? [
        `Installation Climatisation & Gainable \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Installateur Climatisation Gainable & VRV \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Sociétés de Climatisation & Experts CVC \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Entreprises de Climatisation & Gainable \n<span class="text-[#D59B2B]">à ${city.name}</span>`
    ] : isTropical ? [
        `Climatisation Gainable & Inverter \n<span class="text-[#D59B2B]">à ${city.name}${zipSuffix}</span>`,
        `Installation de Climatisation \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Spécialistes Climatisation Silencieuse \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
    ] : [
        `Climatisation & Clim Réversible \n<span class="text-[#D59B2B]">à ${city.name}${zipSuffix}</span>`,
        `Installation de Climatisation \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Spécialistes Climatisation Gainable \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Votre Pompe à Chaleur Réversible \n<span class="text-[#D59B2B]">à ${city.name}</span>`
    ], 1);

    // Block 1: Installateur de climatisation Choices
    const installerChoices = isMorocco ? [
        `Trouver un <strong>installateur de climatisation qualifié à ${city.name}</strong> est essentiel pour garantir la durabilité de votre équipement face aux fortes chaleurs estivales. Les artisans frigoristes et climaticiens à ${city.name} interviennent selon les règles de l'art, le <strong>Règlement Thermique de Construction au Maroc (RTCM / AMEE)</strong> et les recommandations professionnelles de l'<strong>AMPF</strong>. De l'étude thermique préalable au dimensionnement aéraulique de vos gainables et systèmes VRV, vous bénéficiez d'une mise en service soignée.`,
        `La pose d'une <strong>climatisation à ${city.name}</strong> nécessite une parfaite maîtrise de la manipulation des fluides frigorigènes et des technologies Inverter tropicalisées (classe T3 jusqu'à +52°C). Un <strong>installateur CVC qualifié à ${city.name}</strong> évalue l'isolation de votre villa, riad ou plateau de bureaux afin de dimensionner l'équipement idéal sans surconsommation d'électricité.`,
    ] : isSwitzerland ? [
        `Faire appel à un <strong>spécialiste CVC qualifié à ${city.name}</strong> est indispensable pour respecter les prescriptions énergétiques cantonales (<strong>MoPEC / MuKEn</strong>), les standards <strong>Minergie</strong> et l'Ordonnance sur la protection contre le bruit (<strong>OPB</strong>). La manipulation des fluides frigorigènes en Suisse requiert l'autorisation professionnelle <strong>OORRChim</strong>, et les installations de pompes à chaleur s'appuient sur les référentiels du groupement <strong>FWS</strong>.`,
        `L'installation d'une <strong>climatisation gainable ou pompe à chaleur à ${city.name}</strong> dans le canton (${city.region}) exige un dimensionnement thermique et acoustique rigoureux. Un installateur CVC suisse qualifié vérifie le justificatif énergétique cantonal, positionne l'unité extérieure dans le strict respect des valeurs limites sonores de voisinage et assure l'équilibrage aéraulique de chaque pièce.`,
    ] : isBelgium ? [
        `Trouver un <strong>installateur HVAC et technicien frigoriste agréé à ${city.name}</strong> garantit une installation conforme aux normes régionales belges de <strong>Performance Énergétique des Bâtiments (PEB / EPC)</strong> et à la réglementation européenne F-Gas sur les fluides frigorigènes. Chaque chantier en ${city.region} commence par un bilan de puissance précis selon l'isolation réelle de votre habitation ou bâtiment tertiaire.`,
        `La mise en service d'une <strong>climatisation réversible ou pompe à chaleur gainable à ${city.name}</strong> doit obligatoirement être confiée à une entreprise enregistrée disposant de l'agrément frigoriste régional. Ce dimensionnement sur mesure optimise votre score <strong>PEB</strong> tout en assurant un fonctionnement silencieux été comme hiver.`,
    ] : isTropical ? [
        `Sous le climat tropical chaud et humide de <strong>${city.name} (${city.region})</strong>, la pose d'une climatisation gainable ou split Inverter exige un <strong>technicien frigoriste détenteur de l'attestation de capacité</strong> à la manipulation des fluides frigorigènes. L'étude préalable prend en compte l'hygrométrie élevée, l'ensoleillement des toitures (${isDom ? 'normes thermiques Outre-Mer RTAA DOM' : 'isolation tropicale insulaire'}) et la protection anti-corrosion marine des groupes extérieurs.`,
        `Réussir son installation de <strong>climatisation à ${city.name}</strong> repose sur un dimensionnement frigorifique précis évitant la condensation dans les faux-plafonds et la surconsommation électrique. Un frigoriste qualifié sélectionne des gaines calorifugées haute densité, un système d'évacuation des condensats sécurisé et des échangeurs traités contre l'air salin.`,
    ] : [
        `Trouver le bon <strong>installateur de climatisation à ${city.name}</strong> est essentiel pour garantir la durabilité de votre équipement. Les artisans certifiés RGE QualiPAC et frigoristes habilités CVC assurent une étude de dimensionnement thermique rigoureuse avant toute pose. Faire appel à un <strong>technicien frigoriste qualifié à ${city.name}</strong> garantit une mise en service conforme à la réglementation sur les fluides frigorigènes.`,
        `La pose d'une <strong>climatisation à ${city.name}</strong> nécessite une attestation de capacité à la manipulation des fluides frigorigènes et une assurance décennale valide. Un <strong>installateur qualifié à ${city.name}</strong> évalue l'isolation de votre maison ou appartement afin de dimensionner la puissance idéale sans surconsommation.`,
        `Confier vos travaux de génie climatique à un <strong>professionnel CVC à ${city.name}</strong> assure une intégration soignée : emplacement acoustique de l'unité extérieure, équilibrage aéraulique des bouches de soufflage et mise en service réglementaire.`
    ];

    // Block 2: Prix / Budget Choices
    const pricingChoices = [
        `Le <strong>prix d'une climatisation à ${city.name}</strong> est établi en <strong>${currency}</strong> selon la puissance requise (en kW), le nombre de zones à traiter et l'accessibilité des faux-plafonds. Pour une pièce unique (mono-split Inverter), comptez en moyenne entre <strong>${priceMonoMin.toLocaleString('fr-FR')} ${currency}</strong> et <strong>${priceMonoMax.toLocaleString('fr-FR')} ${currency}</strong> pose incluse. Pour une installation complète en gainable centralisé à ${city.name}, le budget évolue généralement entre <strong>${priceGainableMin.toLocaleString('fr-FR')} ${currency}</strong> et <strong>${priceAirzoneMax.toLocaleString('fr-FR')} ${currency}</strong> avec régulation multizone pièce par pièce.`,
        `Budgétiser votre installation thermique à ${city.name} passe par un chiffrage transparent incluant l'unité Inverter (Daikin, Mitsubishi Electric, Toshiba, Panasonic), le réseau aéraulique isolé, le tirage au vide et la mise en service certifiée. Comparer un <strong>devis climatisation en ${currency} à ${city.name}</strong> permet d'ajuster la configuration technique à la surface exacte de votre bien.`
    ];

    // Block 3: PAC / Inverter Choices
    const pacChoices = isMorocco ? [
        `Face aux pics caniculaires estivaux à ${city.name}, la <strong>climatisation réversible Inverter</strong> offre un haut rendement saisonnier (SEER > 7 et SCOP > 4). Elle maintient une fraîcheur stable en été tout en assurant un chauffage d'appoint doux et économique pendant les nuits fraîches d'hiver au Maroc.`,
    ] : isTropical ? [
        `Sous les latitudes tropicales de <strong>${city.name}</strong>, le rafraîchissement continu et la <strong>déshumidification active</strong> représentent le premier poste de consommation électrique du bâtiment. Les groupes <strong>Inverter haute efficacité (SEER > 7,5)</strong> modulent leur vitesse en continu pour stabiliser l'hygrométrie intérieure autour de 50-55 % tout en réduisant jusqu'à 40 % la facture d'électricité par rapport aux anciens climatiseurs.`,
    ] : isSwitzerland ? [
        `En Suisse, une <strong>pompe à chaleur réversible à ${city.name}</strong> valorise les calories de l'air extérieur avec un haut coefficient de performance saisonnier (SCOP > 4), contribuant aux objectifs énergétiques cantonaux <strong>MoPEC / MuKEn</strong> et à l'amélioration du certificat <strong>CECB</strong> de votre bâtiment.`,
    ] : isBelgium ? [
        `En Belgique, l'installation d'une <strong>pompe à chaleur réversible à ${city.name}</strong> réduit fortement la consommation d'énergie primaire prise en compte dans le calcul du certificat <strong>PEB / EPC</strong>, tout en offrant un confort quatre saisons particulièrement économe en électricité.`,
    ] : [
        `Une <strong>pompe à chaleur réversible à ${city.name}</strong> capte les calories de l'air extérieur pour restituer jusqu'à 4 fois plus d'énergie thermique qu'elle n'en consomme (SCOP > 4). Elle remplace avantageusement d'anciens convecteurs énergivores tout en assurant un rafraîchissement maîtrisé lors des épisodes caniculaires en ${city.region}.`,
    ];

    // Block 4: Gainable Choices
    const gainableChoices = [
        `La <strong>climatisation gainable à ${city.name}</strong> constitue la solution architecturale de référence pour un confort totalement invisible. Dissimulée en faux-plafond ou en combles isolés, l'unité distribue l'air via de fines grilles linéaires silencieuses (< 21 dB(A)). Associée à une <strong>régulation multizone (type Airzone)</strong>, elle pilote la température de chaque chambre et pièce de vie au demi-degré près.`,
        `Choisir un <strong>système gainable à ${city.name}</strong> permet de libérer intégralement vos murs tout en supprimant les flux d'air directs. Le dimensionnement précis des plénums et des gaines calorifugées garantit une diffusion douce, homogène et économe en énergie.`
    ];

    const contentInstaller = pick(seed, installerChoices, 3);
    const contentPricing = pick(seed, pricingChoices, 4);
    const contentPac = pick(seed, pacChoices, 5);
    const contentGainable = pick(seed, gainableChoices, 6);

    const siteDomain = isMorocco ? 'https://www.gainable.ma' : 'https://www.gainable.fr';

    // FAQ Items 100% adaptés au pays / territoire et à sa vraie devise (CHF, MAD, XPF, €)
    const moroccoCustomProfile = isMorocco ? getMoroccoCityProfile(city.slug) : null;
    const faqItems = isMorocco && moroccoCustomProfile?.faqs?.length
        ? moroccoCustomProfile.faqs.map((f) => ({ q: f.question, a: f.answer }))
        : isMorocco ? [
        {
            q: `Quel budget prévoir pour une climatisation gainable à ${city.name} ?`,
            a: `Pour une installation complète de climatisation gainable à ${city.name}, comptez entre ${priceMin.toLocaleString('fr-FR')} MAD et ${priceMax.toLocaleString('fr-FR')} MAD pour 100 m² à 150 m², matériel Inverter tropicalisé et pose sur-mesure inclus selon la configuration des faux-plafonds.`
        },
        {
            q: `Pourquoi privilégier un système VRV / Inverter tropicalisé (classe T3) à ${city.name} ?`,
            a: `Face aux fortes chaleurs estivales au Maroc, un compresseur tropicalisé T3 maintient sa puissance frigorifique jusqu'à +52°C extérieur tout en réduisant la consommation électrique de 35 % à 45 % conformément aux recommandations d'efficacité énergétique de l'AMEE (RTCM).`
        },
        {
            q: `Quelles sont les normes de fluides frigorigènes au Maroc (AMPF / Amendement de Kigali) ?`,
            a: `Conformément à l'Amendement de Kigali et aux préconisations de l'AMPF (Association Marocaine des Professionnels du Froid), les installations privilégient le fluide R32 et les systèmes Inverter à faible impact environnemental.`
        },
        {
            q: `Quelle est la durée moyenne des travaux d'installation à ${city.name} ?`,
            a: `Comptez 1 à 2 jours ouvrés pour un système split ou multi-split, et 3 à 5 jours pour un réseau gainable complet avec régulation multizone Airzone à ${city.name}.`
        }
    ] : isSwitzerland ? [
        {
            q: `Quel budget prévoir en CHF pour une climatisation gainable à ${city.name} ?`,
            a: `À ${city.name}, l'installation complète d'un système gainable ou d'une pompe à chaleur air-air gainable se situe généralement entre ${priceMin.toLocaleString('fr-FR')} CHF et ${priceMax.toLocaleString('fr-FR')} CHF pour 100 à 130 m², incluant l'unité Inverter, le réseau aéraulique isolé et la régulation pièce par pièce.`
        },
        {
            q: `Quelles normes cantonales s'appliquent pour la climatisation et les PAC à ${city.name} ?`,
            a: `En Suisse, les projets CVC relèvent du Modèle de prescriptions énergétiques des cantons (MoPEC / MuKEn), du justificatif de besoin de refroidissement cantonal et de l'Ordonnance sur la protection contre le bruit (OPB) pour l'unité extérieure.`
        },
        {
            q: `Existe-t-il des subventions en Suisse pour une pompe à chaleur à ${city.name} ?`,
            a: `Dans le cadre du Programme Bâtiments et des aides énergétiques cantonales (${city.region}), le remplacement d'un chauffage fossile ou électrique fixe par une pompe à chaleur principale homologuée (FWS / PAC Système-Module) peut ouvrir droit à des subventions cantonales.`
        },
        {
            q: `Quelle qualification est requise pour l'installateur à ${city.name} ?`,
            a: `Tout intervenant manipulant des fluides frigorigènes en Suisse doit détenir l'autorisation professionnelle OORRChim. Un entretien périodique garantit le maintien du rendement saisonnier et la conformité légale.`
        }
    ] : isBelgium ? [
        {
            q: `Quel budget prévoir pour une climatisation gainable à ${city.name} ?`,
            a: `À ${city.name}, une installation complète de climatisation gainable réversible varie en moyenne entre ${priceMin.toLocaleString('fr-FR')} € et ${priceMax.toLocaleString('fr-FR')} € TTC pour une surface de 100 à 130 m², selon le nombre de zones régulées et l'accessibilité des faux-plafonds.`
        },
        {
            q: `Quel est l'impact d'une pompe à chaleur réversible sur le certificat PEB à ${city.name} ?`,
            a: `Une pompe à chaleur réversible à haut rendement saisonnier améliore la performance énergétique du logement selon la méthode PEB / EPC en vigueur en ${city.region}, à condition d'être correctement dimensionnée et paramétrée.`
        },
        {
            q: `Quelles primes et conditions fiscales existent en Belgique pour une PAC à ${city.name} ?`,
            a: `Selon la région (Primes Renolution à Bruxelles, Primes Habitation en Wallonie, Mijn VerbouwPremie en Flandre) et l'âge du logement (TVA réduite à 6 % pour les habitations privées de plus de 10 ans sous conditions légales), des avantages peuvent s'appliquer lors d'une installation par un professionnel agréé.`
        },
        {
            q: `Quelles certifications doit posséder le frigoriste à ${city.name} ?`,
            a: `En Belgique, la mise en service et le raccordement frigorifique doivent obligatoirement être effectués par une entreprise en technique du froid et un technicien frigoriste agréé par l'autorité régionale compétente.`
        }
    ] : isTropical ? [
        {
            q: `Quel budget prévoir pour une climatisation gainable à ${city.name} ?`,
            a: `À ${city.name} (${city.region}), le budget d'une installation gainable Inverter complète avec réseau calorifugé anti-condensation se situe en moyenne entre ${priceMin.toLocaleString('fr-FR')} ${currency} et ${priceMax.toLocaleString('fr-FR')} ${currency} pour 100 m², selon la configuration de la charpente ou du faux-plafond.`
        },
        {
            q: `Comment éviter la condensation et la corrosion marine sur une climatisation à ${city.name} ?`,
            a: `En climat tropical humide, il est essentiel d'utiliser des gaines à isolation thermique renforcée avec pare-vapeur continu, un mode de déshumidification Inverter régulier et des échangeurs extérieurs dotés d'un traitement anti-corrosion salin.`
        },
        {
            q: `Quelle est la fréquence d'entretien recommandée en zone tropicale à ${city.name} ?`,
            a: `En raison d'une utilisation quasi quotidienne toute l'année et de l'humidité ambiante, un nettoyage antibactérien des filtres, turbines et bacs à condensats 2 fois par an par un frigoriste habilité est fortement recommandé.`
        }
    ] : [
        {
            q: `Quel budget prévoir pour une clim gainable à ${city.name} ?`,
            a: `Pour une installation complète à ${city.name}, comptez en moyenne entre ${priceMin.toLocaleString('fr-FR')} € et ${priceMax.toLocaleString('fr-FR')} € TTC pour 100 m², selon le nombre de zones régulées et la configuration des combles ou faux-plafonds.`
        },
        {
            q: `L'entretien d'une climatisation gainable est-il obligatoire à ${city.name} ?`,
            a: `Un entretien régulier des filtres et un contrôle d'étanchéité du circuit frigorifique par un technicien détenteur de l'attestation de capacité permettent de préserver les performances saisonnières, la qualité de l'air intérieur et la garantie constructeur.`
        },
        {
            q: `Quelle est la durée des travaux d'installation à ${city.name} ?`,
            a: `Comptez en moyenne 1 à 2 jours pour un système split mural et 3 à 5 jours pour une climatisation gainable complète avec création ou adaptation de faux-plafond et régulation multizone à ${city.name}.`
        },
        {
            q: `Quelles aides financières existent pour une pompe à chaleur à ${city.name} ?`,
            a: `En France métropolitaine, les pompes à chaleur air-air performantes peuvent bénéficier des Certificats d'Économies d'Énergie (CEE), tandis que MaPrimeRénov' et l'Éco-PTZ ciblent principalement les pompes à chaleur air-eau ou hybrides posées par un artisan certifié RGE.`
        }
    ];

    // Clean Schema.org (Service + aligned BreadcrumbList — no retired FAQPage or fake e-commerce InStock)
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Service",
                "name": isMorocco
                    ? `Installation Climatisation, Gainable & Sociétés CVC à ${city.name}`
                    : `Installation Climatisation Gainable à ${city.name}`,
                "serviceType": isMorocco
                    ? "Installation de climatisation, climatisation gainable, systèmes VRV/DRV, entretien CVC"
                    : "Installation et entretien de climatisation gainable et pompe à chaleur",
                "provider": {
                    "@type": "Organization",
                    "name": isMorocco ? "Gainable.ma" : "Gainable.fr",
                    "url": siteDomain
                },
                "areaServed": {
                    "@type": "City",
                    "name": city.name,
                    "containedInPlace": {
                        "@type": "Country",
                        "name": territory.countryIso
                    }
                },
                "description": isMorocco
                    ? `Mise en relation directe avec des sociétés de climatisation, frigoristes et bureaux d'études CVC vérifiés pour l'installation et l'entretien de climatisation gainable et VRV à ${city.name}.`
                    : `Mise en relation avec des installateurs vérifiés pour l'étude, la pose et l'entretien de climatisation gainable à ${city.name}.`
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": 1,
                        "name": "Accueil",
                        "item": siteDomain
                    },
                    {
                        "@type": "ListItem",
                        "position": 2,
                        "name": "Climatisation",
                        "item": `${siteDomain}/climatisation`
                    },
                    {
                        "@type": "ListItem",
                        "position": 3,
                        "name": city.name,
                        "item": `${siteDomain}/climatisation/${city.slug}`
                    }
                ]
            }
        ]
    };

    let localExperts: any[] = [];
    let carouselExperts: any[] = [];
    let totalDeptExperts = 0;
    let relatedArticles: any[] = [];
    const cityCountry: GainableCountryCode = territory.countryIso;

    try {
        const { experts: allActiveExperts, artisanArticles: allArtisanArticles } = await getCachedCitySeoPool();
        const cityLower = city.name.toLowerCase();

        // Strictly same-country, <= 80 km geographic proximity & HVAC/BET trade only (never DPE-only or out-of-area backfill!)
        const nearbyMatches = findNearbyHvacExpertsForCity(city, allActiveExperts, 80);

        localExperts = nearbyMatches.slice(0, 3);
        carouselExperts = nearbyMatches.slice(0, 6);
        totalDeptExperts = nearbyMatches.length;

        // Only show real verified artisan articles relevant to this territory/city (zero doorway link bloat)
        if (territory.kind === 'FR_METRO') {
            const matchedArtisan = allArtisanArticles
                .filter(
                    (a) =>
                        (a.targetCity || '').toLowerCase().includes(cityLower) ||
                        (a.title || '').toLowerCase().includes(cityLower) ||
                        (city.department && (a.expert?.code_postal || '').startsWith(city.department))
                )
                .slice(0, 3);

            relatedArticles = matchedArtisan;
        }
    } catch (e) {
        console.warn(`City page DB query warning for ${city.name} during build:`, e);
    }


    const nearbyCities = getNearbyCities(city);
    const moroccoProfile = isMorocco ? getMoroccoCityProfile(city.slug) : null;
    const cityImagePath = path.join(process.cwd(), 'public', 'city-images', `${city.slug}.jpg`);
    const hasCityImage = fs.existsSync(cityImagePath);

    const heroImage = (isMorocco && moroccoProfile?.imageHero)
        ? moroccoProfile.imageHero
        : (hasCityImage ? `/city-images/${city.slug}.jpg` : (
            isMorocco ? '/city-images/khemisset.jpg' :
            (city.housingType === 'urbain-dense' ? '/city-images/template-urban.jpg' :
                city.climateZone === 'mediterranean' ? '/city-images/template-villa.jpg' :
                    city.housingType === 'historique' ? '/city-images/template-historic.jpg' :
                        city.climateZone === 'mountain' ? '/city-images/template-mountain.jpg' :
                            '/gainable-fr-climatisation-villa-residentiel.png')
        ));

    return (
        <div className="bg-slate-50 min-h-screen font-sans">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            {carouselExperts.length >= 1 && (
                <ItemListJsonLd
                    name={`Installateurs de climatisation gainable & PAC recommandés à ${city.name}`}
                    description={`Sélection d'entreprises vérifiées en climatisation réversible, gainable et pompes à chaleur intervenant autour de ${city.name}.`}
                    baseUrl={siteDomain}
                    defaultCountry={cityCountry}
                    items={carouselExperts.map((exp) => ({
                        name: exp.nom_entreprise,
                        slug: exp.slug,
                        city: exp.ville,
                        postalCode: exp.code_postal,
                        streetAddress: exp.adresse,
                        country: exp.pays || cityCountry,
                        image: exp.photos?.[0]?.photo_url || exp.logo_url || undefined,
                        telephone: exp.telephone,
                        lat: exp.lat,
                        lng: exp.lng,
                        expertTypes: [exp.expert_type],
                        isLabeled: exp.is_labeled,
                        certifications: exp.certifications?.map((c: any) => c.value) || [],
                    }))}
                />
            )}

            <section className="relative h-[440px] lg:h-[520px] flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 z-0">
                    <Image src={heroImage} alt={`Climatisation à ${city.name}`} fill className="object-cover" priority sizes="100vw" />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-900/85 via-slate-900/70 to-slate-900/85"></div>
                </div>

                <div className="container mx-auto px-6 relative z-10 text-center text-white">
                    <span className="inline-block py-1 px-4 rounded-full bg-white/20 backdrop-blur-md !text-white font-medium text-sm mb-5 border border-white/30 shadow-sm">
                        {isMorocco ? (
                            <>
                                🇲🇦 {city.name} {moroccoProfile?.arabicName ? `(${moroccoProfile.arabicName})` : ''} • {city.region}
                            </>
                        ) : (
                            `${city.department} • ${city.region}`
                        )}
                    </span>
                    <h1 style={{ color: '#ffffff' }} className="text-3xl md:text-5xl lg:text-6xl font-extrabold mb-5 font-montserrat tracking-tight leading-tight !text-white text-white drop-shadow-md" dangerouslySetInnerHTML={{ __html: heroH1 }}></h1>
                    <p className="text-lg md:text-2xl text-slate-100 max-w-3xl mx-auto mb-8 leading-relaxed font-light drop-shadow-sm">
                        {isMorocco && moroccoProfile?.heroSubtitle
                            ? moroccoProfile.heroSubtitle
                            : `${pick(seed, [
                                "Dites adieu aux unités apparentes.",
                                "Le confort thermique intégral toute l'année.",
                                "Technologie d'avenir pour votre bien.",
                                "La solution invisible et silencieuse."
                            ], 6)} ${capitalizeSentence(city.catchphrase)}.`}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <Button asChild size="lg" className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold h-14 px-10 text-lg rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all transform animate-in fade-in zoom-in duration-500">
                            <Link href="/">
                                Trouver un expert à {city.name}
                            </Link>
                        </Button>
                    </div>

                    <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-200 font-medium">
                        <span className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-[#D59B2B]" /> Devis Gratuits</span>
                        <span className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-[#D59B2B]" /> Experts Vérifiés</span>
                    </div>
                </div>
            </section>

            <div className="border-b border-slate-200 bg-white shadow-sm relative z-20">
                <div className="container mx-auto px-6 py-4">
                    <nav className="flex text-sm text-slate-500">
                        <Link href="/" className="hover:text-[#D59B2B] transition-colors">Accueil</Link>
                        <span className="mx-2">/</span>
                        <Link href="/climatisation" className="hover:text-[#D59B2B] transition-colors">Climatisation</Link>
                        <span className="mx-2">/</span>
                        <span className="text-slate-800 font-semibold text-[#D59B2B]">{city.name}</span>
                    </nav>
                </div>
            </div>

            {localExperts.length > 0 ? (
                <section className="py-16 bg-white border-b border-slate-100">
                    <div className="container mx-auto px-6 max-w-6xl">
                        <div className="text-center mb-12">
                            <h2 className="text-3xl font-bold text-[#1F2D3D] mb-4">
                                {isMorocco
                                    ? `Sociétés de climatisation & installateurs CVC autour de ${city.name}`
                                    : `Installateurs recommandés autour de ${city.name}`}
                            </h2>
                            <p className="text-slate-500">Entreprises CVC vérifiées sélectionnées pour leur proximité géographique.</p>
                        </div>
                        <div className="grid md:grid-cols-3 gap-8">
                            {localExperts.map(expert => (
                                <Link key={expert.id} href={`/pro/${expert.slug}`} className="group h-full">
                                    <div className="border border-slate-200 rounded-2xl p-6 hover:shadow-xl hover:border-[#D59B2B]/30 transition-all bg-white h-full flex flex-col items-center text-center group-hover:-translate-y-1">
                                        <div className="w-24 h-24 relative mb-6 p-2 border border-slate-100 rounded-full bg-slate-50">
                                            {expert.logo_url ? (
                                                <img src={expert.logo_url} alt={`Logo ${expert.nom_entreprise} - Installateur Climatisation ${city.name}`} className="object-contain w-full h-full rounded-full" />
                                            ) : (
                                                <div className="w-full h-full bg-white rounded-full flex items-center justify-center"><ShieldCheck className="w-10 h-10 text-slate-300" /></div>
                                            )}
                                        </div>
                                        <h3 className="font-bold text-[#1F2D3D] text-xl mb-2 group-hover:text-[#D59B2B] transition-colors">{expert.nom_entreprise}</h3>
                                        <p className="text-sm text-slate-500 flex items-center gap-1 mb-4 bg-slate-50 px-3 py-1 rounded-full"><MapPin className="w-3 h-3 text-[#D59B2B]" /> {expert.ville}</p>
                                        <div className="mt-auto w-full"><Button variant="outline" className="w-full rounded-xl group-hover:bg-[#1F2D3D] group-hover:text-white transition-colors">Voir le profil</Button></div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            ) : (
                <section className="py-12 bg-white border-b border-slate-100">
                    <div className="container mx-auto px-6 max-w-4xl">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-8 text-center space-y-5">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[#D59B2B] text-xs font-bold uppercase tracking-wider">
                                <MapPin className="w-3.5 h-3.5" /> Secteur {city.name}
                            </div>
                            <h2 className="text-2xl font-bold text-[#1F2D3D]">
                                Aucun installateur référencé directement à {city.name} pour le moment
                            </h2>
                            <p className="text-slate-600 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
                                Nous sélectionnons rigoureusement les entreprises CVC de chaque région avant leur mise en ligne. Déposez votre demande d&apos;étude gratuite ci-dessous ou inscrivez votre société si vous intervenez à {city.name}.
                            </p>
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                                <Button asChild className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold h-11 px-6 rounded-xl">
                                    <a href="#devis-ville">Demander un devis à {city.name}</a>
                                </Button>
                                <Button asChild variant="outline" className="border-[#1F2D3D] text-[#1F2D3D] hover:bg-[#1F2D3D] hover:text-white font-semibold h-11 px-6 rounded-xl">
                                    <Link href="/inscription">Inscrire votre entreprise CVC</Link>
                                </Button>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {isMorocco && moroccoProfile ? (
                <>
                    {/* REPÈRES CLIMATIQUES & THERMIQUES SUR FOND CLAIR (ÉVITE L'EFFET FAUX FOOTER SOMBRE SOUS LES PROS) */}
                    <section className="py-10 bg-[#FAF8F5] border-b border-slate-200/80">
                        <div className="container mx-auto px-6 max-w-6xl">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
                                    <div className="text-xs font-bold uppercase tracking-wider text-[#B88622] mb-1">Climat local</div>
                                    <div className="text-base font-bold text-[#1F2D3D] leading-snug">{moroccoProfile.climateSummary.zoneLabel}</div>
                                    <div className="text-xs text-slate-500 mt-1">Région {moroccoProfile.region}</div>
                                </div>
                                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
                                    <div className="text-xs font-bold uppercase tracking-wider text-[#B88622] mb-1">Amplitudes thermiques</div>
                                    <div className="text-base font-bold text-[#1F2D3D] leading-snug">
                                        Été {moroccoProfile.climateSummary.summerPeak} • Hiver {moroccoProfile.climateSummary.winterLow}
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">Dimensionnement réversible</div>
                                </div>
                                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
                                    <div className="text-xs font-bold uppercase tracking-wider text-[#B88622] mb-1">Contrainte terrain</div>
                                    <div className="text-base font-bold text-[#1F2D3D] leading-snug">{moroccoProfile.climateSummary.mainConstraint}</div>
                                    <div className="text-xs text-slate-500 mt-1">Protection & entretien adaptés</div>
                                </div>
                                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
                                    <div className="text-xs font-bold uppercase tracking-wider text-[#B88622] mb-1">Budget Gainable indicatif</div>
                                    <div className="text-base font-bold text-[#1F2D3D] leading-snug">{priceMinStr} - {priceMaxStr} {currency}</div>
                                    <div className="text-xs text-slate-500 mt-1">
                                        {totalDeptExperts > 0 ? `${totalDeptExperts} entreprise(s) CVC sur le secteur` : "Devis direct sans commission"}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* DOSSIER ÉDITORIAL COMPLET DE LA VILLE (100% UNIQUE, HUMAIN & ANCRÉ LOCALEMENT) */}
                    <section className="py-16 bg-white">
                        <div className="container mx-auto px-6 max-w-6xl">
                            <div className="grid lg:grid-cols-12 gap-12 items-start">
                                <article className="lg:col-span-8 space-y-14">
                                    {/* 1. HISTOIRE, URBANISME & ARCHITECTURE DE LA VILLE */}
                                    <div className="space-y-4">
                                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B88622] bg-[#FFF8ED] border border-[#D59B2B]/30 px-3 py-1 rounded-full">
                                            <Building2 className="w-3.5 h-3.5 text-[#D59B2B]" />
                                            Identité urbaine & architecture à {city.name}
                                        </div>
                                        <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D] font-montserrat leading-snug">
                                            {moroccoProfile.historyTitle}
                                        </h2>
                                        <div className="space-y-4 text-slate-700 leading-relaxed text-base md:text-lg">
                                            {moroccoProfile.historyParagraphs.map((paragraph, idx) => (
                                                <p key={idx}>{paragraph}</p>
                                            ))}
                                        </div>
                                    </div>

                                    {city.slug === 'casablanca' && (
                                        <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg relative h-64 md:h-80">
                                            <Image
                                                src="/images/casablanca-business-hassan2.jpg"
                                                alt="Casablanca, littoral atlantique et quartiers tertiaires"
                                                fill
                                                className="object-cover"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                                            <div className="absolute bottom-4 left-5 right-5 text-white">
                                                <div className="text-xs uppercase tracking-wider text-[#D59B2B] font-bold">Casablanca • Front Atlantique & Pôles Tertiaires</div>
                                                <div className="text-base md:text-lg font-bold !text-white">Intégration CVC en immeubles vitrés, villas côtières et équipements publics</div>
                                            </div>
                                        </div>
                                    )}

                                    {/* 2. CLIMAT LOCAL, IMPORTANCE DE LA CLIMATISATION & BUDGET EN DIRHAMS */}
                                    <div className="space-y-5 pt-4 border-t border-slate-100">
                                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B88622] bg-[#FFF8ED] border border-[#D59B2B]/30 px-3 py-1 rounded-full">
                                            <Snowflake className="w-3.5 h-3.5 text-[#D59B2B]" />
                                            Climat & dimensionnement thermique
                                        </div>
                                        <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D] font-montserrat leading-snug">
                                            {moroccoProfile.climateTitle}
                                        </h2>
                                        <div className="space-y-4 text-slate-700 leading-relaxed text-base md:text-lg">
                                            {moroccoProfile.climateParagraphs.map((paragraph, idx) => (
                                                <p key={idx}>{paragraph}</p>
                                            ))}
                                        </div>

                                        <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-xs bg-white mt-6">
                                            <table className="w-full text-left border-collapse">
                                                <thead>
                                                    <tr className="bg-slate-50 text-slate-700 uppercase text-xs font-bold border-b border-slate-200">
                                                        <th className="p-4">Configuration à {city.name}</th>
                                                        <th className="p-4">Usage courant</th>
                                                        <th className="p-4 text-right">Budget indicatif (pose incluse)</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 text-slate-600 text-sm">
                                                    <tr>
                                                        <td className="p-4 font-bold text-slate-800">Mono-split Inverter R32</td>
                                                        <td className="p-4">20 à 45 m² (chambre, bureau, commerce)</td>
                                                        <td className="p-4 text-right font-semibold text-[#B88622]">{priceMonoMin.toLocaleString('fr-FR')} {currency} - {priceMonoMax.toLocaleString('fr-FR')} {currency}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="p-4 font-bold text-slate-800">Multi-split Réversible (2 à 4 unités)</td>
                                                        <td className="p-4">60 à 95 m² (appartement familial, cabinet)</td>
                                                        <td className="p-4 text-right font-semibold text-[#B88622]">{priceMultiMin.toLocaleString('fr-FR')} {currency} - {priceMultiMax.toLocaleString('fr-FR')} {currency}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="p-4 font-bold text-slate-800">Climatisation Gainable Encastrée</td>
                                                        <td className="p-4">90 à 130 m² (faux-plafond discret, salon & suites)</td>
                                                        <td className="p-4 text-right font-semibold text-[#B88622]">{priceGainableMin.toLocaleString('fr-FR')} {currency} - {priceGainableMax.toLocaleString('fr-FR')} {currency}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="p-4 font-bold text-slate-800">Gainable Multizone Airzone / Mini-VRV</td>
                                                        <td className="p-4">120 à 200 m²+ (villa, riad, hôtel, plateau tertiaire)</td>
                                                        <td className="p-4 text-right font-semibold text-[#B88622]">{priceAirzoneMin.toLocaleString('fr-FR')} {currency} - {priceAirzoneMax.toLocaleString('fr-FR')} {currency}</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* 3. ESSOR ÉCONOMIQUE, TOURISME, INFRASTRUCTURES & COUPE DU MONDE 2030 */}
                                    <div className="space-y-5 pt-4 border-t border-slate-100">
                                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B88622] bg-[#FFF8ED] border border-[#D59B2B]/30 px-3 py-1 rounded-full">
                                            <TrendingUp className="w-3.5 h-3.5 text-[#D59B2B]" />
                                            Tourisme, infrastructures & horizon Mondial 2030
                                        </div>
                                        <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D] font-montserrat leading-snug">
                                            {moroccoProfile.economy2030Title}
                                        </h2>
                                        <div className="space-y-4 text-slate-700 leading-relaxed text-base md:text-lg">
                                            {moroccoProfile.economy2030Paragraphs.map((paragraph, idx) => (
                                                <p key={idx}>{paragraph}</p>
                                            ))}
                                        </div>

                                        {moroccoProfile.keyProjects.length > 0 && (
                                            <div className="bg-[#FAF8F5] border border-slate-200/80 rounded-2xl p-6 mt-4">
                                                <h3 className="text-base font-bold text-[#1F2D3D] mb-4 flex items-center gap-2">
                                                    <Award className="w-5 h-5 text-[#D59B2B]" />
                                                    Axes d&apos;aménagement et projets structurants autour de {city.name}
                                                </h3>
                                                <div className="grid sm:grid-cols-2 gap-3">
                                                    {moroccoProfile.keyProjects.map((project, pIdx) => (
                                                        <div key={pIdx} className="bg-white border border-slate-200/70 rounded-xl p-3.5 flex items-start gap-3">
                                                            <span className="w-2 h-2 rounded-full bg-[#D59B2B] mt-2 shrink-0" />
                                                            <span className="text-sm font-medium text-slate-800 leading-snug">{project}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* 4. CONSEILS D'ENTRETIEN & MAINTENANCE CVC ADAPTÉS À LA VILLE */}
                                    <div className="space-y-5 pt-4 border-t border-slate-100">
                                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B88622] bg-[#FFF8ED] border border-[#D59B2B]/30 px-3 py-1 rounded-full">
                                            <Wrench className="w-3.5 h-3.5 text-[#D59B2B]" />
                                            Entretien & longévité des installations
                                        </div>
                                        <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D] font-montserrat leading-snug">
                                            {moroccoProfile.maintenanceTitle}
                                        </h2>
                                        <p className="text-slate-700 leading-relaxed text-base md:text-lg">
                                            {moroccoProfile.maintenanceIntro}
                                        </p>

                                        <div className="grid sm:grid-cols-2 gap-4">
                                            {moroccoProfile.maintenanceChecklist.map((tip, idx) => (
                                                <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 flex items-start gap-3.5">
                                                    <div className="w-7 h-7 rounded-full bg-[#1F2D3D] text-[#D59B2B] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                                        {idx + 1}
                                                    </div>
                                                    <p className="text-sm text-slate-700 leading-relaxed">{tip}</p>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 flex items-start gap-3.5">
                                            <Info className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                                            <div className="text-sm text-emerald-950 leading-relaxed">
                                                <strong className="font-bold block mb-1">Fluides frigorigènes & efficacité énergétique (RTCM / AMPF)</strong>
                                                {moroccoProfile.refrigerantAdvice}
                                            </div>
                                        </div>
                                    </div>

                                    {/* 5. POURQUOI DES EXPERTS CVC SPÉCIALISÉS & LE RÔLE DE GAINABLE.MA */}
                                    <div className="bg-[#1F2D3D] text-white rounded-3xl p-8 md:p-10 space-y-5 shadow-lg">
                                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D59B2B] bg-white/10 border border-white/15 px-3 py-1 rounded-full">
                                            <ShieldCheck className="w-4 h-4 text-[#D59B2B]" />
                                            Réseau d&apos;experts CVC vérifiés au Maroc
                                        </div>
                                        <h2 className="text-2xl md:text-3xl font-bold !text-white font-montserrat leading-snug">
                                            {moroccoProfile.gainableTitle}
                                        </h2>
                                        <div className="space-y-4 text-slate-200 leading-relaxed text-base">
                                            {moroccoProfile.gainableParagraphs.map((paragraph, idx) => (
                                                <p key={idx}>{paragraph}</p>
                                            ))}
                                        </div>
                                        <div className="pt-3 flex flex-wrap gap-3">
                                            <Button asChild className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold h-11 px-6 rounded-xl">
                                                <a href="#devis-ville">Demander une étude gratuite à {city.name}</a>
                                            </Button>
                                            <Button asChild variant="outline" className="bg-transparent border-white/30 text-white hover:bg-white hover:text-[#1F2D3D] font-semibold h-11 px-6 rounded-xl">
                                                <Link href="/bureau-etude">Consulter les bureaux d&apos;études CVC</Link>
                                            </Button>
                                        </div>
                                    </div>
                                </article>

                                {/* SIDEBAR TECHNIQUE & MISE EN RELATION DIRECTE */}
                                <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
                                    <div className="bg-[#FAF8F5] p-7 rounded-3xl border border-slate-200/90 space-y-5">
                                        <h3 className="text-lg font-bold text-[#1F2D3D] font-montserrat">
                                            Repères CVC • {city.name}
                                        </h3>
                                        <div className="space-y-4 text-sm">
                                            <div className="pb-3 border-b border-slate-200/70">
                                                <div className="text-xs text-slate-500 uppercase font-semibold">Vocation locale</div>
                                                <div className="font-bold text-[#1F2D3D] mt-0.5">{moroccoProfile.stats.visitorsOrBiz}</div>
                                            </div>
                                            <div className="pb-3 border-b border-slate-200/70">
                                                <div className="text-xs text-slate-500 uppercase font-semibold">Systèmes recommandés</div>
                                                <div className="font-bold text-[#1F2D3D] mt-0.5">{moroccoProfile.stats.keyTech}</div>
                                            </div>
                                            <div className="pb-3 border-b border-slate-200/70">
                                                <div className="text-xs text-slate-500 uppercase font-semibold">Objectif sobriété</div>
                                                <div className="font-bold text-emerald-700 mt-0.5">{moroccoProfile.stats.energySavingTarget}</div>
                                            </div>
                                            <div>
                                                <div className="text-xs text-slate-500 uppercase font-semibold">Cadre technique</div>
                                                <div className="font-medium text-slate-700 mt-0.5">Norme RTCM (AMEE) & bonnes pratiques AMPF</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white p-7 rounded-3xl shadow-lg border border-slate-200/80 relative overflow-hidden">
                                        <h3 className="text-xl font-bold text-[#1F2D3D] mb-6 font-montserrat">
                                            Votre projet CVC à {city.name} en direct
                                        </h3>
                                        <ul className="space-y-5">
                                            <li className="flex gap-3.5">
                                                <div className="w-7 h-7 rounded-full bg-[#1F2D3D] text-white text-xs flex items-center justify-center font-bold shrink-0">1</div>
                                                <div>
                                                    <h4 className="font-bold text-sm text-[#1F2D3D]">Qualification du besoin</h4>
                                                    <p className="text-xs text-slate-500 mt-0.5">Villa, riad, hôtel, commerce ou plateau de bureaux à {city.name}.</p>
                                                </div>
                                            </li>
                                            <li className="flex gap-3.5">
                                                <div className="w-7 h-7 rounded-full bg-[#1F2D3D] text-white text-xs flex items-center justify-center font-bold shrink-0">2</div>
                                                <div>
                                                    <h4 className="font-bold text-sm text-[#1F2D3D]">Entreprises CVC vérifiées</h4>
                                                    <p className="text-xs text-slate-500 mt-0.5">Contact direct avec des frigoristes et bureaux d&apos;études contrôlés (ICE & références).</p>
                                                </div>
                                            </li>
                                            <li className="flex gap-3.5">
                                                <div className="w-7 h-7 rounded-full bg-[#1F2D3D] text-white text-xs flex items-center justify-center font-bold shrink-0">3</div>
                                                <div>
                                                    <h4 className="font-bold text-sm text-[#1F2D3D]">0 % de commission</h4>
                                                    <p className="text-xs text-slate-500 mt-0.5">Devis chiffrés en Dirhams (MAD) sans intermédiaire sur vos travaux.</p>
                                                </div>
                                            </li>
                                        </ul>
                                        <div className="mt-7 pt-5 border-t border-slate-100 space-y-2.5">
                                            <a href="#devis-ville" className="block">
                                                <Button className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold h-11 rounded-xl">
                                                    Recevoir un devis en MAD
                                                </Button>
                                            </a>
                                            <Link href="/" className="block">
                                                <Button variant="outline" className="w-full border-slate-300 text-[#1F2D3D] hover:bg-slate-50 font-semibold h-11 rounded-xl">
                                                    Explorer la carte Gainable.ma
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                </aside>
                            </div>
                        </div>
                    </section>
                </>
            ) : (
                <>
                    <section className="py-16 bg-slate-900 text-white overflow-hidden relative">
                        <div className="container mx-auto px-6 relative z-10">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 text-center">
                                <div className="p-4 md:p-6 bg-white/5 rounded-2xl backdrop-blur-sm border border-white/10">
                                    <div className="text-3xl md:text-4xl font-extrabold text-[#D59B2B] mb-2">{totalDeptExperts > 0 ? totalDeptExperts : "Ouvert"}</div>
                                    <div className="text-[10px] md:text-sm text-slate-300 font-medium uppercase tracking-wider">{totalDeptExperts > 0 ? "Installateurs à proximité" : "Secteur ouvert aux pros"}</div>
                                </div>
                                <div className="p-4 md:p-6 bg-white/5 rounded-2xl backdrop-blur-sm border border-white/10">
                                    <div className="text-3xl md:text-4xl font-extrabold text-[#D59B2B] mb-2">{priceMinStr} {currency}</div>
                                    <div className="text-[10px] md:text-sm text-slate-300 font-medium uppercase tracking-wider">Prix estimé (Min)</div>
                                </div>
                                <div className="p-4 md:p-6 bg-white/5 rounded-2xl backdrop-blur-sm border border-white/10">
                                    <div className="text-3xl md:text-4xl font-extrabold text-[#D59B2B] mb-2">48h</div>
                                    <div className="text-[10px] md:text-sm text-slate-300 font-medium uppercase tracking-wider">Délai moyen</div>
                                </div>
                                <div className="p-4 md:p-6 bg-white/5 rounded-2xl backdrop-blur-sm border border-white/10">
                                    <div className="text-3xl md:text-4xl font-extrabold text-[#D59B2B] mb-2">{city.priceIndex > 1.1 ? 'Forte' : 'Stable'}</div>
                                    <div className="text-[10px] md:text-sm text-slate-300 font-medium uppercase tracking-wider">Demande Locale</div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* UNIQUE SEO CONTENU SPINTAXÉ ET ENRICHI (FR / CH / BE / DOM-TOM) */}
                    <section className="py-16">
                        <div className="container mx-auto px-6 max-w-5xl">
                            <div className="grid md:grid-cols-3 gap-12 items-start">
                                <div className="md:col-span-2 space-y-12">
                                    {/* SECTION 1: INSTALLATEUR */}
                                    <div className="space-y-4">
                                        <h2 className="text-3xl font-bold text-[#1F2D3D] mb-4 flex items-center gap-2 font-montserrat">
                                            <Wrench className="w-8 h-8 text-[#D59B2B]" />
                                            Installateur de climatisation à {city.name} : Trouver un pro qualifié
                                        </h2>
                                        <p className="text-slate-600 leading-relaxed text-lg" dangerouslySetInnerHTML={{ __html: contentInstaller }} />
                                    </div>

                                    {/* SECTION 2: PRIX COMPARATIF */}
                                    <div className="space-y-4">
                                        <h2 className="text-3xl font-bold text-[#1F2D3D] mb-4 flex items-center gap-2 font-montserrat">
                                            <Euro className="w-8 h-8 text-[#D59B2B]" />
                                            Tarif & Prix climatisation à {city.name} : Grille comparative
                                        </h2>
                                        <p className="text-slate-600 leading-relaxed text-lg" dangerouslySetInnerHTML={{ __html: contentPricing }} />
                                        
                                        {/* HTML Pricing Table */}
                                        <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm bg-white mt-6">
                                            <table className="w-full text-left border-collapse">
                                                <thead>
                                                    <tr className="bg-slate-50 text-slate-700 uppercase text-xs font-bold border-b border-slate-200">
                                                        <th className="p-4">Type de climatiseur</th>
                                                        <th className="p-4">Surface conseillée</th>
                                                        <th className="p-4 text-right">Budget estimé (Pose incluse)</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 text-slate-600 text-sm">
                                                    <tr>
                                                        <td className="p-4 font-bold text-slate-800">Climatiseur Mono-split</td>
                                                        <td className="p-4">20m² - 50m² (chambre, salon)</td>
                                                        <td className="p-4 text-right font-semibold text-[#D59B2B]">{priceMonoMin.toLocaleString('fr-FR')} {currency} - {priceMonoMax.toLocaleString('fr-FR')} {currency}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="p-4 font-bold text-slate-800">Climatiseur Multi-split</td>
                                                        <td className="p-4">60m² - 90m² (2 à 4 pièces)</td>
                                                        <td className="p-4 text-right font-semibold text-[#D59B2B]">{priceMultiMin.toLocaleString('fr-FR')} {currency} - {priceMultiMax.toLocaleString('fr-FR')} {currency}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="p-4 font-bold text-slate-800">Clim Gainable Standard</td>
                                                        <td className="p-4">80m² - 120m² (invisible)</td>
                                                        <td className="p-4 text-right font-semibold text-[#D59B2B]">{priceGainableMin.toLocaleString('fr-FR')} {currency} - {priceGainableMax.toLocaleString('fr-FR')} {currency}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="p-4 font-bold text-slate-800">Clim Gainable Premium (Régulation Airzone)</td>
                                                        <td className="p-4">100m² - 150m² (pièce par pièce)</td>
                                                        <td className="p-4 text-right font-semibold text-[#D59B2B]">{priceAirzoneMin.toLocaleString('fr-FR')} {currency} - {priceAirzoneMax.toLocaleString('fr-FR')} {currency}</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* SECTION 3: POMPE A CHALEUR / INVERTER */}
                                    <div className="space-y-4">
                                        <h2 className="text-3xl font-bold text-[#1F2D3D] mb-4 flex items-center gap-2 font-montserrat">
                                            <Timer className="w-8 h-8 text-[#D59B2B]" />
                                            {isTropical
                                                ? `Climatisation Inverter & Déshumidification à ${city.name}`
                                                : `Pompe à chaleur réversible à ${city.name} : Confort & Économies d'énergie`}
                                        </h2>
                                        <p className="text-slate-600 leading-relaxed text-lg" dangerouslySetInnerHTML={{ __html: contentPac }} />
                                    </div>

                                    {/* SECTION 4: GAINABLE */}
                                    <div className="space-y-4">
                                        <h2 className="text-3xl font-bold text-[#1F2D3D] mb-4 flex items-center gap-2 font-montserrat">
                                            <ShieldCheck className="w-8 h-8 text-[#D59B2B]" />
                                            Climatisation gainable à {city.name} : La solution intégrée invisible
                                        </h2>
                                        <p className="text-slate-600 leading-relaxed text-lg" dangerouslySetInnerHTML={{ __html: contentGainable }} />
                                    </div>
                                </div>

                                {/* SIDEBAR */}
                                <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 relative overflow-hidden sticky top-24">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#D59B2B]/5 rounded-bl-full"></div>
                                    <h3 className="text-2xl font-bold text-[#1F2D3D] mb-8 font-montserrat">Comment trouver le bon installateur à {city.name} ?</h3>
                                    <ul className="space-y-6">
                                        <li className="flex gap-4">
                                            <div className="w-8 h-8 rounded-full bg-[#1F2D3D] text-white flex items-center justify-center font-bold flex-shrink-0">1</div>
                                            <div><h4 className="font-bold text-[#1F2D3D]">Décrivez votre projet</h4><p className="text-sm text-slate-500">Remplissez notre formulaire en 1 minute.</p></div>
                                        </li>
                                        <li className="flex gap-4">
                                            <div className="w-8 h-8 rounded-full bg-[#1F2D3D] text-white flex items-center justify-center font-bold flex-shrink-0">2</div>
                                            <div><h4 className="font-bold text-[#1F2D3D]">Comparaison locale</h4><p className="text-sm text-slate-500">Nous cherchons les experts intervenant à {city.name}.</p></div>
                                        </li>
                                        <li className="flex gap-4">
                                            <div className="w-8 h-8 rounded-full bg-[#1F2D3D] text-white flex items-center justify-center font-bold flex-shrink-0">3</div>
                                            <div><h4 className="font-bold text-[#1F2D3D]">Recevez vos devis</h4><p className="text-sm text-slate-500">Gratuitement. Comparez et choisissez.</p></div>
                                        </li>
                                    </ul>
                                    <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                                        <Link href="/trouver-installateur">
                                            <Button className="w-full bg-[#1F2D3D] hover:bg-[#2c3e50] text-white font-bold h-12 rounded-xl">Voir les experts disponibles</Button>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </>
            )}

            {relatedArticles.length > 0 && (
                <section className="py-16 bg-white border-t border-slate-100">
                    <div className="container mx-auto px-6 max-w-6xl">
                        <h2 className="text-2xl font-bold text-[#1F2D3D] mb-8">Guides et chantiers d&apos;artisans vérifiés autour de {city.name}</h2>
                        <div className="grid md:grid-cols-3 gap-8">
                            {relatedArticles.map((article) => (
                                <Link key={article.id} href={`/entreprise/${article.expert.slug}/articles/${article.slug}`} className="group">
                                    <div className="bg-slate-50 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all h-full flex flex-col">
                                        <div className="h-48 bg-slate-200 relative">
                                            {article.mainImage && <img src={article.mainImage} alt={article.title} className="w-full h-full object-cover" />}
                                        </div>
                                        <div className="p-6 flex-1 flex flex-col">
                                            <h3 className="font-bold text-[#1F2D3D] mb-2 line-clamp-2 group-hover:text-[#D59B2B] transition-colors">{article.title}</h3>
                                            {article.introduction && <p className="text-sm text-slate-500 line-clamp-2 mb-4">{article.introduction}</p>}
                                            <span className="text-xs font-bold text-[#D59B2B] mt-auto">Lire l&apos;article &rarr;</span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            <div className="container mx-auto px-6 max-w-5xl">
                <B2bCaptureBanner 
                    cityName={city.name} 
                    department={city.department} 
                    countryCode={city.country} 
                />
            </div>

            <section className="py-16 bg-white border-t border-slate-100">
                <div className="container mx-auto px-6 max-w-4xl">
                    <h2 className="text-3xl font-bold text-[#1F2D3D] mb-10 text-center font-montserrat">Questions fréquentes à {city.name}</h2>
                    <div className="grid gap-6">
                        {faqItems.map((faq, idx) => (
                            <div key={idx} className="bg-slate-50 p-6 rounded-xl border border-slate-100">
                                <h3 className="font-bold text-[#1F2D3D] text-lg mb-2">{faq.q}</h3>
                                <p className="text-slate-600">{faq.a}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {nearbyCities.length > 0 && (
                <section className="py-16 bg-slate-50 border-t border-slate-200">
                    <div className="container mx-auto px-6 text-center">
                        <h2 className="text-2xl font-bold text-[#1F2D3D] mb-8">Trouver un installateur près de {city.name}</h2>
                        <div className="flex flex-wrap justify-center gap-4">
                            {nearbyCities.map((c) => (
                                <Link key={c.slug} href={`/climatisation/${c.slug}`}>
                                    <span className="inline-block bg-white px-5 py-3 rounded-full text-slate-600 font-medium border border-slate-200 hover:border-[#D59B2B] hover:text-[#D59B2B] transition-colors shadow-sm">
                                        Climatisation {c.name}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            <InternalLinking
                zipCode={city.zip}
                city={city.name}
                countryCode={territory.countryIso}
            />

            <section id="devis-ville" className="py-20 bg-[#D59B2B] relative overflow-hidden scroll-mt-20">
                <div className="container mx-auto px-6 text-center relative z-10 text-white">
                    <h2 className="text-3xl md:text-4xl font-bold mb-6">Prêt à climatiser votre logement à {city.name} ?</h2>
                    <p className="text-xl opacity-90 mb-10 max-w-2xl mx-auto">Décrivez votre projet gratuitement pour être recontacté par un professionnel qualifié.</p>
                    <div className="flex justify-center">
                        {(isInternational || isTropical || localExperts.length === 0) ? (
                            <div className="w-full max-w-2xl bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 text-slate-800 text-left"><InternationalLeadForm city={city.name} /></div>
                        ) : (
                            <ContactWizard triggerButton={<Button size="lg" className="bg-white text-[#D59B2B] hover:bg-slate-100 font-bold h-16 px-12 text-xl rounded-full shadow-2xl">Demander mes devis gratuits</Button>} />
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}
