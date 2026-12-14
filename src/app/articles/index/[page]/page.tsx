import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { BookOpen, MapPin, ArrowLeft, ArrowRight } from "lucide-react";
import { prisma, withDbRetry } from "@/lib/prisma";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

const CHUNK_SIZE = 1000;

const getCachedTotalPublishedEstimate = unstable_cache(
    async () => {
        return await withDbRetry(async () => {
            const approxRes = await prisma.$queryRaw<Array<{ approx: number }>>`
                SELECT GREATEST(1000, reltuples::int) AS approx
                FROM pg_class
                WHERE relname = 'Article'
                LIMIT 1
            `;
            return approxRes?.[0]?.approx || 57000;
        });
    },
    ["articles-html-index-approx-total-v1"],
    { revalidate: 86400 }
);

const getCachedArticlesVolume = unstable_cache(
    async (volumePage: number) => {
        const skip = (volumePage - 1) * CHUNK_SIZE;
        return await withDbRetry(async () => {
            const [experts, rows] = await Promise.all([
                prisma.expert.findMany({
                    select: { id: true, slug: true },
                }),
                // Uses @@index([status, updatedAt(sort: Desc)]) — fast B-tree index scan, tiny scalar columns only
                prisma.article.findMany({
                    where: { status: "PUBLISHED" },
                    orderBy: { updatedAt: "desc" },
                    skip,
                    take: CHUNK_SIZE,
                    select: {
                        slug: true,
                        title: true,
                        targetCity: true,
                        expertId: true,
                    },
                }),
            ]);

            const expertMap = new Map(experts.map((e) => [e.id, e.slug]));
            return rows
                .filter((r) => expertMap.has(r.expertId))
                .map((r) => ({
                    slug: r.slug,
                    title: r.title,
                    city: r.targetCity || "",
                    expertSlug: expertMap.get(r.expertId)!,
                }));
        });
    },
    ["articles-html-index-volume-v1"],
    { revalidate: 86400 }
);

interface PageProps {
    params: Promise<{ page: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { page } = await params;
    const pageNum = parseInt(page, 10);
    if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > 100) {
        return { title: "Index introuvable | Gainable.fr" };
    }

    const canonical = `https://www.gainable.fr/articles/index/${pageNum}`;
    return {
        title: `Répertoire des Guides & Dossiers Climatisation Gainable — Volume ${pageNum} | Gainable.fr`,
        description: `Index complet (Volume ${pageNum}) des études de cas locales, guides techniques, tarifs d'installation de climatisation gainable, pompes à chaleur et DPE en France, Belgique et Suisse.`,
        alternates: {
            canonical,
        },
        robots: {
            index: true,
            follow: true,
        },
    };
}

