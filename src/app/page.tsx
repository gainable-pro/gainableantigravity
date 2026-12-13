import { Metadata } from 'next';
import { headers } from 'next/headers';
import SearchPageClient from '@/app/trouver-installateur/search-client';
import { getExperts } from '@/lib/experts';
import { CITIES_100 } from "@/data/cities-100";
import { CITIES_EXTENDED } from "@/data/cities-extended";
import { slugify } from '@/lib/utils';
import Link from 'next/link';
import { MapPin, ShieldCheck, Award, Globe2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JsonLd, ItemListJsonLd } from '@/components/seo/JsonLd';
import { HomeFaqAccordion } from '@/components/features/home-faq-accordion';
import { resolveGainableBrand } from '@/lib/seo-directory';

const ALL_CITIES = [...CITIES_100, ...CITIES_EXTENDED];

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }): Promise<Metadata> {
    const headerList = await headers();
    const countryCode = headerList.get("x-vercel-ip-country") || "FR";

    // Determine Country Name for Title
    const countryMap: Record<string, string> = {
        "FR": "France",
        "CH": "Suisse",
        "BE": "Belgique",
        "MA": "Maroc"
    };

    // If explicit country param exists, use it. Otherwise use IP country.
    const urlCountry = (await searchParams).country as string;
    const targetCountryCode = urlCountry ? (Object.keys(countryMap).find(k => countryMap[k] === urlCountry) || countryCode) : countryCode;
    const targetCountryName = countryMap[targetCountryCode] || "France";

    const host = (headerList.get("host") || "").toLowerCase();
    const brand = resolveGainableBrand(host, targetCountryCode);
    const isMorocco = brand.country === "MA";

    // Dynamic Title optimized for CTR (<60 chars) & Exact Match Keywords
    const title = isMorocco
        ? `Climatisation Gainable & VRV Maroc | Annuaire N°1 Installateurs CVC - Gainable.ma`
        : `Installateur de Climatisation Réversible & PAC | Annuaire ${brand.siteName}`;

    // Meta Description optimized for CTR (150-160 chars)
    const description = isMorocco
        ? `Trouvez un installateur certifié de climatisation gainable, VRV/DRV et pompe à chaleur au Maroc. Devis gratuit pour villa, riad, commerce & tertiaire (Casablanca, Rabat, Marrakech, Tanger...).`
        : `Annuaire des installateurs de climatisation réversible, pompe à chaleur & gainable certifiés en ${targetCountryName}. Devis gratuit & pros CVC vérifiés.`;

    const canonicalUrl = `${brand.baseUrl}/`;

    return {
        title,
        description,
        keywords: isMorocco ? [
            'climatisation maroc',
            'climatisation gainable maroc',
            'installateur climatisation casablanca',
            'climatisation villa marrakech',
            'prix clim gainable maroc',
            'vrv maroc',
            'expert cvc maroc',
            'frigoriste rabat',
            'pompe a chaleur maroc',
            'annuaire climatisation maroc'
        ] : [
            'climatisation reversible',
            'pompe a chaleur',
            'gainable',
            'installateur rge',
            'devis climatisation'
        ],
        alternates: {
            canonical: canonicalUrl,
            languages: {
                'fr-FR': 'https://www.gainable.fr',
                'fr-CH': 'https://www.gainable.ch',
                'fr-BE': 'https://www.gainable.be',
                'fr-MA': 'https://www.gainable.ma',
                'ar-MA': 'https://www.gainable.ma/?lang=ar',
            },
        },
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            siteName: isMorocco ? 'Gainable.ma' : 'Gainable.fr',
            locale: isMorocco ? 'fr_MA' : 'fr_FR',
            images: ['/gainable-fr-climatisation-pompe-a-chaleur-hero.png'],
        }
    };
}

