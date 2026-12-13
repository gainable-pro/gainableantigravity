import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { CITIES_100 } from "@/data/cities-100";
import { CITIES_EXTENDED } from "@/data/cities-extended";
import { CITIES_MEDIUM } from "@/data/cities-medium";
import { slugify } from "@/lib/utils";
import { ArrowRight, MapPin } from "lucide-react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ItemListJsonLd, JsonLd } from "@/components/seo/JsonLd";
import { GainableCountryCode, normalizeCountryIso } from "@/lib/seo-directory";

const ALL_CITIES = [...CITIES_100, ...CITIES_EXTENDED, ...CITIES_MEDIUM];
const SYSTEM_SLUGS_REGION = ['gainable-fr', 'redaction-gainable', 'bureau-etude-gainable'];

const getCachedRegionExpertsPool = unstable_cache(
    async () => {
        return await prisma.expert.findMany({
            where: {
                status: 'active',
                slug: { notIn: SYSTEM_SLUGS_REGION },
            },
            orderBy: [{ is_labeled: 'desc' }, { created_at: 'desc' }],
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
            },
        });
    },
    ['region-directory-experts-pool-v1'],
    { revalidate: 3600 }
);

interface PageProps {
    params: Promise<{ regionSlug: string }>;
}

export const dynamic = "force-static";
export const revalidate = 86400;

