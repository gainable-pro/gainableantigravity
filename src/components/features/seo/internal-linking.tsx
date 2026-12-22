import { prisma } from "@/lib/prisma";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { MapPin, ArrowRight, FileText, Wrench, ShieldCheck, Zap, Sparkles } from "lucide-react";
import {
    DEDUPED_ALL_CITIES,
    findNearbyHvacExpertsForCity,
    getGeographicNeighborCities,
    resolveTerritoryConfig,
} from "@/lib/local-seo-engine";

interface InternalLinkingProps {
    zipCode?: string | null;
    city?: string | null;
    countryCode?: string | null;
    currentExpertSlug?: string;
    currentArticleSlug?: string;
    brand?: string;
    productType?: string;
    productSku?: string;
}

// High-value strategic SEO cities in France
const TOP_SEO_CITIES = [
    { name: "Paris", slug: "paris", zip: "75000" },
    { name: "Marseille", slug: "marseille", zip: "13000" },
    { name: "Lyon", slug: "lyon", zip: "69000" },
    { name: "Toulouse", slug: "toulouse", zip: "31000" },
    { name: "Nice", slug: "nice", zip: "06000" },
    { name: "Bordeaux", slug: "bordeaux", zip: "33000" },
    { name: "Nantes", slug: "nantes", zip: "44000" },
    { name: "Lille", slug: "lille", zip: "59000" },
    { name: "Reims", slug: "reims", zip: "51100" },
    { name: "Orléans", slug: "orleans", zip: "45000" },
    { name: "Montpellier", slug: "montpellier", zip: "34000" },
    { name: "Strasbourg", slug: "strasbourg", zip: "67000" },
];

const TOP_MOROCCO_SEO_CITIES = [
    { name: "Casablanca", slug: "casablanca", zip: "20000" },
    { name: "Rabat", slug: "rabat", zip: "10000" },
    { name: "Marrakech", slug: "marrakech", zip: "40000" },
    { name: "Tanger", slug: "tanger", zip: "90000" },
    { name: "Agadir", slug: "agadir", zip: "80000" },
    { name: "Fès", slug: "fes", zip: "30000" },
    { name: "Kénitra", slug: "kenitra", zip: "14000" },
    { name: "Meknès", slug: "meknes", zip: "50000" },
    { name: "Tétouan", slug: "tetouan", zip: "93000" },
    { name: "Oujda", slug: "oujda", zip: "60000" },
    { name: "Essaouira", slug: "essaouira", zip: "44000" },
    { name: "Dakhla", slug: "dakhla", zip: "73000" },
];

const MOROCCO_REGIONAL_HUBS = [
    { title: "Grand Casablanca & Settat", href: "/trouver-installateur/casablanca-settat", subtitle: "Entreprises CVC, VRV & Gainable" },
    { title: "Rabat, Salé & Kénitra", href: "/trouver-installateur/rabat-sale-kenitra", subtitle: "Installateurs & Bureaux d'études" },
    { title: "Marrakech, Essaouira & Safi", href: "/trouver-installateur/marrakech-safi", subtitle: "Hôtellerie, Riads & Villas" },
    { title: "Tanger, Tétouan & Nord", href: "/trouver-installateur/tanger-tetouan-al-hoceima", subtitle: "Climatisation côtière & Tertiaire" },
    { title: "Agadir, Taghazout & Souss", href: "/trouver-installateur/souss-massa", subtitle: "Resorts balnéaires & Froid CVC" },
    { title: "Bureaux d'Études Thermiques CVC", href: "/bureau-etude", subtitle: "Dimensionnement aéraulique & lots fluides" },
];

