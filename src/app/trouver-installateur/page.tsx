import { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { CITIES_100 } from "@/data/cities-100";
import { CITIES_EXTENDED } from "@/data/cities-extended";
import { slugify } from '@/lib/utils';
import { prisma, withDbRetry } from '@/lib/prisma';
import { ItemListJsonLd, JsonLd } from '@/components/seo/JsonLd';
import { normalizeCountryIso, resolveGainableBrand } from '@/lib/seo-directory';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
    const headerList = await headers();
    const host = (headerList.get('host') || '').toLowerCase();
    const brand = resolveGainableBrand(host);
    const isMorocco = brand.country === 'MA';
    const isSuisse = brand.country === 'CH';
    const isBelgique = brand.country === 'BE';

    const title = isMorocco
        ? "Annuaire Installateurs Climatisation Gainable & VRV Maroc | Gainable.ma"
        : isSuisse
            ? "Annuaire Installateurs Climatisation Gainable & PAC Suisse | Gainable.ch"
            : isBelgique
                ? "Annuaire Installateurs Climatisation Gainable & PAC Belgique | Gainable.be"
                : "Annuaire Installateurs Climatisation Gainable RGE | Gainable.fr";

    const description = isMorocco
        ? "Trouvez un installateur certifié de climatisation gainable, VRV/DRV ou pompe à chaleur au Maroc. Annuaire des professionnels CVC par ville et région (Casablanca, Rabat, Marrakech, Tanger...)."
        : isSuisse
            ? "Trouvez un installateur certifié de climatisation gainable et pompe à chaleur en Suisse (Genève, Lausanne, Vaud, Valais, Fribourg...). Annuaire CVC vérifié."
            : isBelgique
                ? "Trouvez un installateur certifié de climatisation gainable et pompe à chaleur en Belgique (Bruxelles, Liège, Namur, Hainaut...). Annuaire CVC vérifié."
                : "Trouvez un installateur de climatisation réversible & pompe à chaleur gainable qualifié RGE près de chez vous. Annuaire vérifié par région.";

    const canonicalUrl = `${brand.baseUrl}/trouver-installateur`;

    return {
        title,
        description,
        keywords: isMorocco ? [
            'annuaire climatisation maroc',
            'installateur climatisation casablanca',
            'frigoriste marrakech',
            'societe climatisation rabat',
            'climatisation gainable villa maroc',
            'vrv maroc',
            'devis climatisation dirhams'
        ] : [
            'annuaire climatisation',
            'installateur rge',
            'climatisation gainable'
        ],
        alternates: {
            canonical: canonicalUrl,
            languages: {
                'fr-FR': 'https://www.gainable.fr/trouver-installateur',
                'fr-CH': 'https://www.gainable.ch/trouver-installateur',
                'fr-BE': 'https://www.gainable.be/trouver-installateur',
                'fr-MA': 'https://www.gainable.ma/trouver-installateur',
                'ar-MA': 'https://www.gainable.ma/trouver-installateur?lang=ar',
                'x-default': 'https://www.ductedexpert.com/en/find-installer',
            }
        },
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            siteName: brand.siteName,
            locale: isMorocco ? 'fr_MA' : isSuisse ? 'fr_CH' : isBelgique ? 'fr_BE' : 'fr_FR'
        }
    };
}

