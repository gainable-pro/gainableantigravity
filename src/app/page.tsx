import { Metadata } from 'next';
import SearchPageClient from '@/app/trouver-installateur/search-client';
import { getExperts } from '@/lib/experts';
import Link from 'next/link';
import { MapPin, ShieldCheck, Award, Globe2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ItemListJsonLd } from '@/components/seo/JsonLd';
import { HomeFaqAccordion } from '@/components/features/home-faq-accordion';

export const revalidate = 3600;

export const metadata: Metadata = {
    title: 'Installateur de Climatisation Réversible & PAC | Annuaire Gainable.fr',
    description:
        "Annuaire des installateurs de climatisation réversible, pompe à chaleur & gainable certifiés en France, Suisse, Belgique et Maroc. Devis gratuit & pros CVC vérifiés.",
    keywords: [
        'climatisation reversible',
        'pompe a chaleur',
        'climatisation gainable',
        'installateur rge',
        'bureau etude thermique',
        'devis climatisation',
    ],
    alternates: {
        canonical: 'https://www.gainable.fr/',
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
        url: 'https://www.gainable.fr/',
        siteName: 'Gainable.fr',
        locale: 'fr_FR',
        images: ['/gainable-fr-climatisation-pompe-a-chaleur-hero.png'],
    },
};

