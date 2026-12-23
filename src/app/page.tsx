import { Metadata } from 'next';
import { headers } from 'next/headers';
import SearchPageClient from '@/app/trouver-installateur/search-client';
import { getExperts } from '@/lib/experts';
import Link from 'next/link';
import { MapPin, ShieldCheck, Award, Globe2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ItemListJsonLd } from '@/components/seo/JsonLd';
import { HomeFaqAccordion } from '@/components/features/home-faq-accordion';
import { isSearchOrAiCrawler, resolveGainableBrand } from '@/lib/seo-directory';
import { getCountryMapView, normalizeExpertCountryIso } from '@/lib/geo-sort';
import { AEO_GUIDES } from '@/data/aeo-guides';

async function getRequestBrand() {
    try {
        const h = await headers();
        const host = h.get('x-forwarded-host') || h.get('host') || '';
        return resolveGainableBrand(host);
    } catch {
        return resolveGainableBrand('www.gainable.fr');
    }
}

export async function generateMetadata(): Promise<Metadata> {
    const brand = await getRequestBrand();
    const isMaroc = brand.country === 'MA';

    if (isMaroc) {
        return {
            title: {
                absolute:
                    "Climatisation Gainable & VRV au Maroc | Installateurs & Bureaux d'Études — Gainable.ma",
            },
            description:
                "Trouvez un installateur de climatisation gainable, VRV/DRV ou un bureau d'études CVC vérifié au Maroc (Casablanca, Rabat, Marrakech, Tanger, Agadir, Fès). Devis gratuit en Dirhams & 0 % commission.",
            keywords: [
                'climatisation gainable maroc',
                'installateur climatisation casablanca',
                'vrv drv maroc',
                'climatisation centrale rabat marrakech tanger',
                'bureau etude cvc maroc',
                'devis climatisation dirhams',
            ],
            alternates: {
                canonical: 'https://www.gainable.ma',
                languages: {
                    'fr-FR': 'https://www.gainable.fr/',
                    'fr-MA': 'https://www.gainable.ma/',
                    'x-default': 'https://www.gainable.fr/',
                },
            },
            openGraph: {
                title: "Climatisation Gainable & VRV au Maroc | Annuaire Gainable.ma",
                description:
                    "Annuaire des installateurs de climatisation gainable, VRV/DRV et bureaux d'études CVC vérifiés au Maroc. Devis direct sans commission.",
                url: 'https://www.gainable.ma',
                siteName: 'Gainable.ma',
                locale: 'fr_MA',
                images: ['/gainable-fr-climatisation-pompe-a-chaleur-hero.png'],
            },
        };
    }

    return {
        title: {
            absolute: 'Installateur de Climatisation Réversible & PAC | Annuaire Gainable.fr',
        },
        description:
            "Annuaire des installateurs de climatisation réversible, pompe à chaleur & gainable certifiés en France, Suisse et Belgique. Devis gratuit & pros CVC vérifiés.",
        keywords: [
            'climatisation reversible',
            'pompe a chaleur',
            'climatisation gainable',
            'installateur rge',
            'bureau etude thermique',
            'devis climatisation',
        ],
        alternates: {
            canonical: 'https://www.gainable.fr',
            languages: {
                'fr-FR': 'https://www.gainable.fr/',
                'fr-MA': 'https://www.gainable.ma/',
                'x-default': 'https://www.gainable.fr/',
            },
        },
        openGraph: {
            title: 'Installateur de Climatisation Réversible & PAC | Annuaire Gainable.fr',
            description:
                "Annuaire des installateurs de climatisation réversible, pompe à chaleur & gainable certifiés. Devis gratuit & pros CVC vérifiés.",
            url: 'https://www.gainable.fr',
            siteName: 'Gainable.fr',
            locale: 'fr_FR',
            images: ['/gainable-fr-climatisation-pompe-a-chaleur-hero.png'],
        },
    };
}

const MOROCCO_FEATURED_CITIES = [
    { slug: 'casablanca', label: 'Casablanca' },
    { slug: 'rabat', label: 'Rabat' },
    { slug: 'marrakech', label: 'Marrakech' },
    { slug: 'tanger', label: 'Tanger' },
    { slug: 'agadir', label: 'Agadir' },
    { slug: 'fes', label: 'Fès' },
    { slug: 'kenitra', label: 'Kénitra' },
    { slug: 'tetouan', label: 'Tétouan' },
    { slug: 'mohammedia', label: 'Mohammedia' },
    { slug: 'oujda', label: 'Oujda' },
    { slug: 'sale', label: 'Salé' },
    { slug: 'bouskoura', label: 'Bouskoura' },
];