// Top equipment references for cross-linking
const TOP_EQUIPMENT_REFS = [
    { title: "Mitsubishi PUZ-M100VKA3-TH", slug: "puz-m100vka3-th", brand: "Mitsubishi Electric", type: "Gainable" },
    { title: "Daikin RXM35A9 (Perfera)", slug: "rxm35a9", brand: "Daikin", type: "Mural" },
    { title: "Mitsubishi PUZ-M100YKA3-THG 3-Ph", slug: "puz-m100yka3-thg", brand: "Mitsubishi Electric", type: "Gainable" },
    { title: "Mitsubishi SUZ-M71VA2-TH", slug: "suz-m71va2-th", brand: "Mitsubishi Electric", type: "Groupe Extérieur" },
    { title: "Kit Régulation CVC Airzone", slug: "022309-240102", brand: "Airzone", type: "Pack Plénum Zoning" },
    { title: "Ecran Tactile Airzone HMIS2", slug: "hmis2-15p-v1", brand: "Airzone", type: "Régulation" },
];

// Fallback experts in case DB query fails or times out during static page pre-rendering
const FALLBACK_EXPERTS = [
    { nom_entreprise: "Air G Énergie", slug: "climatisation-pompe-a-chaleur-miramas-air-g-energie-8907", ville: "Miramas", expert_type: "cvc_climatisation", is_labeled: true },
    { nom_entreprise: "Excelec 45", slug: "climatisation-pompe-a-chaleur-45650-excelec-5548", ville: "Orléans", expert_type: "cvc_climatisation", is_labeled: true },
    { nom_entreprise: "Patinet Reims", slug: "climatisation-pompe-a-chaleur-reims-patinet-8902", ville: "Reims", expert_type: "cvc_climatisation", is_labeled: true },
    { nom_entreprise: "MACLEM Bisontines", slug: "climatisation-pompe-a-chaleur-avanne-aveney-energies-renouvelables-bisontines-maclem-8165", ville: "Avanne-Aveney", expert_type: "cvc_climatisation", is_labeled: true },
];

const SYSTEM_EXPERT_SLUGS = ["gainable-fr", "redaction-gainable", "bureau-etude-gainable"];

// Cached across all requests for 1 hour to eliminate 445k+ repetitive SQL scans on Article & Expert
const getCachedInternalLinkingPool = unstable_cache(
    async () => {
        const allActiveExperts = await prisma.expert.findMany({
            where: {
                status: "active",
                slug: { notIn: SYSTEM_EXPERT_SLUGS },
            },
            orderBy: [
                { is_labeled: "desc" },
                { created_at: "desc" },
            ],
            select: {
                id: true,
                nom_entreprise: true,
                slug: true,
                ville: true,
                code_postal: true,
                pays: true,
                lat: true,
                lng: true,
                expert_type: true,
                is_labeled: true,
            },
        });

        const artisanIds = allActiveExperts.map((e) => e.id);
        const recentArtisanArticles =
            artisanIds.length > 0
                ? await prisma.article.findMany({
                      where: {
                          status: "PUBLISHED",
                          expertId: { in: artisanIds },
                      },
                      orderBy: { createdAt: "desc" },
                      take: 10,
                      select: {
                          title: true,
                          slug: true,
                          targetCity: true,
                          expert: {
                              select: {
                                  slug: true,
                                  nom_entreprise: true,
                              },
                          },
                      },
                  })
                : [];
        return { allActiveExperts, recentArtisanArticles };
    },
    ["internal-linking-pool-v3"],
    { revalidate: 3600 }
);

