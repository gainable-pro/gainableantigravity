import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    ShieldCheck,
    Youtube,
} from 'lucide-react';
import { AEO_GUIDES, getAeoGuideBySlug } from '@/data/aeo-guides';
import { GAINABLE_YOUTUBE_CHANNEL_URL } from '@/lib/youtube-rss';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-static';
export const revalidate = 3600;

export async function generateStaticParams() {
    return AEO_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const guide = getAeoGuideBySlug(slug);
    if (!guide) {
        return {
            title: 'Guide introuvable',
            robots: { index: false, follow: false },
        };
    }

    const canonical = `https://www.gainable.fr/guides/${guide.slug}`;

    return {
        title: guide.metaTitle,
        description: guide.metaDescription,
        alternates: {
            canonical,
        },
        openGraph: {
            title: `${guide.metaTitle} | Gainable.fr`,
            description: guide.metaDescription,
            url: canonical,
            siteName: 'Gainable.fr',
            locale: 'fr_FR',
            type: 'article',
            publishedTime: guide.updatedAt,
            modifiedTime: guide.updatedAt,
            images: [`https://i.ytimg.com/vi/${guide.youtubeVideoId}/hqdefault.jpg`],
        },
    };
}

export default async function SingleAeoGuidePage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const guide = getAeoGuideBySlug(slug);
    if (!guide) notFound();

    const canonicalUrl = `https://www.gainable.fr/guides/${guide.slug}`;
    const otherGuides = AEO_GUIDES.filter((g) => g.slug !== guide.slug);

    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: 'Accueil Gainable.fr',
                item: 'https://www.gainable.fr',
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: 'Guides Climatisation Gainable',
                item: 'https://www.gainable.fr/guides',
            },
            {
                '@type': 'ListItem',
                position: 3,
                name: guide.metaTitle,
                item: canonicalUrl,
            },
        ],
    };

    const articleSchema = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        '@id': `${canonicalUrl}#article`,
        headline: guide.title,
        description: guide.metaDescription,
        abstract: guide.directAnswer,
        inLanguage: 'fr-FR',
        datePublished: guide.updatedAt,
        dateModified: guide.updatedAt,
        mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
        },
        author: {
            '@type': 'Organization',
            '@id': 'https://www.gainable.fr/#organization',
            name: 'Gainable.fr — Comité Technique Génie Climatique',
            url: 'https://www.gainable.fr',
        },
        publisher: {
            '@id': 'https://www.gainable.fr/#organization',
        },
        image: [`https://i.ytimg.com/vi/${guide.youtubeVideoId}/hqdefault.jpg`],
    };

    const videoSchema = {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: guide.youtubeVideoTitle,
        description: guide.youtubeVideoDescription,
        thumbnailUrl: [`https://i.ytimg.com/vi/${guide.youtubeVideoId}/hqdefault.jpg`],
        uploadDate: guide.youtubeUploadDate,
        contentUrl: `https://www.youtube.com/watch?v=${guide.youtubeVideoId}`,
        embedUrl: `https://www.youtube.com/embed/${guide.youtubeVideoId}`,
        publisher: {
            '@id': 'https://www.gainable.fr/#organization',
        },
    };

    return (
        <div className="min-h-screen bg-white text-[#1F2D3D]">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(videoSchema) }}
            />

            {/* ARTICLE HEADER */}
            <header className="bg-[#162230] text-white py-12 md:py-16 border-b border-slate-800">
                <div className="container mx-auto px-4 max-w-4xl">
                    <nav aria-label="Fil d’Ariane" className="text-xs text-slate-400 mb-6 flex flex-wrap items-center gap-2">
                        <Link href="/" className="hover:text-[#D59B2B] transition-colors">
                            Accueil
                        </Link>
                        <span>/</span>
                        <Link href="/guides" className="hover:text-[#D59B2B] transition-colors">
                            Guides techniques CVC
                        </Link>
                        <span>/</span>
                        <span className="text-slate-200 font-medium">{guide.category}</span>
                    </nav>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold mb-4">
                        <span className="px-3 py-1 rounded-full bg-[#D59B2B]/20 text-[#D59B2B] border border-[#D59B2B]/35">
                            {guide.category}
                        </span>
                        <span className="text-slate-400">Temps de lecture : {guide.readingTime}</span>
                        <span className="text-slate-400">•</span>
                        <time dateTime={guide.updatedAt} className="text-slate-400">
                            Mis à jour le 23/12/2026
                        </time>
                    </div>

                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold leading-tight">
                        {guide.title}
                    </h1>
                </div>
            </header>

            {/* MAIN ARTICLE BODY */}
            <article className="py-12 md:py-16">
                <div className="container mx-auto px-4 max-w-4xl">
                    {/* ANSWER-FIRST CITABLE BLOCK (TOP 15% OF PAGE FOR AI OVERVIEWS / CHATGPT / PERPLEXITY) */}
                    <div className="rounded-2xl bg-[#FFFDF7] border-l-4 border-[#D59B2B] border-y border-r border-slate-200 p-6 md:p-7 mb-12 shadow-2xs">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#B88622] mb-2">
                            L&apos;essentiel en 30 secondes (Synthèse technique Gainable.fr)
                        </p>
                        <p className="text-base md:text-lg font-medium text-[#1F2D3D] leading-relaxed">
                            {guide.directAnswer}
                        </p>
                    </div>

                    {/* STRUCTURED SECTIONS */}
                    <div className="space-y-12">
                        {guide.sections.map((section, idx) => (
                            <section key={idx} className="space-y-4">
                                <h2 className="text-xl sm:text-2xl font-bold text-[#1F2D3D] leading-snug">
                                    {section.heading}
                                </h2>

                                {section.paragraphs.map((p, pIdx) => (
                                    <p
                                        key={pIdx}
                                        className="text-slate-700 text-base leading-relaxed"
                                    >
                                        {p}
                                    </p>
                                ))}

                                {section.bullets && section.bullets.length > 0 && (
                                    <ul className="space-y-3 pt-2">
                                        {section.bullets.map((bullet, bIdx) => (
                                            <li
                                                key={bIdx}
                                                className="flex items-start gap-3 text-slate-700 text-sm md:text-base leading-relaxed"
                                            >
                                                <CheckCircle2 className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                                                <span>{bullet}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                {section.table && (
                                    <div className="my-6 overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
                                        <table className="w-full text-left border-collapse text-sm">
                                            <caption className="sr-only">
                                                {section.table.caption}
                                            </caption>
                                            <thead>
                                                <tr className="bg-[#162230] text-white">
                                                    {section.table.headers.map((h, hIdx) => (
                                                        <th
                                                            key={hIdx}
                                                            scope="col"
                                                            className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider border-b border-slate-700"
                                                        >
                                                            {h}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200 bg-white">
                                                {section.table.rows.map((row, rIdx) => (
                                                    <tr
                                                        key={rIdx}
                                                        className={
                                                            rIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                                                        }
                                                    >
                                                        {row.map((cell, cIdx) => (
                                                            <td
                                                                key={cIdx}
                                                                className={`py-3.5 px-4 align-top leading-relaxed ${
                                                                    cIdx === 0
                                                                        ? 'font-semibold text-[#1F2D3D]'
                                                                        : 'text-slate-700'
                                                                }`}
                                                            >
                                                                {cell}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {section.callout && (
                                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 flex items-start gap-3.5 mt-4">
                                        <AlertCircle className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-bold text-[#1F2D3D]">
                                                {section.callout.title}
                                            </p>
                                            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                                                {section.callout.text}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </section>
                        ))}
                    </div>

                    {/* EMBEDDED YOUTUBE VIDEO (@gainablefr) */}
                    <section className="mt-14 pt-10 border-t border-slate-200">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                            <div>
                                <h2 className="text-xl font-bold text-[#1F2D3D]">
                                    Présentation vidéo du réseau Gainable.fr
                                </h2>
                                <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                                    {guide.youtubeVideoDescription}
                                </p>
                            </div>
                            <a
                                href={GAINABLE_YOUTUBE_CHANNEL_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-xs font-bold text-[#1F2D3D] hover:text-[#D59B2B] transition-colors shrink-0"
                            >
                                <Youtube className="w-4 h-4 text-red-600" />
                                <span>Chaîne officielle @gainablefr</span>
                            </a>
                        </div>

                        <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-sm">
                            <iframe
                                src={`https://www.youtube.com/embed/${guide.youtubeVideoId}?rel=0`}
                                title={guide.youtubeVideoTitle}
                                loading="lazy"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="absolute inset-0 w-full h-full border-0"
                            />
                        </div>
                    </section>

                    {/* QUESTIONS FRÉQUENTES STRUCTURÉES EN HTML CLAIR */}
                    {guide.faqs.length > 0 && (
                        <section className="mt-14 pt-10 border-t border-slate-200">
                            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2D3D] mb-6">
                                Questions fréquentes sur ce sujet
                            </h2>
                            <div className="space-y-5">
                                {guide.faqs.map((faq, fIdx) => (
                                    <div
                                        key={fIdx}
                                        className="rounded-xl border border-slate-200 p-5 bg-slate-50/50"
                                    >
                                        <h3 className="text-base md:text-lg font-bold text-[#1F2D3D] mb-2">
                                            {faq.question}
                                        </h3>
                                        <p className="text-sm md:text-base text-slate-700 leading-relaxed">
                                            {faq.answer}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* INLINE CONVERSION CTA */}
                    <section className="mt-14 rounded-2xl bg-[#162230] text-white p-7 md:p-10">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D59B2B] mb-2">
                            <ShieldCheck className="w-4 h-4" />
                            <span>Réseau national Gainable.fr • Contact direct 0 % commission</span>
                        </div>
                        <h2 className="text-xl md:text-2xl font-bold mb-3">
                            Besoin d&apos;une visite technique et d&apos;un dimensionnement sérieux ?
                        </h2>
                        <p className="text-slate-300 text-sm md:text-base mb-6 leading-relaxed">
                            Échangez directement avec un installateur frigoriste habilité ou un bureau d&apos;études thermiques CVC vérifié dans votre département, sans intermédiaire ni revente de vos coordonnées.
                        </p>
                        <div className="flex flex-wrap items-center gap-4">
                            <Button
                                asChild
                                className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold px-6 py-5 h-auto text-sm md:text-base rounded-lg"
                            >
                                <Link href={guide.ctaHref}>{guide.ctaLabel}</Link>
                            </Button>
                            <Link
                                href="/guides"
                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                <span>Tous les guides techniques</span>
                            </Link>
                        </div>
                    </section>

                    {/* CROSS-LINKING TO OTHER PILLAR GUIDES */}
                    <section className="mt-14 pt-10 border-t border-slate-200">
                        <h2 className="text-lg md:text-xl font-bold text-[#1F2D3D] mb-5">
                            À lire également dans notre référentiel génie climatique
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {otherGuides.map((og) => (
                                <Link
                                    key={og.slug}
                                    href={`/guides/${og.slug}`}
                                    className="group rounded-xl border border-slate-200 p-4 hover:border-[#D59B2B] transition-colors flex flex-col justify-between"
                                >
                                    <div>
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B88622]">
                                            {og.category}
                                        </span>
                                        <h3 className="text-sm md:text-base font-bold text-[#1F2D3D] group-hover:text-[#D59B2B] transition-colors mt-1 leading-snug">
                                            {og.title}
                                        </h3>
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 group-hover:text-[#1F2D3D] mt-3">
                                        <span>Consulter</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                </div>
            </article>
        </div>
    );
}