export default async function DirectoryPage() {
    const headerList = await headers();
    const host = (headerList.get('host') || '').toLowerCase();
    const brand = resolveGainableBrand(host);
    const isMorocco = brand.country === 'MA';

    const allRaw = [...CITIES_100, ...CITIES_EXTENDED];
    const ALL_CITIES = isMorocco
        ? allRaw.filter(c => c.country === 'MA')
        : brand.country === 'CH'
            ? allRaw.filter(c => c.country === 'CH')
            : brand.country === 'BE'
                ? allRaw.filter(c => c.country === 'BE')
                : allRaw.filter(c => c.country !== 'MA');
    
    // Group cities by region
    const regionsMap = new Map<string, typeof ALL_CITIES>();
    ALL_CITIES.forEach(city => {
        const region = city.region || 'Autres';
        if (!regionsMap.has(region)) {
            regionsMap.set(region, []);
        }
        regionsMap.get(region)!.push(city);
    });

    const allActivePool = await withDbRetry(() =>
        prisma.expert.findMany({
            where: {
                status: 'active',
                slug: { notIn: ['gainable-fr', 'redaction-gainable', 'bureau-etude-gainable'] },
            },
            orderBy: [{ is_labeled: 'desc' }, { created_at: 'desc' }],
            take: 50,
            select: {
                slug: true,
                nom_entreprise: true,
                ville: true,
                code_postal: true,
                adresse: true,
                pays: true,
                telephone: true,
                lat: true,
                lng: true,
                logo_url: true,
                expert_type: true,
                is_labeled: true,
                photos: { take: 1, select: { photo_url: true } },
            }
        })
    );

    const countryMatched = allActivePool.filter(e => normalizeCountryIso(e.pays, 'FR') === brand.country);
    const activeExperts = countryMatched.length >= 3
        ? countryMatched.slice(0, 12)
        : [
            ...countryMatched,
            ...allActivePool.filter(e => !countryMatched.some(m => m.slug === e.slug)),
        ].slice(0, 12);

    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: brand.baseUrl },
            { '@type': 'ListItem', position: 2, name: 'Annuaire Installateurs CVC', item: `${brand.baseUrl}/trouver-installateur` },
        ],
    };

    return (
        <div className="bg-slate-50 min-h-screen pb-20">
            <JsonLd data={breadcrumbSchema} />
            <ItemListJsonLd
                name={isMorocco ? "Annuaire Installateurs Climatisation Gainable & VRV Maroc" : `Annuaire Installateurs Climatisation Gainable & PAC — ${brand.siteName}`}
                description={isMorocco ? "Liste des installateurs certifiés CVC et frigoristes répertoriés sur Gainable.ma" : `Liste des installateurs certifiés répertoriés sur ${brand.siteName}`}
                baseUrl={brand.baseUrl}
                defaultCountry={brand.country}
                items={activeExperts.map(e => ({
                    name: e.nom_entreprise,
                    slug: e.slug,
                    city: e.ville,
                    postalCode: e.code_postal,
                    streetAddress: e.adresse,
                    country: e.pays,
                    image: e.photos?.[0]?.photo_url || e.logo_url || undefined,
                    telephone: e.telephone,
                    lat: e.lat,
                    lng: e.lng,
                    expertTypes: [e.expert_type],
                    isLabeled: e.is_labeled
                }))}
            />

            {/* HERO DIRECTORY */}
            <div className="bg-[#1F2D3D] text-white py-16 px-6">
                <div className="max-w-6xl mx-auto text-center space-y-4">
                    <div className="inline-flex items-center gap-2 bg-[#D59B2B]/20 text-[#D59B2B] px-4 py-1.5 rounded-full text-sm font-semibold border border-[#D59B2B]/30">
                        <ShieldCheck className="w-4 h-4" />
                        <span>{isMorocco ? "Réseau National Vérifié CVC & Froid au Maroc" : "Réseau National Vérifié RGE QualiPAC"}</span>
                    </div>
                    <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
                        {isMorocco ? "Annuaire des Installateurs Climatisation Gainable & VRV au Maroc" : "Annuaire des Installateurs de Climatisation Gainable"}
                    </h1>
                    <p className="text-slate-300 text-lg max-w-2xl mx-auto">
                        {isMorocco
                            ? "Sélectionnez votre région ou ville au Maroc (Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir...) pour contacter un artisan frigoriste ou bureau d'étude thermique qualifié."
                            : "Sélectionnez votre région ou votre ville pour contacter un artisan frigoriste certifié ou un bureau d'étude thermique qualifié."}
                    </p>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="max-w-7xl mx-auto px-6 mt-12 space-y-16">
                {/* ACTIVE EXPERTS HIGHLIGHT */}
                {activeExperts.length > 0 && (
                    <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                        <h2 className="text-2xl font-bold text-[#1F2D3D] mb-6 flex items-center gap-3">
                            <CheckCircle2 className="w-6 h-6 text-[#D59B2B]" />
                            <span>{isMorocco ? "Installateurs CVC & Froid à la Une" : "Installateurs RGE à la Une"}</span>
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {activeExperts.map((exp) => (
                                <Link
                                    key={exp.slug}
                                    href={`/pro/${exp.slug}`}
                                    className="p-5 rounded-xl border border-slate-100 hover:border-[#D59B2B] hover:shadow-md transition-all bg-slate-50 hover:bg-white group"
                                >
                                    <h3 className="font-bold text-[#1F2D3D] group-hover:text-[#D59B2B] transition-colors">
                                        {exp.nom_entreprise}
                                    </h3>
                                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-2">
                                        <MapPin className="w-3.5 h-3.5 text-[#D59B2B]" />
                                        <span>{exp.ville}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* REGIONS & CITIES DIRECTORY GRID */}
                <section className="space-y-8">
                    <h2 className="text-2xl font-bold text-[#1F2D3D] text-center">
                        {isMorocco ? "Trouver un Installateur par Région au Maroc" : "Trouver un Installateur par Région & Département"}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {Array.from(regionsMap.entries()).map(([region, cities]) => (
                            <div key={region} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col">
                                <h3 className="text-xl font-bold text-[#1F2D3D] border-b border-slate-100 pb-3 mb-4 flex items-center justify-between">
                                    <span>{region}</span>
                                    <Link 
                                        href={`/trouver-installateur/${slugify(region)}`}
                                        className="text-xs text-[#D59B2B] font-semibold hover:underline"
                                    >
                                        Voir la région →
                                    </Link>
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {cities.slice(0, 10).map((c) => (
                                        <Link
                                            key={c.slug}
                                            href={`/climatisation/${c.slug}`}
                                            className="text-xs bg-slate-50 hover:bg-[#FFF8ED] text-slate-700 hover:text-[#D59B2B] px-3 py-1.5 rounded-lg border border-slate-100 transition-colors"
                                        >
                                            {c.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
}