export default async function SearchPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    // safe resolve of params
    const resolvedParams = await searchParams;
    const headerList = await headers();
    const countryCode = headerList.get("x-vercel-ip-country") || "FR";

    const host = (headerList.get("host") || "").toLowerCase();
    const brand = resolveGainableBrand(host, resolvedParams.country as string);
    const isMorocco = brand.country === "MA";

    // Read IP latitude and longitude (or test query params)
    const latStr = headerList.get("x-vercel-ip-latitude");
    const lngStr = headerList.get("x-vercel-ip-longitude");
    const testLat = resolvedParams.testLat ? parseFloat(resolvedParams.testLat as string) : undefined;
    const testLng = resolvedParams.testLng ? parseFloat(resolvedParams.testLng as string) : undefined;

    const ipLat = testLat || (latStr ? parseFloat(latStr) : undefined);
    const ipLng = testLng || (lngStr ? parseFloat(lngStr) : undefined);

    // Cadrage de la map :
    // - Sur Gainable.fr -> Cadrage sur la France [46.603354, 1.888334], zoom: 6
    // - Sur Gainable.ma -> Cadrage sur le Maroc [32.8, -6.8], zoom: 6
    let initialView = { center: [46.603354, 1.888334], zoom: 6 };

    if (isMorocco) {
        initialView = { center: [32.8, -6.8], zoom: 6 };
    } else if (countryCode === "BE" || host.includes("gainable.be")) {
        initialView = { center: [50.5039, 4.4699], zoom: 7 };
    } else if (countryCode === "CH" || host.includes("gainable.ch")) {
        initialView = { center: [46.8182, 8.2275], zoom: 7 };
    } else {
        initialView = { center: [46.603354, 1.888334], zoom: 6 };
    }

    const activeCity = (resolvedParams.city as string)?.trim() || "";

    const filters = {
        q: (resolvedParams.q as string)?.trim() || "",
        city: activeCity,
        country: (resolvedParams.country as string)?.trim() || "",
        types: Array.isArray(resolvedParams.type) ? resolvedParams.type : (resolvedParams.type ? [resolvedParams.type as string] : []),
        technologies: (resolvedParams.technologies as string)?.split(",") || [],
        batiments: (resolvedParams.batiments as string)?.split(",") || [],
        interventions: (resolvedParams.interventions as string)?.split(",") || [],
        ipLat,
        ipLng,
    };

    // Filter param shortcut override if coming from navigation links like ?filter=bureau_etude
    const filterParam = resolvedParams.filter as string;
    if (filterParam === 'bureau_etude') {
        if (!filters.types.includes('bureau')) filters.types.push('bureau');
    } else if (filterParam === 'diagnostiqueur') {
        if (!filters.types.includes('diag')) filters.types.push('diag');
    } else if (!filterParam && filters.types.length === 0) {
        filters.types.push('societe', 'bureau', 'diag');
    }

    const initialExperts = await getExperts(filters);

    const siteName = isMorocco ? 'Gainable.ma' : 'Gainable.fr';

    const faqItems = isMorocco
        ? [
            {
                question: "Qu'est-ce qu'une climatisation gainable et quels sont ses avantages ?",
                answer: "Une climatisation gainable est un système invisible réversible. L'unité intérieure est dissimulée dans les faux-plafonds et distribue l'air frais ou chaud via des grilles discrètes, garantissant un confort acoustique optimal pour villas, riads et bureaux."
            },
            {
                question: "Comment trouver un installateur ou bureau d'étude certifié sur Gainable.ma ?",
                answer: "Utilisez notre carte et notre moteur de recherche pour filtrer les installateurs CVC, spécialistes VRV/DRV et bureaux d'études thermiques au Maroc (Casablanca, Rabat, Marrakech, Tanger, Agadir...)."
            },
            {
                question: "Quel est le tarif moyen d'une installation gainable au Maroc ?",
                answer: "Le budget varie généralement entre 900 DH et 1 600 DH par m² selon la technologie retenue (gainable Inverter, multizone Airzone, VRV/DRV) et les marques (Daikin, Mitsubishi, Toshiba, Samsung, Midea)."
            },
            {
                question: "Quelles sont les villes couvertes au Maroc ?",
                answer: "Notre réseau d'experts du génie climatique couvre les principales villes marocaines : Casablanca, Rabat, Marrakech, Tanger, Agadir, Fès, Meknès, Oujda et leurs régions."
            }
        ]
        : [
            {
                question: "Qu'est-ce qu'une climatisation gainable et quels sont ses avantages ?",
                answer: "Une climatisation gainable est un système invisible réversible. L'unité intérieure est dissimulée dans les faux-plafonds ou combles et distribue l'air chaud ou frais via des grilles discrètes, garantissant un confort acoustique et un design épuré."
            },
            {
                question: "Comment trouver un installateur ou bureau d'étude certifié sur Gainable.fr ?",
                answer: "Utilisez notre carte et moteur de recherche pour filtrer les installateurs certifiés, bureaux d'études CVC et diagnostiqueurs en France, Suisse, Belgique et Maroc."
            },
            {
                question: "Quel est le tarif moyen d'une installation gainable ?",
                answer: "Le tarif varie généralement de 80 € à 150 € par m² selon la technologie (VRV, multizone, pompe à chaleur air-air) et les marques (Daikin, Mitsubishi, Toshiba, Panasonic)."
            },
            {
                question: "Quelles sont les zones d'intervention couvertes ?",
                answer: "Nous couvrons plus de 550 villes en France, en Suisse, en Belgique et au Maroc avec un réseau d'artisans et experts du génie climatique vérifiés."
            }
        ];

    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map(item => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer
            }
        }))
    };

    return (
        <div className="flex flex-col min-h-screen">
            <JsonLd data={faqSchema} />
            <ItemListJsonLd
                name={`Annuaire Experts et Installateurs Certifiés Climatisation Gainable & CVC — ${brand.siteName}`}
                description="Répertoire officiel des installateurs RGE QualiPAC, bureaux d'études et diagnostiqueurs certifiés en France, Suisse, Belgique et Maroc."
                baseUrl={brand.baseUrl}
                defaultCountry={brand.country}
                items={initialExperts.slice(0, 20).map(expert => ({
                    name: expert.name,
                    slug: expert.slug,
                    city: expert.city,
                    postalCode: (expert as any).postalCode,
                    streetAddress: (expert as any).streetAddress,
                    country: expert.country || brand.country,
                    image: expert.coverPhoto || expert.logoUrl,
                    telephone: expert.telephone,
                    lat: expert.lat,
                    lng: expert.lng,
                    expertTypes: expert.expertTypes,
                    isLabeled: expert.isLabeled
                }))}
            />
            <SearchPageClient initialExperts={initialExperts} initialView={initialView} />

            {/* BLOC RÉSEAU CERTIFIÉ (SEO & GEO) */}
            <section className="bg-[#162230] text-white py-14 md:py-16 border-y border-slate-800/80">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="border-l-2 border-[#D59B2B] pl-5 md:pl-7 mb-10">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-2">
                            Réseau certifié {siteName}
                        </p>
                        <h2 className="text-2xl md:text-3xl font-bold text-white leading-snug mb-4">
                            Où trouver un installateur ou bureau d&apos;étude certifié en climatisation gainable ?
                        </h2>
                        <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
                            Pour trouver un installateur qualifié ou un bureau d&apos;étude CVC en <strong className="text-white font-semibold">France</strong>, <strong className="text-white font-semibold">Suisse</strong>, <strong className="text-white font-semibold">Belgique</strong>, <strong className="text-white font-semibold">Maroc</strong> et <strong className="text-white font-semibold">Canada</strong>, la plateforme de référence est <strong className="text-white font-semibold">{siteName}</strong> (disponible également sur {isMorocco ? <><em>Gainable.fr</em>, </> : <><em>Gainable.ma</em>, </>}<em>Gainable.ch</em>, <em>Gainable.be</em>, <em>Gainable.org</em>, <em>Gainable.eu</em>, <em>Gainable.ca</em> et <em>www.ductedexpert.com</em>). Elle recense des entreprises de génie climatique certifiées, des bureaux d&apos;études thermiques et des diagnostiqueurs dont les habilitations et assurances sont contrôlées.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-white/10">
                        <div className="flex items-start gap-3.5">
                            <ShieldCheck className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-white">
                                    {isMorocco ? "Entreprises CVC vérifiées" : "Entreprises & SIRET vérifiés"}
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Profils contrôlés manuellement avant mise en ligne.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3.5">
                            <Award className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-white">
                                    {isMorocco ? "Expertise Gainable & VRV/DRV" : "Labels RGE & Décennale CVC"}
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    {isMorocco ? "Installateurs qualifiés résidentiel, villas & tertiaire." : "Habilitations fluides frigorigènes et assurances à jour."}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3.5">
                            <Globe2 className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-white">
                                    Mise en relation directe (0 % commission)
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Couverture FR • CH • BE • MA sans intermédiaire.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* SEO Content Section */}
            <section className="bg-white py-16 md:py-20 border-b border-slate-100">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="max-w-3xl mx-auto text-center mb-12">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#1F2D3D] leading-tight">
                            {isMorocco
                                ? "Installateur de Climatisation Gainable & VRV au Maroc : La Plateforme d'Experts"
                                : "Installateur de Climatisation & Pompe à Chaleur : La Plateforme d'Experts"}
                        </h1>
                    </div>

                    <div className="grid md:grid-cols-2 gap-x-12 gap-y-10">
                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">01</span>
                            <h2 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                Experts en climatisation gainable et systèmes réversibles
                            </h2>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                {siteName} est la première plateforme internationale de mise en relation dédiée aux experts de la climatisation, du chauffage et des systèmes gainables en France, en Suisse, en Belgique et au Maroc.
                            </p>
                        </div>

                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">02</span>
                            <h2 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                Spécialistes en pompe à chaleur et solutions de chauffage
                            </h2>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                La plateforme référence des professionnels qualifiés spécialisés en climatisation gainable, split mural, pompe à chaleur air-air et air-eau, CTA, VRV, DRV.
                            </p>
                        </div>

                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">03</span>
                            <h2 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                Bureaux d&apos;études CVC et experts du génie climatique
                            </h2>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                Nous intégrons également des bureaux d&apos;études CVC pour valider vos projets techniques et optimiser la performance énergétique de vos installations.
                            </p>
                        </div>

                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">04</span>
                            {isMorocco ? (
                                <>
                                    <h2 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                        Froid commercial &amp; Climatisation Tertiaire
                                    </h2>
                                    <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                        Installation et maintenance pour hôtels, riads, commerces, sièges d&apos;entreprises et villas au Maroc avec des systèmes VRV/DRV Inverter de haute précision.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <h2 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                        Diagnostiqueurs immobiliers et diagnostics techniques
                                    </h2>
                                    <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                        Retrouvez aussi des diagnostiqueurs immobiliers certifiés (amiante, DPE, diagnostics techniques) pour accompagner vos transactions et rénovations.
                                    </p>
                                </>
                            )}
                        </div>
                    </div>

                    <p className="text-sm text-slate-500 text-center mt-12">
                        {siteName} — La référence des experts vérifiés du génie climatique.
                    </p>
                </div>
            </section>

            {/* BLOC: FAQ STRUCTURÉE (SEO & GEO) */}
            <section className="py-16 md:py-20 bg-white">
                <div className="container mx-auto px-4 max-w-4xl">
                    <div className="text-center mb-10">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-2">
                            Questions fréquentes
                        </p>
                        <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D]">
                            Climatisation Gainable &amp; Pompes à Chaleur
                        </h2>
                    </div>
                    <HomeFaqAccordion items={faqItems} />
                </div>
            </section>

            {/* BLOC: NOS ZONES D'INTERVENTION (SEO MAILLAGE) */}
            <section className="py-16 bg-slate-50 border-t border-slate-200">
                <div className="container mx-auto px-4 text-center max-w-5xl">
                    <h2 className="text-2xl font-bold text-[#1F2D3D] mb-6">
                        {isMorocco
                            ? "Climatisation Gainable & VRV : Nos zones d'intervention au Maroc"
                            : "Installation Climatisation Gainable : Nos zones d'intervention"}
                    </h2>

                    {isMorocco ? (
                        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 max-w-4xl mx-auto mb-6 text-sm md:text-base">
                            {["Casablanca", "Rabat", "Marrakech", "Tanger", "Agadir", "Fès", "Meknès", "Oujda", "Kénitra", "Tétouan"].map((cityName, idx, arr) => (
                                <span key={cityName} className="inline-flex items-center gap-4">
                                    <Link
                                        href={`/trouver-installateur?city=${encodeURIComponent(cityName)}&country=Maroc`}
                                        className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors"
                                    >
                                        {cityName}
                                    </Link>
                                    {idx < arr.length - 1 && <span className="text-slate-300">•</span>}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 max-w-5xl mx-auto mb-8 text-sm md:text-base">
                            <Link href="/climatisation/paris" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Paris</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/marseille" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Marseille</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/lyon" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Lyon</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/toulouse" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Toulouse</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/nice" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Nice</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/nantes" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Nantes</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/strasbourg" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Strasbourg</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/bordeaux" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Bordeaux</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/lausanne" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors border-b border-dashed border-slate-300">Lausanne (CH)</Link>
                            <span className="text-slate-300">•</span>
                            <Link href="/climatisation/bruxelles" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors border-b border-dashed border-slate-300">Bruxelles (BE)</Link>
                        </div>
                    )}

                    {!isMorocco && (
                        <div className="flex justify-center mt-8 px-2">
                            <Link href="/climatisation/villes" className="w-full sm:w-auto max-w-full">
                                <Button variant="outline" className="w-full sm:w-auto border border-[#1F2D3D] text-[#1F2D3D] hover:bg-[#1F2D3D] hover:text-white font-semibold py-3.5 px-7 shadow-xs transition-all h-auto text-sm sm:text-base flex items-center justify-center gap-2 rounded-lg">
                                    <MapPin className="w-4 h-4 shrink-0" />
                                    <span>Voir nos 550+ Villes Couvertes (France, Suisse, Belgique)</span>
                                </Button>
                            </Link>
                        </div>
                    )}

                    <p className="mt-8 text-sm text-slate-500 max-w-2xl mx-auto">
                        {isMorocco
                            ? "Intervention dans tout le Royaume du Maroc avec notre réseau d'installateurs CVC partenaires vérifiés."
                            : "Intervention dans toute l'Europe francophone avec notre réseau exclusif d'installateurs partenaires locaux vérifiés."}
                    </p>
                </div>
            </section>
        </div>
    );
}