export async function InternalLinking({
    zipCode,
    city,
    countryCode,
    currentExpertSlug,
    currentArticleSlug,
    brand,
    productType,
    productSku,
}: InternalLinkingProps) {
    let relatedExperts: any[] = [];
    let relatedArticles: any[] = [];

    const currentYear = new Date().getFullYear();
    const matchedCity = city
        ? DEDUPED_ALL_CITIES.find(
              (c) =>
                  c.name.trim().toLowerCase() === city.trim().toLowerCase() ||
                  c.slug.trim().toLowerCase() === city.trim().toLowerCase()
          )
        : undefined;
    const territory = resolveTerritoryConfig(matchedCity, countryCode);
    const isMetroFrance = territory.kind === "FR_METRO";

    try {
        const { allActiveExperts, recentArtisanArticles } = await getCachedInternalLinkingPool();
        const filteredPool = allActiveExperts.filter((e) => e.slug !== currentExpertSlug);

        if (matchedCity) {
            relatedExperts = findNearbyHvacExpertsForCity(matchedCity, filteredPool, 80).slice(0, 4);
        } else if (isMetroFrance && zipCode && zipCode.length >= 2) {
            const departmentPrefix = zipCode.substring(0, 2);
            const deptMatches = filteredPool.filter(
                (e) =>
                    e.expert_type !== "diagnostics_dpe" &&
                    (e.code_postal || "").startsWith(departmentPrefix)
            );
            relatedExperts = deptMatches.slice(0, 4);
        } else if (isMetroFrance) {
            relatedExperts = filteredPool
                .filter((e) => e.expert_type !== "diagnostics_dpe")
                .slice(0, 4);
        }

        if (isMetroFrance) {
            relatedArticles = recentArtisanArticles
                .filter((a) => a.slug !== currentArticleSlug)
                .slice(0, 6);
        }
    } catch (err) {
        console.warn("Internal linking DB fetch warning:", err);
    }

    if (relatedExperts.length === 0 && isMetroFrance && !matchedCity) {
        relatedExperts = FALLBACK_EXPERTS.filter((e) => e.slug !== currentExpertSlug);
    }

    const neighborCities = matchedCity
        ? getGeographicNeighborCities(matchedCity, 12)
        : [];
    const citiesToDisplay =
        neighborCities.length > 0
            ? neighborCities.map((c) => ({ name: c.name, slug: c.slug, zip: c.zip }))
            : territory.kind === "MA"
            ? TOP_MOROCCO_SEO_CITIES
            : TOP_SEO_CITIES;

    const isProductPage = Boolean(brand || productSku);
    const siteLabel = territory.countryIso === "MA" ? "Gainable.ma" : "Gainable.fr";

    return (
        <section className="bg-slate-900 text-white py-16 mt-16 border-t border-slate-800">
            <div className="max-w-7xl mx-auto px-6 space-y-12">
                
                {/* Header Tagline */}
                <div className="text-center max-w-3xl mx-auto space-y-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#D59B2B]/20 text-[#D59B2B] border border-[#D59B2B]/30">
                        <Sparkles className="w-3.5 h-3.5" /> Réseau Vérifié {siteLabel} {currentYear}
                    </span>
                    <h2 className="text-2xl md:text-3xl font-extrabold font-outfit">
                        {isProductPage
                            ? `Installateurs agréés & Guides techniques ${brand ? `— ${brand}` : ""}`
                            : city
                            ? `Maillage & Conseils Climatisation pour ${city}`
                            : "Trouvez votre installateur CVC & Matériel Climatisation"}
                    </h2>
                    <p className="text-slate-400 text-sm">
                        {territory.kind === "CH"
                            ? "Mise en relation directe avec des spécialistes CVC et pompes à chaleur en Suisse."
                            : territory.kind === "BE"
                            ? "Mise en relation directe avec des frigoristes agréés et entreprises HVAC en Belgique."
                            : territory.kind === "MA"
                            ? "Mise en relation directe avec des entreprises CVC et frigoristes qualifiés au Maroc."
                            : territory.isTropical
                            ? "Mise en relation directe avec des frigoristes habilités pour le climat tropical Outre-Mer."
                            : "Mise en relation directe avec les artisans certifiés CVC et bureaux d'études en France."}
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    
                    {/* Column 1: Experts Partenaires (strictly nearby or honest B2B/quote CTA) */}
                    <div className="bg-slate-800/60 rounded-2xl p-6 border border-slate-700/60 space-y-5">
                        <div className="flex items-center gap-2 text-[#D59B2B]">
                            <ShieldCheck className="w-5 h-5" />
                            <h3 className="font-bold text-lg text-white">
                                {city ? `Installateurs proches de ${city}` : "Installateurs CVC recommandés"}
                            </h3>
                        </div>
                        {relatedExperts.length > 0 ? (
                            <>
                                <p className="text-xs text-slate-400">
                                    Professionnels vérifiés intervenant dans votre secteur géographique.
                                </p>
                                <div className="space-y-3">
                                    {relatedExperts.map((expert) => (
                                        <Link
                                            key={expert.slug}
                                            href={`/pro/${expert.slug}`}
                                            className="group bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-[#D59B2B] transition-all flex items-center justify-between"
                                        >
                                            <div>
                                                <h4 className="font-bold text-sm text-slate-100 group-hover:text-[#D59B2B] transition-colors">
                                                    {expert.nom_entreprise}
                                                </h4>
                                                <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                                                    <MapPin className="w-3 h-3 text-[#D59B2B]" /> {expert.ville}
                                                </p>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#D59B2B] transition-colors transform group-hover:translate-x-1" />
                                        </Link>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
                                <p>
                                    Aucun installateur référencé directement à {city || "cet endroit"} pour le moment.
                                </p>
                                <div className="space-y-2.5 pt-1">
                                    <Link
                                        href="/trouver-installateur"
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold transition-colors"
                                    >
                                        Consulter l&apos;annuaire CVC <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                    <Link
                                        href="/inscription"
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold transition-colors"
                                    >
                                        Inscrire mon entreprise CVC
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Column 2: Villes du même pays / territoire */}
                    <div className="bg-slate-800/60 rounded-2xl p-6 border border-slate-700/60 space-y-5">
                        <div className="flex items-center gap-2 text-[#D59B2B]">
                            <MapPin className="w-5 h-5" />
                            <h3 className="font-bold text-lg text-white">
                                {matchedCity ? `Secteurs proches (${matchedCity.region})` : "Villes & Régions Couvertes"}
                            </h3>
                        </div>
                        <p className="text-xs text-slate-400">
                            Consultez les guides et installateurs disponibles à proximité :
                        </p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            {citiesToDisplay.map((c) => (
                                <Link
                                    key={c.slug}
                                    href={`/climatisation/${c.slug}`}
                                    className="px-3 py-2 bg-slate-800 rounded-lg border border-slate-700/80 hover:border-[#D59B2B] hover:text-[#D59B2B] text-slate-300 transition-colors flex items-center justify-between gap-1"
                                >
                                    <span className="truncate">Clim {c.name}</span>
                                    {c.zip && <span className="text-[10px] text-slate-500 font-mono shrink-0">({c.zip})</span>}
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Column 3: Matériels Phares (FR/EU) ou Pôles Régionaux CVC (Maroc, sans liens /materiel 410) */}
                    <div className="bg-slate-800/60 rounded-2xl p-6 border border-slate-700/60 space-y-5 md:col-span-2 lg:col-span-1">
                        <div className="flex items-center gap-2 text-[#D59B2B]">
                            {isProductPage ? <FileText className="w-5 h-5" /> : <Wrench className="w-5 h-5" />}
                            <h3 className="font-bold text-lg text-white">
                                {territory.kind === "MA"
                                    ? "Pôles Régionaux CVC au Maroc"
                                    : isProductPage
                                    ? "Derniers Guides & Conseils"
                                    : "Matériels Climatisation Phares"}
                            </h3>
                        </div>
                        <p className="text-xs text-slate-400">
                            {territory.kind === "MA"
                                ? "Accès direct aux annuaires régionaux et bureaux d'études vérifiés sur Gainable.ma."
                                : isProductPage
                                ? "Articles rédigés par nos frigoristes et bureaux d'étude."
                                : "Fiches techniques & tarifs indicatifs par référence constructeur."}
                        </p>
                        <div className="space-y-3">
                            {territory.kind === "MA"
                                ? MOROCCO_REGIONAL_HUBS.map((hub) => (
                                      <Link
                                          key={hub.href}
                                          href={hub.href}
                                          className="group bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-[#D59B2B] transition-all flex items-center justify-between"
                                      >
                                          <div>
                                              <h4 className="font-semibold text-xs text-slate-200 group-hover:text-[#D59B2B] transition-colors">
                                                  {hub.title}
                                              </h4>
                                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                                  {hub.subtitle}
                                              </span>
                                          </div>
                                          <ArrowRight className="w-3.5 h-3.5 text-[#D59B2B] group-hover:translate-x-1 transition-transform" />
                                      </Link>
                                  ))
                                : isProductPage && relatedArticles.length > 0
                                ? relatedArticles.map((article) => (
                                      <Link
                                          key={article.slug}
                                          href={`/entreprise/${article.expert.slug}/articles/${article.slug}`}
                                          className="group bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-[#D59B2B] transition-all flex items-center justify-between"
                                      >
                                          <div className="flex-1 pr-3">
                                              <h4 className="font-semibold text-xs text-slate-200 group-hover:text-[#D59B2B] transition-colors line-clamp-2">
                                                  {article.title}
                                              </h4>
                                              <span className="text-[10px] text-slate-400 mt-1 block">
                                                  Par {article.expert.nom_entreprise}
                                              </span>
                                          </div>
                                          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#D59B2B] transition-colors transform group-hover:translate-x-1 shrink-0" />
                                      </Link>
                                  ))
                                : TOP_EQUIPMENT_REFS.map((eq) => (
                                      <Link
                                          key={eq.slug}
                                          href={`/materiel/${eq.slug}`}
                                          className="group bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-[#D59B2B] transition-all flex items-center justify-between"
                                      >
                                          <div>
                                              <h4 className="font-semibold text-xs text-slate-200 group-hover:text-[#D59B2B] transition-colors">
                                                  {eq.title}
                                              </h4>
                                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                                  {eq.brand} · {eq.type}
                                              </span>
                                          </div>
                                          <Zap className="w-3.5 h-3.5 text-[#D59B2B] group-hover:scale-110 transition-transform" />
                                      </Link>
                                  ))}
                        </div>
                    </div>

                </div>

                {!isProductPage && relatedArticles.length > 0 && (
                    <div className="bg-slate-800/40 rounded-2xl p-6 border border-slate-700/50 space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-[#D59B2B]">
                                <FileText className="w-5 h-5" />
                                <h3 className="font-bold text-base text-white">
                                    Dernières réalisations & conseils de nos artisans RGE
                                </h3>
                            </div>
                            <Link href="/articles" className="text-xs text-[#D59B2B] hover:underline font-semibold">
                                Voir tous les articles &rarr;
                            </Link>
                        </div>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {relatedArticles.slice(0, 6).map((article) => (
                                <Link
                                    key={article.slug}
                                    href={`/entreprise/${article.expert.slug}/articles/${article.slug}`}
                                    className="group bg-slate-800/80 p-3.5 rounded-xl border border-slate-700/80 hover:border-[#D59B2B] transition-all flex items-center justify-between"
                                >
                                    <div className="flex-1 pr-3">
                                        <h4 className="font-semibold text-xs text-slate-200 group-hover:text-[#D59B2B] transition-colors line-clamp-2">
                                            {article.title}
                                        </h4>
                                        <span className="text-[10px] text-slate-400 mt-1 block">
                                            Par {article.expert.nom_entreprise}
                                            {article.targetCity ? ` · ${article.targetCity}` : ""}
                                        </span>
                                    </div>
                                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#D59B2B] transition-colors transform group-hover:translate-x-1 shrink-0" />
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {/* Bottom Anchor Link to Home */}
                <div className="pt-8 border-t border-slate-800/80 text-center flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
                    <p>
                        © {currentYear} Gainable.fr — Le réseau n°1 de mise en relation climatisation, PAC & génie climatique en France, Suisse et Belgique.
                    </p>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-[#D59B2B] hover:underline font-semibold"
                    >
                        Accéder au moteur de recherche d&apos;installateurs CVC &rarr;
                    </Link>
                </div>

            </div>
        </section>
    );
}