export async function generateStaticParams() {
    // On-demand ISR: rendered & cached for 24h on first visit without overloading Vercel build
    return [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { regionSlug } = await params;
    const citiesInRegion = ALL_CITIES.filter(c => slugify(c.region) === regionSlug);

    if (!citiesInRegion.length) return {};

    const regionName = citiesInRegion[0].region;
    const isMoroccoRegion = citiesInRegion.some(c => c.country === 'MA');
    const isSwissRegion = citiesInRegion.some(c => c.country === 'CH');
    const isBelgianRegion = citiesInRegion.some(c => c.country === 'BE');
    const baseUrl = isMoroccoRegion ? 'https://www.gainable.ma' : 'https://www.gainable.fr';

    const title = isMoroccoRegion
        ? `Installateurs Climatisation Gainable & VRV en ${regionName} | Gainable.ma`
        : `Trouvez votre Installateur Climatisation & Pompe à Chaleur en ${regionName}`;

    const description = isMoroccoRegion
        ? `Trouvez les meilleurs frigoristes et entreprises CVC certifiées en région ${regionName}. Devis gratuit en Dirhams pour villas, riads et locaux tertiaires.`
        : `Comparez les meilleurs artisans et installateurs RGE certifiés Gainable pour votre projet de climatisation ou de chauffage en ${regionName}. Obtenez un devis local gratuit.`;

    return {
        title,
        description,
        alternates: {
            canonical: `${baseUrl}/trouver-installateur/${regionSlug}`,
            languages: isMoroccoRegion
                ? {
                    'fr-MA': `https://www.gainable.ma/trouver-installateur/${regionSlug}`,
                    'ar-MA': `https://www.gainable.ma/trouver-installateur/${regionSlug}?lang=ar`,
                }
                : isSwissRegion
                    ? {
                        'fr-CH': `https://www.gainable.ch/trouver-installateur/${regionSlug}`,
                        'fr-FR': `https://www.gainable.fr/trouver-installateur/${regionSlug}`,
                    }
                    : isBelgianRegion
                        ? {
                            'fr-BE': `https://www.gainable.be/trouver-installateur/${regionSlug}`,
                            'fr-FR': `https://www.gainable.fr/trouver-installateur/${regionSlug}`,
                        }
                        : {
                            'fr-FR': `https://www.gainable.fr/trouver-installateur/${regionSlug}`,
                        }
        }
    };
}

export default async function RegionPage({ params }: PageProps) {
    const { regionSlug } = await params;
    const citiesInRegion = ALL_CITIES.filter(c => slugify(c.region) === regionSlug);

    if (!citiesInRegion.length) notFound();

    const regionName = citiesInRegion[0].region;
    const isMoroccoRegion = citiesInRegion.some(c => c.country === 'MA');
    
    // Group by department
    const byDepartment = citiesInRegion.reduce((acc, city) => {
        const dep = city.department;
        if (!acc[dep]) acc[dep] = [];
        acc[dep].push(city);
        return acc;
    }, {} as Record<string, typeof ALL_CITIES>);

    // Sort departments alphabetically
    const sortedDepartments = Object.keys(byDepartment).sort();
    const regionCountry: GainableCountryCode = isMoroccoRegion
        ? 'MA'
        : citiesInRegion.some(c => c.country === 'CH')
            ? 'CH'
            : citiesInRegion.some(c => c.country === 'BE')
                ? 'BE'
                : 'FR';
    const baseUrl = isMoroccoRegion ? 'https://www.gainable.ma' : 'https://www.gainable.fr';

    let regionExperts: any[] = [];
    try {
        const pool = await getCachedRegionExpertsPool();
        const deptSet = new Set(sortedDepartments.filter(Boolean));
        const cityNamesLower = new Set(citiesInRegion.map(c => c.name.toLowerCase()));
        const directMatches = pool.filter(e => {
            const cpPrefix2 = (e.code_postal || '').slice(0, 2);
            const cpPrefix3 = (e.code_postal || '').slice(0, 3);
            return (
                deptSet.has(cpPrefix2) ||
                deptSet.has(cpPrefix3) ||
                cityNamesLower.has((e.ville || '').toLowerCase())
            );
        });
        const countryMatches = pool.filter(
            e => normalizeCountryIso(e.pays, 'FR') === regionCountry && !directMatches.some(d => d.slug === e.slug)
        );
        const networkFallback = pool.filter(
            e => !directMatches.some(d => d.slug === e.slug) && !countryMatches.some(c => c.slug === e.slug)
        );
        regionExperts = [...directMatches, ...countryMatches, ...networkFallback].slice(0, 10);
    } catch {
        regionExperts = [];
    }

    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: baseUrl },
            { '@type': 'ListItem', position: 2, name: 'Annuaire Installateurs', item: `${baseUrl}/trouver-installateur` },
            { '@type': 'ListItem', position: 3, name: regionName, item: `${baseUrl}/trouver-installateur/${regionSlug}` },
        ],
    };

    return (
        <div className="bg-slate-50 min-h-screen pt-32 pb-16">
            <JsonLd data={breadcrumbSchema} />
            {regionExperts.length >= 3 && (
                <ItemListJsonLd
                    name={`Installateurs Climatisation Gainable & PAC certifiés en ${regionName}`}
                    description={`Annuaire des entreprises de climatisation, pompes à chaleur et bureaux d'études CVC vérifiés intervenant en ${regionName}.`}
                    baseUrl={baseUrl}
                    defaultCountry={regionCountry}
                    items={regionExperts.map(e => ({
                        name: e.nom_entreprise,
                        slug: e.slug,
                        city: e.ville,
                        postalCode: e.code_postal,
                        streetAddress: e.adresse,
                        country: e.pays || regionCountry,
                        image: e.photos?.[0]?.photo_url || e.logo_url || undefined,
                        telephone: e.telephone,
                        lat: e.lat,
                        lng: e.lng,
                        expertTypes: [e.expert_type],
                        isLabeled: e.is_labeled,
                    }))}
                />
            )}
            <div className="container mx-auto px-4 max-w-5xl">
                <div className="mb-6 text-sm text-slate-500 flex items-center gap-2">
                    <Link href="/trouver-installateur" className="hover:text-[#D59B2B] transition-colors">Annuaire</Link>
                    <span>/</span>
                    <span className="text-slate-800 font-medium">{regionName}</span>
                </div>

                <div className="bg-white rounded-[2rem] p-8 md:p-14 shadow-sm border border-slate-100 mb-12 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-[#D59B2B]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                    
                    <div className="relative z-10 w-full max-w-3xl">
                        <h1 className="text-4xl md:text-5xl font-extrabold text-[#1F2D3D] mb-6 tracking-tight tight-leading">
                            {isMoroccoRegion ? (
                                <>Installateurs Climatisation & VRV en <span className="text-[#D59B2B]">{regionName}</span></>
                            ) : (
                                <>Artisans Climatisation & PAC en <span className="text-[#D59B2B]">{regionName}</span></>
                            )}
                        </h1>
                        <p className="text-xl text-slate-600 leading-relaxed">
                            {isMoroccoRegion ? (
                                <>Vous avez un projet d'équipement en climatisation ou VRV ? Découvrez la liste de nos <strong className="text-slate-800">artisans et frigoristes certifiés Gainable.ma</strong> intervenant en {regionName} pour réaliser votre devis gratuit en Dirhams.</>
                            ) : (
                                <>Vous avez un projet d'installation ou de rénovation énergétique ? Découvrez la liste de nos <strong className="text-slate-800">artisans certifiés RGE Gainable</strong> intervenant en {regionName} pour réaliser votre devis gratuit.</>
                            )}
                        </p>
                    </div>
                </div>

                <div className="space-y-12">
                    {sortedDepartments.map(dep => (
                        <div key={dep} className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 relative overflow-hidden group">
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#D59B2B]/20 group-hover:bg-[#D59B2B] transition-colors"></div>
                            
                            <h2 className="text-2xl font-bold text-[#1F2D3D] mb-6 flex items-center gap-3">
                                <MapPin className="w-6 h-6 text-[#D59B2B]" />
                                Secteur : {dep}
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {byDepartment[dep].sort((a,b) => a.name.localeCompare(b.name)).map(city => (
                                    <Link 
                                        key={city.slug} 
                                        href={`/climatisation/${city.slug}`}
                                        className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:border-[#D59B2B] hover:shadow-md hover:bg-slate-50 transition-all group/item"
                                    >
                                        <span className="font-semibold text-slate-700 group-hover/item:text-[#D59B2B]">
                                            {city.name}
                                        </span>
                                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover/item:text-[#D59B2B] group-hover/item:translate-x-1 transition-transform" />
                                    </Link>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