const FRANCE_FEATURED_CITIES = [
    { slug: 'paris', label: 'Paris' },
    { slug: 'marseille', label: 'Marseille' },
    { slug: 'lyon', label: 'Lyon' },
    { slug: 'toulouse', label: 'Toulouse' },
    { slug: 'nice', label: 'Nice' },
    { slug: 'nantes', label: 'Nantes' },
    { slug: 'strasbourg', label: 'Strasbourg' },
    { slug: 'bordeaux', label: 'Bordeaux' },
    { slug: 'reims', label: 'Reims' },
    { slug: 'montpellier', label: 'Montpellier' },
];

export default async function SearchPage({
    searchParams,
}: {
    searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const resolvedParams = searchParams ? await searchParams : {};
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host') || '';
    const userAgent = h.get('user-agent') || '';
    const isCrawler = isSearchOrAiCrawler(userAgent);
    const brand = resolveGainableBrand(host);
    const isMaroc = brand.country === 'MA';

    const testCountryParam = typeof resolvedParams.testCountry === 'string' ? resolvedParams.testCountry : '';
    const rawIpCountry = h.get('x-vercel-ip-country') || h.get('cf-ipcountry') || '';
    const defaultDomainCountry = isMaroc ? 'MA' : brand.country || 'FR';

    // Search & AI crawlers (Googlebot, OAI-SearchBot, PerplexityBot, Claude-SearchBot, Bingbot)
    // crawl from US datacenters: never treat their US IP as an American visitor on gainable.fr/gainable.ma
    const detectedCountry = testCountryParam
        ? normalizeExpertCountryIso(testCountryParam)
        : isCrawler
          ? defaultDomainCountry
          : rawIpCountry
            ? normalizeExpertCountryIso(rawIpCountry)
            : defaultDomainCountry;

    // gainable.ma stays dedicated to Morocco unless explicit testCountry is passed; gainable.fr follows human visitor IP country
    const effectiveIpCountry = isMaroc && !testCountryParam ? 'MA' : detectedCountry;

    const testLat = typeof resolvedParams.testLat === 'string' ? parseFloat(resolvedParams.testLat) : undefined;
    const testLng = typeof resolvedParams.testLng === 'string' ? parseFloat(resolvedParams.testLng) : undefined;
    const hdrLat = !isCrawler && h.get('x-vercel-ip-latitude') ? parseFloat(h.get('x-vercel-ip-latitude')!) : undefined;
    const hdrLng = !isCrawler && h.get('x-vercel-ip-longitude') ? parseFloat(h.get('x-vercel-ip-longitude')!) : undefined;
    const useIpCoords = Boolean(testLat && testLng) || (!isCrawler && (!isMaroc || detectedCountry === 'MA'));
    const ipLat = useIpCoords ? (Number.isFinite(testLat) ? testLat : hdrLat) : undefined;
    const ipLng = useIpCoords ? (Number.isFinite(testLng) ? testLng : hdrLng) : undefined;

    const initialView = getCountryMapView(effectiveIpCountry);

    const allExperts = await getExperts({
        types: isMaroc ? ['societe', 'bureau'] : ['societe', 'bureau', 'diag'],
        ipCountry: effectiveIpCountry,
        ipLat: Number.isFinite(ipLat) ? ipLat : undefined,
        ipLng: Number.isFinite(ipLng) ? ipLng : undefined,
    });

    const coreGainableFrIsos = new Set(['FR', 'BE', 'CH', 'LU']);

    // Schema.org ItemList on gainable.fr must strictly feature francophone FR/BE/CH/LU experts
    // (never DuctedExpert-canonical US/AE/SA/QA/DE/ES/IT/FI profiles)
    const schemaExperts = isMaroc
        ? allExperts.filter((e) => normalizeExpertCountryIso(e.country) === 'MA')
        : [
              ...allExperts.filter((e) => normalizeExpertCountryIso(e.country) === 'FR'),
              ...allExperts.filter((e) => {
                  const iso = normalizeExpertCountryIso(e.country);
                  return iso !== 'FR' && coreGainableFrIsos.has(iso);
              }),
          ];

    // Keep initial SSR HTML ~75% lighter (~190 KB instead of 765 KB) and 100% semantically French/Francophone
    // for crawlers and FR/BE/CH visitors, while preserving instant local country cards when a human visits from abroad
    const domainFilteredExperts = isMaroc
        ? allExperts.filter((e) => {
              const iso = normalizeExpertCountryIso(e.country);
              return iso === 'MA' || (Boolean(testCountryParam) && iso === effectiveIpCountry);
          })
        : allExperts.filter((e) => {
              const iso = normalizeExpertCountryIso(e.country);
              if (iso === 'MA') return false;
              if (coreGainableFrIsos.has(iso)) return true;
              return !coreGainableFrIsos.has(effectiveIpCountry) && iso === effectiveIpCountry;
          });

    const expertsForDomain = domainFilteredExperts.length > 0 ? domainFilteredExperts : schemaExperts;

    // Lean client payload: strip unused long-form descriptions & street addresses so initial HTML stays < 150 KB
    const clientExperts = expertsForDomain.map((exp) => ({
        id: exp.id,
        slug: exp.slug,
        name: exp.name,
        city: exp.city,
        country: exp.country,
        expertTypes: exp.expertTypes,
        interventions: exp.interventions,
        technologies: exp.technologies,
        marques: exp.marques,
        logoUrl: exp.logoUrl,
        telephone: exp.telephone,
        lat: exp.lat,
        lng: exp.lng,
        isLabeled: exp.isLabeled,
    }));

    const siteName = brand.siteName;
    const featuredCities = isMaroc ? MOROCCO_FEATURED_CITIES : FRANCE_FEATURED_CITIES;

    const faqItems = isMaroc
        ? [
              {
                  question: "Qu'est-ce qu'une climatisation gainable et pourquoi est-elle idéale au Maroc ?",
                  answer:
                      "Une climatisation gainable (ou centralisée sur faux-plafond) dissimule l'unité intérieure et distribue l'air frais ou chaud via des grilles linéaires discrètes. Elle offre un confort acoustique supérieur et une efficacité Inverter idéale pour les villas, riads, appartements et plateaux de bureaux au Maroc.",
              },
              {
                  question: "Comment trouver un installateur ou bureau d'étude CVC vérifié sur Gainable.ma ?",
                  answer:
                      "Utilisez notre carte interactive et notre moteur de recherche pour contacter directement les entreprises de climatisation, frigoristes et bureaux d'études CVC vérifiés à Casablanca, Rabat, Marrakech, Tanger, Agadir, Fès et dans tout le Royaume — sans aucun intermédiaire ni commission.",
              },
              {
                  question: "Quel est le budget moyen d'une installation gainable au Maroc ?",
                  answer:
                      "Le tarif varie généralement entre 800 MAD et 1 500 MAD par m² selon la puissance frigorifique, la régulation multizone (Airzone), la technologie (Inverter T1/T3, VRV/DRV) et la marque retenue (Daikin, Mitsubishi Electric, Carrier, LG, Gree).",
              },
              {
                  question: "Quelles sont les régions du Maroc couvertes par Gainable.ma ?",
                  answer:
                      "Notre réseau d'entreprises CVC et bureaux d'études partenaires couvre Casablanca-Settat, Rabat-Salé-Kénitra, Marrakech-Safi, Tanger-Tétouan-Al Hoceïma, Souss-Massa, Fès-Meknès et l'Oriental.",
              },
          ]
        : [
              {
                  question: "Qu'est-ce qu'une climatisation gainable et quels sont ses avantages ?",
                  answer:
                      "Une climatisation gainable est un système invisible réversible. L'unité intérieure est dissimulée dans les faux-plafonds ou combles et distribue l'air chaud ou frais via des grilles discrètes, garantissant un confort acoustique et un design épuré.",
              },
              {
                  question: "Comment trouver un installateur ou bureau d'étude certifié sur Gainable.fr ?",
                  answer:
                      "Utilisez notre carte et moteur de recherche pour filtrer les installateurs certifiés, bureaux d'études CVC et diagnostiqueurs en France, Suisse et Belgique.",
              },
              {
                  question: "Quel est le tarif moyen d'une installation gainable ?",
                  answer:
                      "Le tarif varie généralement de 80 € à 150 € par m² en France selon la technologie (VRV, multizone, pompe à chaleur air-air) et les marques (Daikin, Mitsubishi, Toshiba, Panasonic).",
              },
              {
                  question: "Quelles sont les zones d'intervention couvertes ?",
                  answer:
                      "Notre réseau d'artisans, bureaux d'études thermiques et diagnostiqueurs vérifiés couvre la France, la Suisse et la Belgique (et le Maroc via notre plateforme dédiée Gainable.ma).",
              },
          ];

    return (
        <div className="flex flex-col min-h-screen">
            <ItemListJsonLd
                name={
                    isMaroc
                        ? 'Annuaire Experts et Installateurs Climatisation Gainable & VRV au Maroc — Gainable.ma'
                        : 'Annuaire Experts et Installateurs Vérifiés Climatisation Gainable & CVC — Gainable.fr'
                }
                description={
                    isMaroc
                        ? "Répertoire officiel des entreprises de climatisation gainable, VRV/DRV et bureaux d'études CVC vérifiés au Maroc."
                        : "Répertoire officiel des installateurs de climatisation gainable, pompes à chaleur, bureaux d'études thermiques et diagnostiqueurs certifiés."
                }
                baseUrl={brand.baseUrl}
                defaultCountry={isMaroc ? 'MA' : 'FR'}
                items={(schemaExperts.length > 0 ? schemaExperts : expertsForDomain).slice(0, 12).map((expert) => ({
                    name: expert.name,
                    slug: expert.slug,
                    city: expert.city,
                    postalCode: (expert as any).postalCode,
                    streetAddress: (expert as any).streetAddress,
                    country: expert.country || (isMaroc ? 'MA' : 'FR'),
                    image: expert.coverPhoto || expert.logoUrl,
                    telephone: expert.telephone,
                    lat: expert.lat,
                    lng: expert.lng,
                    expertTypes: expert.expertTypes,
                    isLabeled: expert.isLabeled,
                    certifications: (expert as any).certifications || [],
                }))}
            />

            {/* VISIBLE ABOVE-THE-FOLD H1 BANNER — LIGHT BRAND PALETTE */}
            <section className="bg-gradient-to-r from-slate-50/90 via-white to-[#FFFDF7] border-b border-slate-200/80 py-3.5 md:py-4">
                <div className="container mx-auto px-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
                    <div className="border-l-[3px] border-[#D59B2B] pl-3.5">
                        <h1 className="text-base sm:text-lg md:text-xl font-bold text-[#1F2D3D] leading-snug tracking-tight">
                            {isMaroc
                                ? "Installateur Climatisation Gainable & VRV au Maroc : Annuaire d'Experts CVC Vérifiés"
                                : "Installateur de Climatisation Gainable & Pompe à Chaleur : Annuaire d'Experts Vérifiés"}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            {isMaroc
                                ? "Contactez en direct des entreprises de climatisation et bureaux d'études CVC au Maroc — 0 % de commission."
                                : "Contactez en direct des installateurs CVC, bureaux d'études thermiques et diagnostiqueurs certifiés — 0 % de commission."}
                        </p>
                    </div>
                    <div className="hidden lg:flex items-center gap-2 shrink-0 text-xs font-semibold text-[#B88622] bg-[#FFF8ED] border border-[#D59B2B]/35 px-3.5 py-1.5 rounded-full shadow-2xs">
                        <ShieldCheck className="w-4 h-4 text-[#D59B2B]" />
                        <span>{isMaroc ? 'Entreprises CVC vérifiées au Maroc' : 'Entreprises & assurances vérifiées'}</span>
                    </div>
                </div>
            </section>

            <SearchPageClient initialExperts={clientExperts} initialView={initialView} />

            {/* BLOC RÉSEAU CERTIFIÉ (SEO & GEO) */}
            <section className="bg-[#162230] text-white py-14 md:py-16 border-y border-slate-800/80">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="border-l-2 border-[#D59B2B] pl-5 md:pl-7 mb-10">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-2">
                            Réseau certifié {siteName}
                        </p>
                        <h2 className="text-2xl md:text-3xl font-bold text-white leading-snug mb-4">
                            {isMaroc
                                ? "Où trouver une société de climatisation gainable ou un bureau d'étude CVC au Maroc ?"
                                : "Où trouver un installateur ou bureau d'étude certifié en climatisation gainable ?"}
                        </h2>
                        <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
                            {isMaroc ? (
                                <>
                                    Pour trouver une société spécialisée en climatisation centralisée gainable, VRV/DRV ou un bureau d&apos;étude fluide au <strong className="text-white font-semibold">Maroc</strong> (<strong className="text-white font-semibold">Casablanca</strong>, <strong className="text-white font-semibold">Rabat</strong>, <strong className="text-white font-semibold">Marrakech</strong>, <strong className="text-white font-semibold">Tanger</strong>, <strong className="text-white font-semibold">Agadir</strong>, <strong className="text-white font-semibold">Fès</strong>), la plateforme dédiée est <strong className="text-white font-semibold">Gainable.ma</strong>. Vous contactez directement les professionnels vérifiés en Dirhams (MAD), sans intermédiaire ni commission sur vos travaux.
                                </>
                            ) : (
                                <>
                                    Pour trouver un installateur qualifié ou un bureau d&apos;étude CVC en <strong className="text-white font-semibold">France</strong>, <strong className="text-white font-semibold">Suisse</strong> et <strong className="text-white font-semibold">Belgique</strong>, la plateforme de référence est <strong className="text-white font-semibold">{siteName}</strong> (disponible également au Maroc sur <em>Gainable.ma</em> et à l&apos;international sur <em>www.ductedexpert.com</em>). Elle recense des entreprises de génie climatique certifiées, des bureaux d&apos;études thermiques et des diagnostiqueurs dont les habilitations et assurances sont contrôlées.
                                </>
                            )}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-white/10">
                        <div className="flex items-start gap-3.5">
                            <ShieldCheck className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-white">
                                    {isMaroc ? 'Entreprises & ICE vérifiés' : 'Entreprises & SIRET vérifiés'}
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
                                    {isMaroc ? 'Spécialistes Gainable, VRV & Froid' : 'Qualifications & Décennale CVC'}
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    {isMaroc
                                        ? 'Expertise résidentielle (villas, riads) et tertiaire.'
                                        : 'Habilitations fluides frigorigènes et assurances à jour.'}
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
                                    {isMaroc
                                        ? 'Devis direct en Dirhams (MAD) partout au Maroc.'
                                        : 'Couverture FR • CH • BE sans intermédiaire.'}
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
                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#1F2D3D] leading-tight">
                            {isMaroc
                                ? 'La Plateforme Marocaine des Spécialistes en Génie Climatique & Études CVC'
                                : 'La Plateforme des Spécialistes en Génie Climatique, Études Thermiques & Diagnostics'}
                        </h2>
                    </div>

                    <div className="grid md:grid-cols-2 gap-x-12 gap-y-10">
                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">01</span>
                            <h3 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                Experts en climatisation gainable et systèmes réversibles
                            </h3>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                {isMaroc
                                    ? 'Gainable.ma met en relation directe les particuliers, architectes et entreprises avec les spécialistes de la climatisation gainable invisible et centralisée sur tout le territoire marocain.'
                                    : `${siteName} est la plateforme de mise en relation dédiée aux experts de la climatisation, du chauffage et des systèmes gainables en France, en Suisse et en Belgique.`}
                            </p>
                        </div>

                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">02</span>
                            <h3 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                {isMaroc
                                    ? 'Systèmes VRV / DRV, Inverter T3 et traitement d’air (CTA)'
                                    : 'Spécialistes en pompe à chaleur et solutions de chauffage'}
                            </h3>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                La plateforme référence des professionnels qualifiés spécialisés en climatisation gainable, split mural, pompe à chaleur air-air et air-eau, CTA, VRV, DRV.
                            </p>
                        </div>

                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">03</span>
                            <h3 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                Bureaux d&apos;études CVC et experts du génie climatique
                            </h3>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                Nous intégrons également des bureaux d&apos;études CVC pour valider vos bilans thermiques, plans de gaines aérauliques et optimiser la performance énergétique de vos installations.
                            </p>
                        </div>

                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">04</span>
                            <h3 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                {isMaroc
                                    ? 'Efficacité énergétique RTCM & projets résidentiels ou tertiaires'
                                    : 'Diagnostiqueurs immobiliers et diagnostics techniques'}
                            </h3>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                {isMaroc
                                    ? 'Accompagnement complet pour villas, hôtels, commerces, cliniques et immeubles de bureaux conformément aux exigences thermiques marocaines (RTCM / AMEE).'
                                    : 'Retrouvez aussi des diagnostiqueurs immobiliers certifiés (amiante, DPE, diagnostics techniques) pour accompagner vos transactions et rénovations.'}
                            </p>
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
                            {isMaroc ? 'Climatisation Gainable & VRV au Maroc' : 'Climatisation Gainable & Pompes à Chaleur'}
                        </h2>
                    </div>
                    <HomeFaqAccordion items={faqItems} />
                </div>
            </section>

            {/* BLOC: GUIDES NATIONAUX CVC & AEO (FRANCE) */}
            {!isMaroc && (
                <section className="py-14 md:py-16 bg-slate-50/70 border-t border-slate-200/80">
                    <div className="container mx-auto px-4 max-w-5xl">
                        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-1.5">
                                    Dossiers Techniques Nationaux
                                </p>
                                <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D]">
                                    Comprendre, budgétiser et fiabiliser votre projet gainable
                                </h2>
                            </div>
                            <Link
                                href="/guides"
                                className="text-sm font-bold text-[#1F2D3D] hover:text-[#D59B2B] transition-colors shrink-0"
                            >
                                Voir tous nos guides CVC →
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {AEO_GUIDES.map((g) => (
                                <Link
                                    key={g.slug}
                                    href={`/guides/${g.slug}`}
                                    className="group bg-white rounded-xl border border-slate-200 p-5 hover:border-[#D59B2B] transition-all flex flex-col justify-between shadow-2xs"
                                >
                                    <div>
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B88622]">
                                            {g.category}
                                        </span>
                                        <h3 className="text-sm md:text-base font-bold text-[#1F2D3D] group-hover:text-[#D59B2B] transition-colors mt-1.5 leading-snug">
                                            {g.metaTitle}
                                        </h3>
                                    </div>
                                    <span className="text-xs font-semibold text-slate-500 group-hover:text-[#1F2D3D] mt-4">
                                        Lire le dossier ({g.readingTime}) →
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* BLOC: NOS ZONES D'INTERVENTION (SEO MAILLAGE) */}
            <section className="py-16 bg-slate-50 border-t border-slate-200">
                <div className="container mx-auto px-4 text-center max-w-5xl">
                    <h2 className="text-2xl font-bold text-[#1F2D3D] mb-6">
                        {isMaroc
                            ? 'Installation Climatisation Gainable au Maroc : Principales villes couvertes'
                            : "Installation Climatisation Gainable : Nos zones d'intervention"}
                    </h2>

                    <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 max-w-5xl mx-auto mb-8 text-sm md:text-base">
                        {featuredCities.map((city, idx) => (
                            <span key={city.slug} className="inline-flex items-center gap-4">
                                <Link
                                    href={`/climatisation/${city.slug}`}
                                    className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors"
                                >
                                    {city.label}
                                </Link>
                                {idx < featuredCities.length - 1 && <span className="text-slate-300">•</span>}
                            </span>
                        ))}
                    </div>

                    <div className="flex justify-center mt-8 px-2">
                        <Link href={isMaroc ? '/plan-du-site' : '/climatisation/villes'} className="w-full sm:w-auto max-w-full">
                            <Button variant="outline" className="w-full sm:w-auto border border-[#1F2D3D] text-[#1F2D3D] hover:bg-[#1F2D3D] hover:text-white font-semibold py-3.5 px-7 shadow-xs transition-all h-auto text-sm sm:text-base flex items-center justify-center gap-2 rounded-lg">
                                <MapPin className="w-4 h-4 shrink-0" />
                                <span>{isMaroc ? 'Voir toutes les villes et régions du Maroc' : 'Voir toutes nos villes et régions couvertes'}</span>
                            </Button>
                        </Link>
                    </div>

                    <p className="mt-8 text-sm text-slate-500 max-w-2xl mx-auto">
                        {isMaroc
                            ? "Intervention partout au Maroc avec notre réseau d'entreprises de climatisation et bureaux d'études CVC vérifiés."
                            : "Intervention avec notre réseau d'installateurs, bureaux d'études et diagnostiqueurs partenaires vérifiés."}
                    </p>
                </div>
            </section>
        </div>
    );
}
