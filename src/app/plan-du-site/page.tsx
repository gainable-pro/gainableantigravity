import { CITIES_100 } from "@/data/cities-100";
import { CITIES_EXTENDED } from "@/data/cities-extended";
import { CITIES_MEDIUM } from "@/data/cities-medium";
import Link from "next/link";
import { Metadata } from "next";
import { headers } from "next/headers";
import { slugify } from "@/lib/utils";
import { resolveGainableBrand } from "@/lib/seo-directory";

export async function generateMetadata(): Promise<Metadata> {
    const headerList = await headers();
    const brand = resolveGainableBrand(headerList.get("x-forwarded-host") || headerList.get("host"));
    const isMaroc = brand.country === "MA";

    return {
        title: {
            absolute: isMaroc
                ? "Plan du site & Régions couvertes au Maroc | Gainable.ma"
                : "Plan du site & Zones d'intervention | Gainable.fr",
        },
        description: isMaroc
            ? "Retrouvez l'ensemble des régions et villes couvertes au Maroc pour l'installation de climatisation gainable, VRV et études CVC sur Gainable.ma."
            : "Retrouvez l'ensemble de nos zones d'intervention pour l'installation de climatisation gainable en France, Belgique et Suisse.",
        alternates: {
            canonical: `${brand.baseUrl}/plan-du-site`,
        },
    };
}

const ALL_CITIES = [...CITIES_100, ...CITIES_EXTENDED, ...CITIES_MEDIUM];

export default async function SitemapPage() {
    const headerList = await headers();
    const brand = resolveGainableBrand(headerList.get("x-forwarded-host") || headerList.get("host"));
    const isMaroc = brand.country === "MA";

    const countries: Record<string, { name: string; regions: Record<string, number> }> = isMaroc
        ? {
              MA: { name: "Maroc", regions: {} },
          }
        : {
              FR: { name: "France", regions: {} },
              BE: { name: "Belgique", regions: {} },
              CH: { name: "Suisse", regions: {} },
          };

    ALL_CITIES.forEach((city) => {
        const countryCode = city.country || "FR";
        if (countries[countryCode]) {
            const region = city.region || "Autres";
            countries[countryCode].regions[region] = (countries[countryCode].regions[region] || 0) + 1;
        }
    });

    const maCities = isMaroc ? ALL_CITIES.filter((c) => c.country === "MA") : [];

    return (
        <div className="bg-slate-50 min-h-screen py-20 font-sans">
            <div className="container mx-auto px-4 max-w-6xl">
                <h1 className="text-4xl md:text-5xl font-bold text-[#1F2D3D] mb-6 font-montserrat">
                    Plan du site &amp; <span className="text-[#D59B2B]">Zones d&apos;intervention</span>
                </h1>
                <p className="text-lg text-slate-600 mb-16 max-w-2xl">
                    Retrouvez ici l&apos;ensemble des pages et des régions où nos experts vérifiés {brand.siteName} interviennent.
                </p>

                {/* MAIN PAGES LINKS */}
                <section className="mb-20 bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                    <h2 className="text-2xl font-bold text-[#1F2D3D] mb-6 border-b border-slate-100 pb-4">
                        Pages Principales
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <Link href="/" className="text-slate-600 hover:text-[#D59B2B] font-medium">Accueil</Link>
                        <Link href="/trouver-installateur" className="text-slate-600 hover:text-[#D59B2B] font-medium">Trouver un expert</Link>
                        <Link href="/la-solution-gainable" className="text-slate-600 hover:text-[#D59B2B] font-medium">La Solution Gainable</Link>
                        <Link href="/climatisation" className="text-slate-600 hover:text-[#D59B2B] font-medium">{isMaroc ? "Climatisation & VRV" : "Climatisation & PAC"}</Link>
                        <Link href="/bureau-etude" className="text-slate-600 hover:text-[#D59B2B] font-medium">Bureau d&apos;étude CVC</Link>
                        <Link href="/labels" className="text-slate-600 hover:text-[#D59B2B] font-medium">Label Expert Vérifié</Link>
                        {!isMaroc && (
                            <Link href="/articles" className="text-slate-600 hover:text-[#D59B2B] font-medium">Articles &amp; Conseils</Link>
                        )}
                        <Link href="/contact" className="text-slate-600 hover:text-[#D59B2B] font-medium">Contact</Link>
                        <Link href="/espace-pro" className="text-slate-600 hover:text-[#D59B2B] font-medium">Espace Pro</Link>
                        <Link href="/faq-visibilite-referencement" className="text-slate-600 hover:text-[#D59B2B] font-medium">FAQ Visibilité</Link>
                    </div>
                </section>

                {/* REGION DIRECTORY */}
                <div className="space-y-20">
                    {Object.entries(countries).map(([code, country]) => {
                        const regionNames = Object.keys(country.regions).sort();
                        if (regionNames.length === 0) return null;

                        return (
                            <section key={code}>
                                <div className="flex items-center gap-4 mb-8">
                                    <h2 className="text-3xl font-bold text-[#1F2D3D]">{country.name}</h2>
                                    <div className="h-px bg-slate-200 flex-1 ml-4"></div>
                                </div>

                                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {regionNames.map((regionName) => (
                                        <div key={regionName} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                                            <h3 className="text-xl font-bold text-[#1F2D3D] mb-4 pb-2 border-b border-slate-100">
                                                {regionName}
                                            </h3>
                                            <Link
                                                href={`/trouver-installateur/${slugify(regionName)}`}
                                                className="text-slate-500 hover:text-[#D59B2B] transition-colors block text-sm font-medium"
                                            >
                                                Voir les {country.regions[regionName]} villes &amp; entreprises CVC &rarr;
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        );
                    })}

                    {isMaroc && maCities.length > 0 && (
                        <section>
                            <div className="flex items-center gap-4 mb-8">
                                <h2 className="text-2xl font-bold text-[#1F2D3D]">Villes desservies au Maroc</h2>
                                <div className="h-px bg-slate-200 flex-1 ml-4"></div>
                            </div>
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-wrap gap-3">
                                {maCities.map((c) => (
                                    <Link
                                        key={c.slug}
                                        href={`/climatisation/${c.slug}`}
                                        className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#D59B2B] hover:text-[#D59B2B] transition-colors"
                                    >
                                        {c.name}
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
}
