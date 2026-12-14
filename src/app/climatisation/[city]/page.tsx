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
import { GainableCountryCode, normalizeCountryIso } from "@/lib/seo-directory";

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

const ALL_CITIES = [...CITIES_100, ...CITIES_EXTENDED, ...CITIES_MEDIUM];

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
    const moroccoProfile = getMoroccoCityProfile(citySlug);
    const isMorocco = city.country === 'MA';

    // Canonical & Domain dynamique : gainable.ma pour les villes marocaines
    const siteDomain = isMorocco ? 'https://www.gainable.ma' : 'https://www.gainable.fr';
    const canonicalUrl = `${siteDomain}/climatisation/${city.slug}`;

    if (moroccoProfile) {
        return {
            title: moroccoProfile.metaTitle,
            description: moroccoProfile.metaDesc,
            alternates: {
                canonical: canonicalUrl,
                languages: {
                    'fr-MA': `https://www.gainable.ma/climatisation/${city.slug}`,
                    'ar-MA': `https://www.gainable.ma/climatisation/${city.slug}?lang=ar`,
                }
            },
            openGraph: {
                title: moroccoProfile.metaTitle,
                description: moroccoProfile.metaDesc,
                url: canonicalUrl,
                type: 'website',
                images: [moroccoProfile.imageHero || '/gainable-fr-climatisation-villa-residentiel.png'],
            }
        };
    }

    // Titres pour villes marocaines non sur-mesure ou villes françaises
    const titleChoices = isMorocco ? [
        `【Devis Gratuit】 Climatisation Gainable & VRV à ${city.name} | Prix en Dirhams`,
        `Installation Climatisation Réversible à ${city.name} | Spécialiste Froid & CVC`,
        `Climatiseur Gainable & Multi-Split à ${city.name} | Devis en Ligne MAD`,
        `Pose Climatisation Inverter & VRV à ${city.name} | Artisans Qualifiés`
    ] : [
        `【Devis Gratuit】 Climatisation à ${city.name} | Prix & Artisans RGE`,
        `Climatisation Réversible & Clim à ${city.name} (${city.zip}) ⚡`,
        `Installation Climatisation Gainable à ${city.name} | [Tarifs 2026]`,
        `Pose Pompe à Chaleur & Climatisation à ${city.name} | Devis`
    ];

    const descChoices = isMorocco ? [
        `▶ Projet de climatisation à ${city.name} ? Gainable.ma est le réseau n°1 des experts CVC au Maroc. Contactez un frigoriste qualifié et obtenez votre devis en Dirhams !`,
        `▶ Climatisation gainable et VRV à ${city.name} : villas, hôtels et tertiaire. Comparez les devis des meilleurs installateurs certifiés au Maroc sans commission.`,
        `▶ Trouvez le meilleur artisan frigoriste à ${city.name}. Installation de pompes à chaleur réversibles, gainable et groupes VRV inverter au Maroc.`
    ] : [
        `▶ Besoin d'une climatisation à ${city.name} (${city.zip}) ? Gainable.fr est le réseau n°1. Contactez un installateur expert RGE local et obtenez un devis gratuit !`,
        `▶ Installation de climatisation à ${city.name} (${city.zip}) : Devis gratuit en 48h. Comparez les tarifs de nos installateurs et frigoristes certifiés RGE.`,
        `▶ Trouvez le meilleur installateur de climatisation à ${city.name} (${city.zip}). Comparez les prix de pose pour climatiseur gainable et pompe à chaleur réversible.`
    ];

    return {
        title: pick(seed, titleChoices, 0),
        description: pick(seed, descChoices, 0),
        alternates: {
            canonical: canonicalUrl,
            ...(isMorocco ? {
                languages: {
                    'fr-MA': `https://www.gainable.ma/climatisation/${city.slug}`,
                    'ar-MA': `https://www.gainable.ma/climatisation/${city.slug}?lang=ar`,
                }
            } : {})
        },
        openGraph: {
            title: `Installateur Climatisation à ${city.name}`,
            description: isMorocco
                ? `Le réseau d'experts CVC et froid au Maroc. Trouvez les meilleurs artisans locaux à ${city.name}.`
                : `Le réseau national des experts du froid. Trouvez les meilleurs artisans locaux à ${city.name}.`,
            url: canonicalUrl,
            type: 'website',
            images: ['/gainable-fr-climatisation-villa-residentiel.png'],
        }
    };
}

import { B2bCaptureBanner } from "@/components/features/b2b-capture-banner";

function getNearbyCities(currentCity: typeof ALL_CITIES[0]) {
    return ALL_CITIES
        .filter(c => c.slug !== currentCity.slug && (c.department === currentCity.department || c.region === currentCity.region))
        .slice(0, 6);
}