export default async function ArticlesVolumeIndexPage({ params }: PageProps) {
    const { page } = await params;
    const pageNum = parseInt(page, 10);

    if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > 100) {
        notFound();
    }

    const [approxTotal, items] = await Promise.all([
        getCachedTotalPublishedEstimate(),
        getCachedArticlesVolume(pageNum),
    ]);

    if (!items || items.length === 0) {
        notFound();
    }

    const totalVolumes = Math.max(pageNum, Math.ceil(approxTotal / CHUNK_SIZE));
    const canonicalUrl = `https://www.gainable.fr/articles/index/${pageNum}`;

    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "Accueil", item: "https://www.gainable.fr" },
            { "@type": "ListItem", position: 2, name: "Articles & Conseils", item: "https://www.gainable.fr/articles" },
            { "@type": "ListItem", position: 3, name: `Index Technique — Volume ${pageNum}`, item: canonicalUrl },
        ],
    };

    return (
        <div className="bg-slate-50 min-h-screen pb-20">
            <JsonLd data={breadcrumbSchema} />

            {/* HERO */}
            <div className="bg-[#1F2D3D] text-white py-14 px-6">
                <div className="max-w-6xl mx-auto space-y-4">
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                        <Link href="/" className="hover:text-[#D59B2B] transition-colors">Accueil</Link>
                        <span>/</span>
                        <Link href="/articles" className="hover:text-[#D59B2B] transition-colors">Articles & Conseils</Link>
                        <span>/</span>
                        <span className="text-[#D59B2B] font-semibold">Volume {pageNum}</span>
                    </div>
                    <div className="inline-flex items-center gap-2 bg-[#D59B2B]/20 border border-[#D59B2B]/30 rounded-full px-4 py-1.5 text-xs font-semibold text-[#D59B2B]">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Bibliothèque Technique Nationale CVC — Volume {pageNum} / {totalVolumes}</span>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                        Index des Guides & Études Climatisation Gainable — Volume {pageNum}
                    </h1>
                    <p className="text-slate-300 text-base max-w-3xl">
                        Consultez les {items.length.toLocaleString("fr-FR")} dossiers techniques locaux de ce volume : prix de pose au m², dimensionnement aéraulique, pompes à chaleur réversibles RGE, études thermiques RE2020 et diagnostics DPE par commune.
                    </p>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 mt-10 space-y-10">
                {/* PREV / NEXT NAVIGATION */}
                <div className="flex items-center justify-between flex-wrap gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                    <Link
                        href="/articles"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#D59B2B] transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" /> Retour aux articles à la une
                    </Link>
                    <div className="flex items-center gap-3">
                        {pageNum > 1 && (
                            <Link
                                href={`/articles/index/${pageNum - 1}`}
                                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:border-[#D59B2B] hover:text-[#D59B2B] transition-all"
                            >
                                ← Volume {pageNum - 1}
                            </Link>
                        )}
                        {pageNum < totalVolumes && (
                            <Link
                                href={`/articles/index/${pageNum + 1}`}
                                className="px-4 py-2 rounded-xl bg-[#1F2D3D] text-white text-sm font-semibold hover:bg-[#2c3e50] transition-all inline-flex items-center gap-1.5"
                            >
                                Volume {pageNum + 1} <ArrowRight className="w-4 h-4" />
                            </Link>
                        )}
                    </div>
                </div>

                {/* DIRECT HTML LINKS GRID (1,000 ARTICLES) */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-100">
                    <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
                        {items.map((art) => (
                            <li key={`${art.expertSlug}-${art.slug}`} className="border-b border-slate-100 pb-2.5">
                                <Link
                                    href={`/entreprise/${art.expertSlug}/articles/${art.slug}`}
                                    className="group block"
                                >
                                    {art.city && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#D59B2B]">
                                            <MapPin className="w-3 h-3" />
                                            {art.city}
                                        </span>
                                    )}
                                    <span className="block text-sm font-medium text-[#1F2D3D] group-hover:text-[#D59B2B] transition-colors line-clamp-2">
                                        {art.title}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ALL VOLUMES CROSS-LINKS (2-CLICK ACCESS TO ALL 56,000+ ARTICLES) */}
                <nav aria-label="Volumes du catalogue d'articles" className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                    <h2 className="text-base font-bold text-[#1F2D3D] mb-4">
                        Parcourir tous les volumes de la bibliothèque technique ({totalVolumes} volumes)
                    </h2>
                    <div className="flex flex-wrap gap-2">
                        {Array.from({ length: totalVolumes }, (_, idx) => {
                            const v = idx + 1;
                            const active = v === pageNum;
                            return (
                                <Link
                                    key={v}
                                    href={`/articles/index/${v}`}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                                        active
                                            ? "bg-[#D59B2B] text-white border-[#D59B2B]"
                                            : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#D59B2B] hover:text-[#D59B2B]"
                                    }`}
                                >
                                    Vol. {v}
                                </Link>
                            );
                        })}
                    </div>
                </nav>
            </div>
        </div>
    );
}