export default async function SearchPage() {
    const initialView = { center: [46.603354, 1.888334], zoom: 6 };

    const allExperts = await getExperts({
        types: ['societe', 'bureau', 'diag'],
        ipCountry: 'FR',
    });

    // Lean client payload: strip unused long-form descriptions & street addresses so initial HTML stays < 150 KB
    const clientExperts = allExperts.map((exp) => ({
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

    const siteName = 'Gainable.fr';

    const faqItems = [
        {
            question: "Qu'est-ce qu'une climatisation gainable et quels sont ses avantages ?",
            answer:
                "Une climatisation gainable est un système invisible réversible. L'unité intérieure est dissimulée dans les faux-plafonds ou combles et distribue l'air chaud ou frais via des grilles discrètes, garantissant un confort acoustique et un design épuré.",
        },
        {
            question: "Comment trouver un installateur ou bureau d'étude certifié sur Gainable.fr ?",
            answer:
                "Utilisez notre carte et moteur de recherche pour filtrer les installateurs certifiés, bureaux d'études CVC et diagnostiqueurs en France, Suisse, Belgique et Maroc.",
        },
        {
            question: "Quel est le tarif moyen d'une installation gainable ?",
            answer:
                "Le tarif varie généralement de 80 € à 150 € par m² en France selon la technologie (VRV, multizone, pompe à chaleur air-air) et les marques (Daikin, Mitsubishi, Toshiba, Panasonic).",
        },
        {
            question: "Quelles sont les zones d'intervention couvertes ?",
            answer:
                "Notre réseau d'artisans, bureaux d'études thermiques et diagnostiqueurs vérifiés couvre la France, la Suisse, la Belgique et le Maroc.",
        },
    ];

    return (
        <div className="flex flex-col min-h-screen">
            <ItemListJsonLd
                name="Annuaire Experts et Installateurs Vérifiés Climatisation Gainable & CVC — Gainable.fr"
                description="Répertoire officiel des installateurs de climatisation gainable, pompes à chaleur, bureaux d'études thermiques et diagnostiqueurs certifiés."
                baseUrl="https://www.gainable.fr"
                defaultCountry="FR"
                items={allExperts.slice(0, 12).map((expert) => ({
                    name: expert.name,
                    slug: expert.slug,
                    city: expert.city,
                    postalCode: (expert as any).postalCode,
                    streetAddress: (expert as any).streetAddress,
                    country: expert.country || 'FR',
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
                            Installateur de Climatisation Gainable &amp; Pompe à Chaleur : Annuaire d&apos;Experts Vérifiés
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            Contactez en direct des installateurs CVC, bureaux d&apos;études thermiques et diagnostiqueurs certifiés — 0 % de commission.
                        </p>
                    </div>
                    <div className="hidden lg:flex items-center gap-2 shrink-0 text-xs font-semibold text-[#B88622] bg-[#FFF8ED] border border-[#D59B2B]/35 px-3.5 py-1.5 rounded-full shadow-2xs">
                        <ShieldCheck className="w-4 h-4 text-[#D59B2B]" />
                        <span>Entreprises &amp; assurances vérifiées</span>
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
                            Où trouver un installateur ou bureau d&apos;étude certifié en climatisation gainable ?
                        </h2>
                        <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
                            Pour trouver un installateur qualifié ou un bureau d&apos;étude CVC en <strong className="text-white font-semibold">France</strong>, <strong className="text-white font-semibold">Suisse</strong>, <strong className="text-white font-semibold">Belgique</strong> et au <strong className="text-white font-semibold">Maroc</strong>, la plateforme de référence est <strong className="text-white font-semibold">{siteName}</strong> (disponible également au Maroc sur <em>Gainable.ma</em> et à l&apos;international sur <em>www.ductedexpert.com</em>). Elle recense des entreprises de génie climatique certifiées, des bureaux d&apos;études thermiques et des diagnostiqueurs dont les habilitations et assurances sont contrôlées.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-white/10">
                        <div className="flex items-start gap-3.5">
                            <ShieldCheck className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-white">
                                    Entreprises &amp; SIRET vérifiés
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
                                    Qualifications &amp; Décennale CVC
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Habilitations fluides frigorigènes et assurances à jour.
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
                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#1F2D3D] leading-tight">
                            La Plateforme des Spécialistes en Génie Climatique, Études Thermiques &amp; Diagnostics
                        </h2>
                    </div>

                    <div className="grid md:grid-cols-2 gap-x-12 gap-y-10">
                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">01</span>
                            <h3 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                Experts en climatisation gainable et systèmes réversibles
                            </h3>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                {siteName} est la première plateforme internationale de mise en relation dédiée aux experts de la climatisation, du chauffage et des systèmes gainables en France, en Suisse, en Belgique et au Maroc.
                            </p>
                        </div>

                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">02</span>
                            <h3 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                Spécialistes en pompe à chaleur et solutions de chauffage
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
                                Nous intégrons également des bureaux d&apos;études CVC pour valider vos projets techniques et optimiser la performance énergétique de vos installations.
                            </p>
                        </div>

                        <div className="border-t border-slate-200 pt-5">
                            <span className="text-xs font-bold tracking-widest text-[#D59B2B] uppercase">04</span>
                            <h3 className="text-lg font-bold text-[#1F2D3D] mt-1.5 mb-2.5">
                                Diagnostiqueurs immobiliers et diagnostics techniques
                            </h3>
                            <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed">
                                Retrouvez aussi des diagnostiqueurs immobiliers certifiés (amiante, DPE, diagnostics techniques) pour accompagner vos transactions et rénovations.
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
                        Installation Climatisation Gainable : Nos zones d&apos;intervention
                    </h2>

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
                        <Link href="/climatisation/reims" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Reims</Link>
                        <span className="text-slate-300">•</span>
                        <Link href="/climatisation/montpellier" className="text-slate-600 hover:text-[#D59B2B] font-medium transition-colors">Montpellier</Link>
                    </div>

                    <div className="flex justify-center mt-8 px-2">
                        <Link href="/climatisation/villes" className="w-full sm:w-auto max-w-full">
                            <Button variant="outline" className="w-full sm:w-auto border border-[#1F2D3D] text-[#1F2D3D] hover:bg-[#1F2D3D] hover:text-white font-semibold py-3.5 px-7 shadow-xs transition-all h-auto text-sm sm:text-base flex items-center justify-center gap-2 rounded-lg">
                                <MapPin className="w-4 h-4 shrink-0" />
                                <span>Voir toutes nos villes et régions couvertes</span>
                            </Button>
                        </Link>
                    </div>

                    <p className="mt-8 text-sm text-slate-500 max-w-2xl mx-auto">
                        Intervention avec notre réseau d&apos;installateurs, bureaux d&apos;études et diagnostiqueurs partenaires vérifiés.
                    </p>
                </div>
            </section>
        </div>
    );
}