// 4. Page Component
export default async function CityPage({ params }: PageProps) {
    const { city: citySlug } = await params;
    const city = ALL_CITIES.find(c => c.slug === citySlug);

    if (!city) {
        notFound();
    }

    const seed = simpleHash(city.slug);

    const isInternational = city.country && city.country !== 'FR';
    const isMorocco = city.country === 'MA';
    const isSwitzerland = city.country === 'CH';

    let currency = '€';
    let priceMultiplier = 1;

    if (isMorocco) {
        currency = 'MAD';
    } else if (isSwitzerland) {
        currency = 'CHF';
        priceMultiplier = 1.6;
    }

    const currencyCode = isSwitzerland ? 'CHF' : isMorocco ? 'MAD' : 'EUR';

    // Marché marocain : calibré sur les prix réels constatés en Dirhams (matériel + réseau aéraulique + pose clé en main)
    // Gainable standard : 26 000 MAD à 52 000 MAD de base
    // France / Suisse : base 12 000 € à 18 000 €
    const priceMinRaw = isMorocco 
        ? 26000 * city.priceIndex 
        : 12000 * city.priceIndex * priceMultiplier;
    const priceMaxRaw = isMorocco 
        ? 52000 * city.priceIndex 
        : 18000 * city.priceIndex * priceMultiplier;

    const roundTo = isMorocco ? 500 : 100;
    const priceMin = Math.round(priceMinRaw / roundTo) * roundTo;
    const priceMax = Math.round(priceMaxRaw / roundTo) * roundTo;

    const priceMinStr = priceMin.toLocaleString('fr-FR');
    const priceMaxStr = priceMax.toLocaleString('fr-FR');

    // Pricing table estimates based on local price index
    const priceMonoMin = isMorocco 
        ? Math.round((4500 * city.priceIndex) / 100) * 100 
        : Math.round((1500 * city.priceIndex * priceMultiplier) / 100) * 100;
    const priceMonoMax = isMorocco 
        ? Math.round((8500 * city.priceIndex) / 100) * 100 
        : Math.round((3000 * city.priceIndex * priceMultiplier) / 100) * 100;

    const priceMultiMin = isMorocco 
        ? Math.round((14000 * city.priceIndex) / 100) * 100 
        : Math.round((3500 * city.priceIndex * priceMultiplier) / 100) * 100;
    const priceMultiMax = isMorocco 
        ? Math.round((24000 * city.priceIndex) / 100) * 100 
        : Math.round((6500 * city.priceIndex * priceMultiplier) / 100) * 100;

    const priceGainableMin = priceMin;
    const priceGainableMax = priceMax;

    const priceAirzoneMin = isMorocco 
        ? Math.round((48000 * city.priceIndex) / 500) * 500 
        : Math.round((priceMin * 1.25) / 100) * 100;
    const priceAirzoneMax = isMorocco 
        ? Math.round((78000 * city.priceIndex) / 500) * 500 
        : Math.round((priceMax * 1.25) / 100) * 100;

    // ** SPINTAX ENGINE FOR UNIQUE TEXT **
    const heroH1 = pick(seed, isMorocco ? [
        `Climatisation Gainable & VRV \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Installation Climatisation Réversible \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Spécialistes CVC & Climatisation \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Votre Génie Climatique & Gainable \n<span class="text-[#D59B2B]">à ${city.name}</span>`
    ] : [
        `Climatisation & Clim Réversible \n<span class="text-[#D59B2B]">à ${city.name} (${city.zip})</span>`,
        `Installation de Climatisation \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Spécialistes Climatisation Gainable \n<span class="text-[#D59B2B]">à ${city.name}</span>`,
        `Votre Pompe à Chaleur Réversible \n<span class="text-[#D59B2B]">à ${city.name}</span>`
    ], 1);

    // Block 1: Installateur de climatisation Choices
    const installerChoices = isMorocco ? [
        `Trouver un <strong>installateur de climatisation qualifié à ${city.name}</strong> est essentiel pour garantir la durabilité de votre équipement face aux fortes chaleurs estivales. Notre réseau d'artisans frigoristes et climaticiens à ${city.name} intervient selon les règles de l'art et les recommandations professionnelles de l'<strong>AMPF (Association Marocaine des Professionnels du Froid)</strong>. De l'étude thermique préalable au dimensionnement aéraulique de vos gainables et systèmes VRV, vous bénéficiez d'une mise en service certifiée.`,
        `La pose d'une <strong>climatisation à ${city.name}</strong> nécessite une parfaite maîtrise de la manipulation des fluides frigorigènes et des technologies Inverter tropicalisées (classe T3 jusqu'à +52°C). C'est pourquoi nous sélectionnons des entreprises marocaines réputées disposant de techniciens chevronnés. Un <strong>installateur qualifié à ${city.name}</strong> saura évaluer l'isolation de votre villa, riad ou plateau de bureaux afin de vous proposer l'équipement idéal sans surconsommation d'électricité.`,
        `Faire appel à un <strong>professionnel CVC qualifié à ${city.name}</strong> pour vos travaux de génie climatique est le gage d'un confort acoustique d'exception (< 21 dB) et d'une finition irréprochable. De l'emplacement de l'unité extérieure tropicalisée jusqu'à la pose de plénums motorisés multizones (type Airzone), nos partenaires locaux spécialisés en <strong>climatisation réversible à ${city.name}</strong> gèrent l'intégralité du chantier avec rigueur.`
    ] : [
        `Trouver le bon <strong>installateur de climatisation à ${city.name}</strong> est essentiel pour garantir la durabilité de votre équipement. Notre réseau d'artisans locaux certifiés RGE QualiPAC ou qualifiés CVC à ${city.name} assure une étude de dimensionnement thermique rigoureuse avant toute pose. Que vous soyez dans le centre historique ou dans les secteurs résidentiels, faire appel à un <strong>technicien frigoriste qualifié à ${city.name}</strong> vous garantit une installation conforme aux normes environnementales et éligible aux aides de l'État.`,
        `La pose d'une <strong>climatisation à ${city.name}</strong> nécessite une habilitation à la manipulation des fluides frigorigènes. C'est pourquoi nous sélectionnons uniquement des entreprises locales disposant d'assurances décennales solides et de certifications officielles. Un <strong>installateur qualifié à ${city.name}</strong> saura évaluer l'isolation de votre maison ou appartement afin de vous proposer l'équipement idéal sans surdimensionnement inutile.`,
        `Faire appel à un <strong>professionnel RGE à ${city.name}</strong> pour vos travaux de génie climatique est le gage d'un travail soigné. De l'emplacement de l'unité extérieure pour limiter les nuisances sonores jusqu'à la mise en service réglementaire, nos partenaires locaux spécialisés en <strong>climatisation réversible à ${city.name}</strong> gèrent l'intégralité du chantier de manière sereine et transparente.`
    ];

    // Block 2: Prix / Budget Choices
    const pricingChoices = isMorocco ? [
        `Le <strong>prix d'une climatisation à ${city.name}</strong> est établi en Dirhams (MAD) selon la puissance frigorifique requise (en BTU ou kW), le nombre d'unités et la typologie de votre bâtiment. Pour une pièce unique (mono-split inverter), comptez généralement entre ${priceMonoMin.toLocaleString('fr-FR')} MAD et ${priceMonoMax.toLocaleString('fr-FR')} MAD matériel et pose inclus. Pour équiper une villa ou un bureau à ${city.name}, le gainable centralisé démarre dès ${priceGainableMin.toLocaleString('fr-FR')} MAD et se situe en moyenne entre ${priceGainableMin.toLocaleString('fr-FR')} MAD et ${priceAirzoneMax.toLocaleString('fr-FR')} MAD pour les configurations multizones avec régulation Airzone ou VRV.`,
        `Budgétiser son projet de confort thermique à ${city.name} passe par une estimation transparente. Un <strong>système gainable réversible à ${city.name}</strong> représente un investissement très rentable sur la durée grâce aux compresseurs Inverter à haute efficacité énergétique qui diminuent la facture d'électricité jusqu'à 45%. Comparez facilement plusieurs <strong>devis climatisation en Dirhams à ${city.name}</strong> sans frais d'intermédiaire.`,
        `Quel budget prévoir pour climatiser ou chauffer votre intérieur à ${city.name} ? Outre le groupe et les diffuseurs, l'installation par un frigoriste qualifié intègre le tirage au vide, les liaisons frigorifiques isolées et l'équilibrage des débits d'air. Obtenir un <strong>devis gratuit à ${city.name}</strong> vous permet de comparer les marques leaders mondiales adaptées au climat marocain comme Daikin, Carrier, Mitsubishi Electric ou Midea.`
    ] : [
        `Le <strong>prix d'une climatisation à ${city.name}</strong> dépend principalement de la puissance nécessaire (exprimée en BTU ou kW) et du type de diffuseurs. Pour une pièce unique (mono-split), comptez généralement entre 1 500 € et 3 000 € matériel et pose inclus. Pour équiper une maison complète à ${city.name}, les tarifs varient selon le nombre de pièces (multi-split ou gainable centralisé). Le coût de la main d'œuvre locale fluctue en fonction de la complexité du réseau électrique et du passage des liaisons frigorifiques.`,
        `Budgétiser son projet de confort thermique à ${city.name} passe par une comparaison objective des tarifs. Un <strong>système gainable réversible à ${city.name}</strong> représente un investissement initial plus important qu'un split mural classique, mais valorise fortement votre patrimoine immobilier. L'indice de prix local et le coût moyen des fournitures influencent le montant final de votre <strong>devis climatisation à ${city.name}</strong>, qu'il s'agisse de rénovation ou de neuf.`,
        `Quel budget prévoir pour climatiser ou chauffer son logement à ${city.name} ? Outre le matériel, les coûts d'installation par un professionnel habilité intègrent l'équilibrage des réseaux de ventilation et la pose des supports antivibratiles. Obtenir un <strong>devis gratuit à ${city.name}</strong> permet de comparer sereinement les prix des marques leaders comme Daikin, Mitsubishi Electric et Heiwa.`
    ];

    // Block 3: PAC Choices
    const pacChoices = isMorocco ? [
        `Face au dérèglement climatique et aux pics caniculaires à ${city.name}, la <strong>pompe à chaleur réversible (climatisation réversible)</strong> est indispensable toute l'année. Grâce à un rendement élevé (SCOP > 4 et SEER > 7), elle assure une fraîcheur constante lors des étés torrides et un apport de chaleur économique et doux durant les nuits fraîches d'hiver à ${city.name}.`,
        `À ${city.name}, la transition vers des équipements thermodynamiques performants permet de réduire la pression sur le réseau électrique. Les <strong>pompes à chaleur réversibles inverter à ${city.name}</strong> s'adaptent parfaitement au climat local en modulant leur régime moteur au watt près, évitant les pics de surconsommation tout en préservant la fraîcheur intérieure.`,
        `Investir dans une <strong>PAC réversible ou un système VRV à ${city.name}</strong> permet d'économiser jusqu'à la moitié de sa dépense énergétique en climatisation. Nos partenaires installateurs à ${city.name} vous accompagnent dans le choix de technologies tropicalisées capables de maintenir leur puissance frigorifique nominale jusqu'à +48°C extérieur.`
    ] : [
        `Une <strong>pompe à chaleur réversible à ${city.name}</strong> (PAC air-air ou air-eau) est la solution thermodynamique par excellence pour faire des économies d'énergie. En captant les calories gratuites de l'air extérieur, elle restitue jusqu'à 4 fois plus d'énergie qu'elle n'en consomme (rendement SCOP > 4). C'est un excellent moyen de remplacer vos anciens radiateurs énergivores à ${city.name} tout en profitant d'un confort optimal en été comme en hiver.`,
        `À ${city.name}, la transition vers des systèmes de chauffage plus durables est encouragée. La <strong>pompe à chaleur réversible à ${city.name}</strong> s'adapte parfaitement aux variations climatiques de la région de ${city.region}. En mode chauffage, elle garantit un apport thermique régulier même par grand froid, tandis que son mode climatisation rafraîchit agréablement votre intérieur pendant les fortes chaleurs estivales à ${city.name}.`,
        `Investir dans une <strong>PAC réversible à ${city.name}</strong> permet de diviser ses factures de chauffage par trois. Ce système écologique réduit considérablement l'empreinte carbone de votre habitation. Nos installateurs certifiés à ${city.name} vous accompagnent dans le choix de la technologie (inverter, bi-bloc) et l'optimisation des réglages pour un confort constant.`
    ];

    // Block 4: Gainable Choices
    const gainableChoices = isMorocco ? [
        `La <strong>climatisation gainable à ${city.name}</strong> est le choix d'excellence pour les villas, riads, appartements de haut standing et locaux tertiaires. Complètement dissimulée dans les faux-plafonds, elle diffuse un air pur et homogène par de discrètes grilles de soufflage linéaires. Couplée à un <strong>système de régulation pièce par pièce (type Airzone) à ${city.name}</strong>, elle permet à chaque membre de la famille ou collaborateur de choisir sa température idéale.`,
        `Vous souhaitez préserver l'élégance architecturale de vos pièces à ${city.name} sans encombrer les murs d'unités split ? Le <strong>gainable réversible à ${city.name}</strong> offre un silence de fonctionnement incomparable (< 21 dB en vitesse lente). Nos frigoristes partenaires réalisent des réseaux de gaines calorifugées sur-mesure afin d'éviter tout choc thermique ou condensation dans les faux-plafonds.`,
        `Le <strong>gainable à ${city.name}</strong> valorise durablement votre patrimoine immobilier au Maroc. Son installation requiert un calcul précis des pertes de charge et des débits d'air. Confier votre chantier à un expert certifié à ${city.name} garantit une température homogène sans courant d'air direct et un système durable conforme aux normes de l'AMPF.`
    ] : [
        `La <strong>climatisation gainable à ${city.name}</strong> est le choix premium pour les villas et appartements recherchant un confort invisible. Intégrée dans les combles ou les faux-plafonds, elle diffuse l'air par de fines grilles linéaires ultra-discrètes. Couplée à un <strong>système intelligent (type Airzone) à ${city.name}</strong>, elle permet de piloter la température de chaque pièce de votre logement de manière indépendante, maximisant ainsi le confort et les économies.`,
        `Vous souhaitez éviter les unités intérieures disgracieuses sur vos murs à ${city.name} ? Le <strong>gainable réversible à ${city.name}</strong> est la réponse idéale. Son fonctionnement est d'un silence absolu puisque l'unité intérieure principale est déportée dans des espaces non habités. Nos frigoristes certifiés à ${city.name} réalisent le réseau de gaines isolées sur-mesure pour un débit d'air doux et sans aucun courant d'air direct.`,
        `Le <strong>gainable à ${city.name}</strong> s'impose dans les projets de construction et de rénovation haut de gamme. Sa conception technique requiert un véritable savoir-faire pour équilibrer les débits d'air soufflé et repris. Confier son projet de climatisation invisible à un expert qualifié à ${city.name} garantit un système silencieux, performant et parfaitement intégré.`
    ];

    const contentInstaller = pick(seed, installerChoices, 3);
    const contentPricing = pick(seed, pricingChoices, 4);
    const contentPac = pick(seed, pacChoices, 5);
    const contentGainable = pick(seed, gainableChoices, 6);

    const siteDomain = isMorocco ? 'https://www.gainable.ma' : 'https://www.gainable.fr';

    // FAQ Items adaptés par pays
    const faqItems = isMorocco ? [
        {
            q: `Quel budget prévoir pour une climatisation gainable à ${city.name} ?`,
            a: `Pour une installation complète de climatisation gainable à ${city.name}, comptez entre ${priceMin.toLocaleString('fr-FR')} MAD et ${priceMax.toLocaleString('fr-FR')} MAD pour 100m² à 150m², matériel inverter tropicalisé et pose sur-mesure inclus selon la configuration des faux-plafonds.`
        },
        {
            q: `Pourquoi privilégier un système VRV / Inverter tropicalisé (classe T3) à ${city.name} ?`,
            a: `Face aux chaleurs caniculaires estivales et au dérèglement climatique au Maroc, un compresseur tropicalisé T3 garantit un rafraîchissement sans défaillance jusqu'à +52°C extérieur, tout en réduisant la consommation électrique de 35% à 50% par rapport aux climatiseurs traditionnels on/off.`
        },
        {
            q: `Quelles sont les normes environnementales et de fluides frigorigènes (AMPF / Amendement de Kigali) ?`,
            a: `En conformité avec l'Amendement de Kigali ratifié par le Royaume du Maroc et les préconisations de l'AMPF (Association Marocaine des Professionnels du Froid), les installations s'orientent vers des fluides éco-responsables à faible impact carbone (R32, R290 et fluides naturels), garantissant la pérennité de vos équipements et la conformité aux futures réglementations.`
        },
        {
            q: `Quelle est la durée moyenne des travaux d'installation à ${city.name} ?`,
            a: `Comptez en moyenne 1 à 2 jours ouvrés pour des unités split ou multi-split, et 3 à 5 jours pour un système gainable complet avec passage des gaines calorifugées et régulation multizone Airzone dans votre villa, hôtel ou bureau à ${city.name}.`
        }
    ] : [
        {
            q: `Quel budget prévoir pour une clim gainable à ${city.name} ?`,
            a: `Pour une installation complète à ${city.name}, comptez entre ${priceMin.toLocaleString('fr-FR')} € et ${priceMax.toLocaleString('fr-FR')} € pour 100m², selon la complexité et les technologies de régulation thermique.`
        },
        {
            q: "Faut-il de l'entretien ?",
            a: `Absolument. Un filtre encrassé est la cause n°1 de perte de performance et d'allergies. Un entretien périodique par un technicien agréé à ${city.name} est indispensable pour préserver la garantie décennale.`
        },
        {
            q: `Quelle est la durée des travaux d'installation à ${city.name} ?`,
            a: `En moyenne, comptez 1 à 2 jours de travaux pour un split mural classique, et 3 à 5 jours pour un système gainable complet avec passage dans les faux-plafonds dans votre logement à ${city.name}.`
        },
        {
            q: `Quelles aides financières sont disponibles pour installer une PAC à ${city.name} ?`,
            a: `Selon vos ressources, vous pouvez prétendre à MaPrimeRénov', aux Certificats d'Économie d'Énergie (CEE), à la TVA réduite et à l'éco-PTZ à ${city.name}, à condition que la pose soit effectuée par un installateur certifié RGE.`
        }
    ];

    // Schema.org
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Service",
                "name": `Installation Climatisation Gainable à ${city.name}`,
                "provider": {
                    "@type": "Organization",
                    "name": isMorocco ? "Gainable.ma" : "Gainable.fr",
                    "url": siteDomain
                },
                "areaServed": {
                    "@type": "City",
                    "name": city.name
                },
                "description": `Installation, entretien et dépannage de climatisation réversible gainable à ${city.name}.`,
                "offers": {
                    "@type": "AggregateOffer",
                    "priceCurrency": currencyCode,
                    "lowPrice": priceMin.toString(),
                    "highPrice": priceMax.toString(),
                    "offerCount": "3",
                    "priceValidUntil": "2026-12-31",
                    "availability": "https://schema.org/InStock"
                }
            },
            {
                "@type": "FAQPage",
                "@id": `${siteDomain}/climatisation/${city.slug}#faq`,
                "mainEntity": faqItems.map(item => ({
                    "@type": "Question",
                    "name": item.q,
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": item.a
                    }
                }))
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
                        "name": isMorocco ? "Annuaire Maroc" : "Trouver un installateur",
                        "item": `${siteDomain}/trouver-installateur`
                    },
                    {
                        "@type": "ListItem",
                        "position": 3,
                        "name": `Climatisation ${city.name}`,
                        "item": `${siteDomain}/climatisation/${city.slug}`
                    }
                ]
            }
        ]
    };

    let localExperts: any[] = [];
    let carouselExperts: any[] = [];
    let totalDeptExperts = 0;
    let globalExpertsCount = 50;
    let relatedArticles: any[] = [];
    let extraCityArticles: any[] = [];
    const cityCountry: GainableCountryCode =
        city.country === 'MA'
            ? 'MA'
            : city.country === 'CH'
                ? 'CH'
                : city.country === 'BE'
                    ? 'BE'
                    : 'FR';

    const SYSTEM_SLUGS = ['gainable-fr', 'redaction-gainable', 'bureau-etude-gainable'];

    try {
        const { experts: allActiveExperts, artisanArticles: allArtisanArticles } = await getCachedCitySeoPool();
        const cityLower = city.name.toLowerCase();

        const deptMatches = allActiveExperts.filter(
            (e) =>
                (e.ville || '').toLowerCase().includes(cityLower) ||
                (city.department && (e.code_postal || '').startsWith(city.department))
        );

        localExperts = deptMatches.slice(0, 3);
        const countryMatches = allActiveExperts.filter(
            (e) =>
                normalizeCountryIso(e.pays, 'FR') === cityCountry &&
                !deptMatches.some((d) => d.slug === e.slug)
        );
        const remainingMatches = allActiveExperts.filter(
            (e) =>
                !deptMatches.some((d) => d.slug === e.slug) &&
                !countryMatches.some((c) => c.slug === e.slug)
        );
        carouselExperts = [...deptMatches, ...countryMatches, ...remainingMatches].slice(0, 6);
        totalDeptExperts = city.department
            ? allActiveExperts.filter((e) => (e.code_postal || '').startsWith(city.department)).length
            : deptMatches.length;
        globalExpertsCount = allActiveExperts.length;

        // 1. Prioritize real artisan articles targeting this city or department (in-memory from cached pool, 0 Disk IO)
        const matchedArtisan = allArtisanArticles
            .filter(
                (a) =>
                    (a.targetCity || '').toLowerCase().includes(cityLower) ||
                    (a.title || '').toLowerCase().includes(cityLower) ||
                    (city.department && (a.expert?.code_postal || '').startsWith(city.department))
            )
            .slice(0, 3);

        relatedArticles = [...matchedArtisan];

        // 2. Always fetch local articles targeting this exact city (de-orphans local guides, cached 24h via ISR)
        const existingArtisanIds = relatedArticles.map((a) => a.id);
        const cityArticles = await prisma.article.findMany({
            where: {
                status: 'PUBLISHED',
                targetCity: city.name,
                ...(existingArtisanIds.length > 0 ? { id: { notIn: existingArtisanIds } } : {}),
            },
            take: 12,
            select: { id: true, title: true, slug: true, mainImage: true, introduction: true, expert: { select: { slug: true } } },
        });

        const neededForCards = Math.max(0, 3 - relatedArticles.length);
        relatedArticles = [...relatedArticles, ...cityArticles.slice(0, neededForCards)];
        extraCityArticles = cityArticles.slice(neededForCards);

        // 3. Final fallback to latest real artisan articles nationwide (from cached pool, 0 Disk IO)
        if (relatedArticles.length < 3) {
            const existingIds = new Set(relatedArticles.map((a) => a.id));
            const fallback = allArtisanArticles
                .filter((a) => !existingIds.has(a.id))
                .slice(0, 3 - relatedArticles.length);
            relatedArticles = [...relatedArticles, ...fallback];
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
            {carouselExperts.length >= 3 && (
                <ItemListJsonLd
                    name={`Installateurs de climatisation gainable & PAC recommandés à ${city.name}`}
                    description={`Sélection d'entreprises certifiées en climatisation réversible, gainable et pompes à chaleur intervenant à ${city.name}.`}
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
                    }))}
                />
            )}

            <section className="relative h-[500px] lg:h-[600px] flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 z-0">
                    <Image src={heroImage} alt={`Climatisation à ${city.name}`} fill className="object-cover" priority sizes="100vw" />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-900/85 via-slate-900/70 to-slate-900/85"></div>
                </div>

                <div className="container mx-auto px-6 relative z-10 text-center text-white">
                    <span className="inline-block py-1 px-4 rounded-full bg-white/20 backdrop-blur-md !text-white font-medium text-sm mb-6 border border-white/30 shadow-sm">
                        {isMorocco ? (
                            <>
                                🇲🇦 {city.name} {moroccoProfile?.arabicName ? `(${moroccoProfile.arabicName})` : ''} • {city.region}
                            </>
                        ) : (
                            `${city.department} • ${city.region}`
                        )}
                    </span>
                    <h1 style={{ color: '#ffffff' }} className="text-4xl md:text-5xl lg:text-6xl font-extrabold mb-6 font-montserrat tracking-tight leading-tight !text-white text-white drop-shadow-md" dangerouslySetInnerHTML={{ __html: heroH1 }}></h1>
                    <p className="text-xl md:text-2xl text-slate-100 max-w-2xl mx-auto mb-10 leading-relaxed font-light drop-shadow-sm">
                        {pick(seed, [
                            "Dites adieu aux unités apparentes.",
                            "Le confort thermique intégral 4 saisons.",
                            "Technologie d'avenir pour votre bien.",
                            "La solution invisible et silencieuse."
                        ], 6)} {city.catchphrase}.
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

            {localExperts.length > 0 && (
                <section className="py-16 bg-white border-b border-slate-100">
                    <div className="container mx-auto px-6 max-w-6xl">
                        <div className="text-center mb-12">
                            <h2 className="text-3xl font-bold text-[#1F2D3D] mb-4">Installateurs recommandés à {city.name}</h2>
                            <p className="text-slate-500">Sélectionnés pour leur expertise et leur proximité.</p>
                        </div>
                        <div className="grid md:grid-cols-3 gap-8">
                            {localExperts.map(expert => (
                                <Link key={expert.id} href={`/pro/${expert.slug}`} className="group h-full">
                                    <div className="border border-slate-200 rounded-2xl p-6 hover:shadow-xl hover:border-[#D59B2B]/30 transition-all bg-white h-full flex flex-col items-center text-center group-hover:-translate-y-1">
                                        <div className="w-24 h-24 relative mb-6 p-2 border border-slate-100 rounded-full bg-slate-50">
                                            {expert.logo_url ? (
                                                <img src={expert.logo_url} alt={`Logo ${expert.nom_entreprise} - Artisan Climatisation ${isMorocco ? 'CVC' : 'RGE'} ${city.name}`} className="object-contain w-full h-full rounded-full" />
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
            )}

            <section className="py-16 bg-slate-900 text-white overflow-hidden relative">
                <div className="container mx-auto px-6 relative z-10">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 text-center">
                        <div className="p-4 md:p-6 bg-white/5 rounded-2xl backdrop-blur-sm border border-white/10">
                            <div className="text-3xl md:text-4xl font-extrabold text-[#D59B2B] mb-2">{totalDeptExperts > 0 ? totalDeptExperts : (globalExpertsCount > 50 ? "50+" : globalExpertsCount)}</div>
                            <div className="text-[10px] md:text-sm text-slate-300 font-medium uppercase tracking-wider">{totalDeptExperts > 0 ? "Installateurs Locaux" : "Experts Partenaires"}</div>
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

            {/* SECTION SPÉCIFIQUE MAROC : DYNAMISME ÉCONOMIQUE, INFRASTRUCTURES 2030, CLIMAT TROPICAL T3 & AMPF */}
            {isMorocco && (
                <section className="py-20 bg-gradient-to-b from-slate-900 to-slate-800 text-white border-t border-slate-700/50">
                    <div className="container mx-auto px-6 max-w-6xl">
                        {/* HEADER SECTION */}
                        <div className="text-center max-w-4xl mx-auto mb-16">
                            <span className="inline-flex items-center gap-2 py-1.5 px-4 rounded-full bg-[#D59B2B]/20 text-[#D59B2B] text-xs font-bold uppercase tracking-wider border border-[#D59B2B]/30 mb-4">
                                <Sparkles className="w-4 h-4" />
                                Vision Maroc 2030 & Essor Économique
                            </span>
                            <h2 style={{ color: '#ffffff' }} className="text-3xl md:text-5xl font-extrabold font-montserrat tracking-tight leading-tight mb-6 !text-white text-white drop-shadow-md">
                                {moroccoProfile?.editorialH2 || `Génie Climatique & Vision 2030 à ${city.name} : Confort Thermique Haute Précision`}
                            </h2>
                            <p className="text-slate-300 text-lg md:text-xl leading-relaxed font-light">
                                {moroccoProfile?.editorialText || `Locomotive économique de l'Afrique du Nord, le Maroc vit une mutation spectaculaire portée par la Coupe du Monde 2030, l'expansion du réseau TGV Al Boraq, le pôle Tanger Med et le boom touristique historique (dépassant 19,8 millions de visiteurs). À ${city.name}, cette modernisation des infrastructures tertiaires, industrielles et résidentielles s'accompagne d'une exigence accrue en matière de génie climatique. Face au dérèglement climatique et aux étés caniculaires, les installations de climatisation gainable et de systèmes VRV/DRV Inverter garantissent une température intérieure optimale tout en réduisant la facture d'électricité de 35% à 50%.`}
                            </p>
                        </div>

                        {/* PHOTO EMBLEMÈATIQUE CASABLANCA (OU GRAND MAROC) */}
                        {city.slug === 'casablanca' && (
                            <div className="mb-16 rounded-3xl overflow-hidden border border-white/10 shadow-2xl relative h-72 md:h-96 group">
                                <Image 
                                    src="/images/casablanca-business-hassan2.jpg" 
                                    alt="Casablanca - Mosquée Hassan II et Quartier d'Affaires" 
                                    fill 
                                    className="object-cover group-hover:scale-105 transition-transform duration-700" 
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent"></div>
                                <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between text-white">
                                    <div>
                                        <div className="text-sm uppercase tracking-wider text-[#D59B2B] font-bold">Casablanca • Hub Financier & Rayonnement Mondial</div>
                                        <div className="text-lg md:text-xl font-bold !text-white">Mosquée Hassan II & Pôle d'Affaires : Le Génie Climatique au Cœur de la Métropole</div>
                                    </div>
                                    <span className="hidden md:inline-block py-1 px-3 rounded-full bg-white/20 backdrop-blur-md text-xs border border-white/30">
                                        Vision 2030
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* 3 STATS CLÉS */}
                        <div className="grid md:grid-cols-3 gap-6 mb-16">
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                                <div className="w-12 h-12 rounded-xl bg-[#D59B2B]/10 text-[#D59B2B] flex items-center justify-center mb-4">
                                    <TrendingUp className="w-6 h-6" />
                                </div>
                                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Dynamisme Économique</div>
                                <div className="text-xl font-bold !text-white text-white mb-2">{moroccoProfile?.stats.visitorsOrBiz || "Hub Économique & Mondial 2030"}</div>
                                <p className="text-sm text-slate-400">Croissance soutenue des investissements dans l'hôtellerie, les parcs d'affaires et les infrastructures d'accueil.</p>
                            </div>

                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4">
                                    <Zap className="w-6 h-6" />
                                </div>
                                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Efficacité Énergétique</div>
                                <div className="text-xl font-bold !text-white text-white mb-2">{moroccoProfile?.stats.energySavingTarget || "Jusqu'à -45% Électricité (Inverter T3)"}</div>
                                <p className="text-sm text-slate-400">Compresseurs inverter modulants pour amortir les coûts énergétiques sur le réseau de distribution.</p>
                            </div>

                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                                <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-4">
                                    <Fan className="w-6 h-6" />
                                </div>
                                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Technologie Préconisée</div>
                                <div className="text-xl font-bold !text-white text-white mb-2">{moroccoProfile?.stats.keyTech || "Gainable Silencieux & VRV Multizone"}</div>
                                <p className="text-sm text-slate-400">Régulation pièce par pièce Airzone et diffusion sans nuisance sonore (&lt; 21 dB).</p>
                            </div>
                        </div>

                        {/* BOX DIRECTIVES AMPF & FLUIDES FRIGORIGÈNES (KIGALI) */}
                        <div className="bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-500/30 rounded-3xl p-8 md:p-10 mb-16 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
                            <div className="flex flex-col md:flex-row gap-6 items-start">
                                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0 border border-emerald-500/30">
                                    <ShieldAlert className="w-8 h-8" />
                                </div>
                                <div className="space-y-4 flex-1">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h3 className="text-2xl font-bold !text-white text-white font-montserrat">
                                            Réglementation CVC, Recommandations AMPF & Amendement de Kigali
                                        </h3>
                                        <span className="py-1 px-3 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
                                            Normes Marocaines
                                        </span>
                                    </div>
                                    <p className="text-slate-300 leading-relaxed">
                                        {moroccoProfile?.refrigerantAdvice || "Dans le cadre de l'Amendement de Kigali ratifié par le Royaume du Maroc et des orientations techniques de l'AMPF (Association Marocaine des Professionnels du Froid), les installations professionnelles et résidentielles amorcent le basculement définitif du fluide R410A vers le R32 et les fluides naturels (R290, CO2 transcritique). Pour résister aux canicules estivales dépassant +48°C, nos frigoristes préconisent des compresseurs tropicalisés (classe T3 jusqu'à +52°C) avec échangeurs traités anti-corrosion, couplés à des variateurs de fréquence Inverter limitant les pointes d'intensité sur le réseau électrique."}
                                    </p>
                                    <div className="pt-2 flex flex-wrap gap-4 text-xs text-slate-400">
                                        <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-400" /> Respect du Protocole de Montréal & Kigali</span>
                                        <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-400" /> Partenariat Professionnel AMPF (ampf.ma)</span>
                                        <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-400" /> Compresseurs Tropicalisés T3 (+52°C)</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* GRANDS PROJETS STRUCTURANTS (SI DISPONIBLE) */}
                        {moroccoProfile?.keyProjects && moroccoProfile.keyProjects.length > 0 && (
                            <div className="mb-16">
                                <h3 className="text-2xl font-bold !text-white text-white mb-8 text-center font-montserrat flex items-center justify-center gap-3">
                                    <Building2 className="w-7 h-7 text-[#D59B2B]" />
                                    Grands Chantiers & Infrastructures Régionales à {city.name}
                                </h3>
                                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {moroccoProfile.keyProjects.map((project, pIdx) => (
                                        <div key={pIdx} className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-[#D59B2B]/40 transition-colors">
                                            <div className="w-2 h-2 rounded-full bg-[#D59B2B] mb-3"></div>
                                            <div className="font-semibold !text-white text-white text-sm leading-snug">{project}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 4 APPLICATIONS MÉTIERS CLIMATISATION AU MAROC */}
                        <div>
                            <h3 className="text-2xl font-bold !text-white text-white mb-8 text-center font-montserrat">
                                Solutions de Climatisation Adaptées à Chaque Secteur à {city.name}
                            </h3>
                            <div className="grid md:grid-cols-4 gap-6">
                                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6">
                                    <h4 className="font-bold !text-[#D59B2B] text-lg mb-2">Bureaux & Tertiaire</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        Systèmes VRV / DRV 3 tubes à récupération d'énergie pour open spaces, call centers et sièges d'entreprises. Régulation zone par zone et filtration médicale.
                                    </p>
                                </div>
                                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6">
                                    <h4 className="font-bold !text-[#D59B2B] text-lg mb-2">Hôtellerie & Riads</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        Climatisation gainable ultra-silencieuse (&lt; 21 dB) conçue pour les suites hôtelières, maisons d'hôtes et résidences de standing sans altérer le cachet architectural.
                                    </p>
                                </div>
                                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6">
                                    <h4 className="font-bold !text-[#D59B2B] text-lg mb-2">Villas & Résidentiel</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        Climatisation invisible gainable Airzone : diffusion discrète par grilles linéaires et contrôle thermique indépendant depuis smartphone ou domotique.
                                    </p>
                                </div>
                                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6">
                                    <h4 className="font-bold !text-[#D59B2B] text-lg mb-2">Froid Commercial</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        Chambres froides positives et négatives, vitrines réfrigérées et tunnels de surgélation conformes aux normes d'hygiène ONSSA pour l'agro-alimentaire.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* UNIQUE SEO CONTENU SPINTAXÉ ET ENRICHI */}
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
                                    {isMorocco ? <TrendingUp className="w-8 h-8 text-[#D59B2B]" /> : <Euro className="w-8 h-8 text-[#D59B2B]" />}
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

                            {/* SECTION 3: POMPE A CHALEUR */}
                            <div className="space-y-4">
                                <h2 className="text-3xl font-bold text-[#1F2D3D] mb-4 flex items-center gap-2 font-montserrat">
                                    <Timer className="w-8 h-8 text-[#D59B2B]" />
                                    Pompe à chaleur réversible à {city.name} : Confort & Économies d'énergie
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

            {relatedArticles.length > 0 && (
                <section className="py-16 bg-white border-t border-slate-100">
                    <div className="container mx-auto px-6 max-w-6xl">
                        <h2 className="text-2xl font-bold text-[#1F2D3D] mb-8">Guides et conseils récents à {city.name}</h2>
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
                                            <span className="text-xs font-bold text-[#D59B2B] mt-auto">Lire l'article &rarr;</span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                        {extraCityArticles.length > 0 && (
                            <div className="mt-10 pt-8 border-t border-slate-100">
                                <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                                    <h3 className="text-base font-bold text-[#1F2D3D]">
                                        Dossiers techniques &amp; études locales complémentaires à {city.name}
                                    </h3>
                                    <Link href="/articles" className="text-xs font-semibold text-[#D59B2B] hover:underline">
                                        Toute la bibliothèque technique →
                                    </Link>
                                </div>
                                <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {extraCityArticles.map((art) => (
                                        <li key={art.id}>
                                            <Link
                                                href={`/entreprise/${art.expert.slug}/articles/${art.slug}`}
                                                className="block p-3.5 rounded-xl bg-slate-50 hover:bg-[#FFF8ED] border border-slate-100 hover:border-[#D59B2B] text-sm font-medium text-slate-700 hover:text-[#D59B2B] transition-all line-clamp-2"
                                            >
                                                {art.title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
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
            />

            <section className="py-20 bg-[#D59B2B] relative overflow-hidden">
                <div className="container mx-auto px-6 text-center relative z-10 text-white">
                    <h2 className="text-3xl md:text-4xl font-bold mb-6">Prêt à climatiser votre logement à {city.name} ?</h2>
                    <p className="text-xl opacity-90 mb-10 max-w-2xl mx-auto">Recevez jusqu'à 3 devis gratuits d'artisans locaux, rigoureusement sélectionnés.</p>
                    <div className="flex justify-center">
                        {isInternational ? (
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
