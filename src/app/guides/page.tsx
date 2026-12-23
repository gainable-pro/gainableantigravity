import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, PlayCircle, ShieldCheck, Youtube } from 'lucide-react';
import { AEO_GUIDES } from '@/data/aeo-guides';
import {
    GAINABLE_YOUTUBE_CHANNEL_URL,
    getGainableFrenchYoutubeVideos,
} from '@/lib/youtube-rss';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-static';
export const revalidate = 3600;

export const metadata: Metadata = {
    title: 'Guides Climatisation Gainable : Budget, Dimensionnement & Régulation',
    description:
        'Guides techniques nationaux rédigés pour comprendre la climatisation gainable en France : fourchettes de budget, comparatif multi-split, régulation Airzone, étude thermique et vérification des artisans.',
    alternates: {
        canonical: 'https://www.gainable.fr/guides',
    },
    openGraph: {
        title: 'Guides Climatisation Gainable & Génie Climatique | Gainable.fr',
        description:
            'Fourchettes de budget, dimensionnement aéraulique, régulation multizone Airzone et obligations légales des installateurs CVC en France.',
        url: 'https://www.gainable.fr/guides',
        siteName: 'Gainable.fr',
        locale: 'fr_FR',
        type: 'website',
    },
};

export default async function GuidesHubPage() {
    const videos = await getGainableFrenchYoutubeVideos();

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
        ],
    };

    const collectionSchema = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': 'https://www.gainable.fr/guides#collection',
        name: 'Guides Techniques Nationaux Climatisation Gainable & CVC — Gainable.fr',
        description:
            'Référentiel technique national sur la climatisation gainable réversible, le dimensionnement thermique, la régulation multizone et le choix d’un frigoriste certifié en France.',
        url: 'https://www.gainable.fr/guides',
        isPartOf: { '@id': 'https://www.gainable.fr/#website' },
        about: { '@id': 'https://www.gainable.fr/#organization' },
        mainEntity: {
            '@type': 'ItemList',
            numberOfItems: AEO_GUIDES.length,
            itemListElement: AEO_GUIDES.map((g, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                url: `https://www.gainable.fr/guides/${g.slug}`,
                name: g.title,
            })),
        },
    };

    const videoSchemas = videos.slice(0, 4).map((v) => ({
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: v.title,
        description: v.description || v.title,
        thumbnailUrl: [v.thumbnailUrl],
        uploadDate: v.publishedAt,
        contentUrl: v.watchUrl,
        embedUrl: v.embedUrl,
        publisher: {
            '@id': 'https://www.gainable.fr/#organization',
        },
    }));

    return (
        <div className="min-h-screen bg-white text-[#1F2D3D]">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
            />
            {videoSchemas.map((vs, idx) => (
                <script
                    key={idx}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(vs) }}
                />
            ))}

            {/* HERO */}
            <section className="bg-[#162230] text-white py-14 md:py-20 border-b border-slate-800">
                <div className="container mx-auto px-4 max-w-5xl">
                    <nav aria-label="Fil d’Ariane" className="text-xs text-slate-400 mb-6 flex items-center gap-2">
                        <Link href="/" className="hover:text-[#D59B2B] transition-colors">
                            Accueil
                        </Link>
                        <span>/</span>
                        <span className="text-slate-200 font-medium">Guides techniques CVC</span>
                    </nav>

                    <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#D59B2B]/15 border border-[#D59B2B]/35 text-[#D59B2B] text-xs font-semibold uppercase tracking-wider mb-5">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Référentiel National Génie Climatique</span>
                    </div>

                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight mb-5">
                        Guides Climatisation Gainable : Budget, Dimensionnement &amp; Choix d&apos;un Expert
                    </h1>

                    <p className="text-slate-300 text-base md:text-lg leading-relaxed max-w-3xl">
                        Une installation de climatisation gainable réussie repose sur une étude thermique rigoureuse sur place, un réseau aéraulique silencieux et un professionnel titulaire de l&apos;attestation de capacité aux fluides frigorigènes. Retrouvez nos dossiers techniques sans discours commercial trompeur ni tarifs d&apos;appel irréalistes.
                    </p>
                </div>
            </section>

            {/* 5 GUIDES PILIERS */}
            <section className="py-14 md:py-20 bg-slate-50 border-b border-slate-200/80">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="mb-10">
                        <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D]">
                            Les 5 dossiers essentiels avant de lancer votre projet
                        </h2>
                        <p className="text-slate-600 text-sm md:text-base mt-2">
                            Chaque guide synthétise les critères techniques réels utilisés par les frigoristes et bureaux d&apos;études CVC partout en France.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                        {AEO_GUIDES.map((guide) => (
                            <article
                                key={guide.slug}
                                className="bg-white rounded-2xl border border-slate-200/90 p-6 md:p-8 shadow-xs hover:border-[#D59B2B]/60 transition-all"
                            >
                                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold mb-3">
                                    <span className="px-3 py-1 rounded-full bg-[#FFF8ED] text-[#B88622] border border-[#D59B2B]/30">
                                        {guide.category}
                                    </span>
                                    <span className="text-slate-400">Lecture {guide.readingTime}</span>
                                </div>

                                <h3 className="text-xl md:text-2xl font-bold text-[#1F2D3D] mb-3 leading-snug">
                                    <Link
                                        href={`/guides/${guide.slug}`}
                                        className="hover:text-[#D59B2B] transition-colors"
                                    >
                                        {guide.title}
                                    </Link>
                                </h3>

                                <p className="text-slate-600 text-sm md:text-[15px] leading-relaxed mb-5">
                                    {guide.directAnswer}
                                </p>

                                <Link
                                    href={`/guides/${guide.slug}`}
                                    className="inline-flex items-center gap-2 text-sm font-bold text-[#1F2D3D] hover:text-[#D59B2B] transition-colors"
                                >
                                    <span>Lire le dossier complet</span>
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* VIDÉOS OFFICIELLES YOUTUBE SYNCHRONISÉES AUTOMATIQUEMENT */}
            <section className="py-14 md:py-20 bg-white border-b border-slate-100">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
                        <div>
                            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D59B2B] mb-2">
                                <PlayCircle className="w-4 h-4" />
                                <span>Chaîne officielle @gainablefr</span>
                            </div>
                            <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D]">
                                Présentations &amp; Décryptages Vidéo
                            </h2>
                            <p className="text-slate-600 text-sm md:text-base mt-1">
                                Synchronisé automatiquement avec la chaîne YouTube officielle de Gainable.fr.
                            </p>
                        </div>

                        <a
                            href={GAINABLE_YOUTUBE_CHANNEL_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#1F2D3D] hover:border-[#D59B2B] hover:text-[#D59B2B] transition-colors shrink-0"
                        >
                            <Youtube className="w-4 h-4 text-red-600" />
                            <span>Voir la chaîne YouTube @gainablefr</span>
                        </a>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {videos.slice(0, 4).map((video) => (
                            <div
                                key={video.videoId}
                                className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
                            >
                                <div className="relative w-full aspect-video bg-slate-900">
                                    <iframe
                                        src={`${video.embedUrl}?rel=0`}
                                        title={video.title}
                                        loading="lazy"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                        className="absolute inset-0 w-full h-full border-0"
                                    />
                                </div>
                                <div className="p-5 flex-1 flex flex-col justify-between">
                                    <div>
                                        <h3 className="text-base md:text-lg font-bold text-[#1F2D3D] leading-snug mb-2">
                                            {video.title}
                                        </h3>
                                        {video.description && (
                                            <p className="text-xs md:text-sm text-slate-600 line-clamp-3">
                                                {video.description}
                                            </p>
                                        )}
                                    </div>
                                    <a
                                        href={video.watchUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B88622] hover:underline mt-4"
                                    >
                                        <span>Regarder sur YouTube</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA ANNUAIRE NATIONAL */}
            <section className="py-14 md:py-16 bg-[#162230] text-white">
                <div className="container mx-auto px-4 max-w-4xl text-center">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D59B2B] mb-3">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Mise en relation directe partout en France • 0 % de commission</span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold mb-4">
                        Prêt à faire étudier votre projet sur place par un professionnel vérifié ?
                    </h2>
                    <p className="text-slate-300 text-sm md:text-base mb-8 max-w-2xl mx-auto">
                        Consultez les profils des installateurs frigoristes, bureaux d&apos;études thermiques CVC et diagnostiqueurs immobiliers certifiés près de chez vous.
                    </p>
                    <div className="flex flex-wrap justify-center gap-4">
                        <Button asChild className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold px-7 py-6 h-auto text-base rounded-lg">
                            <Link href="/trouver-installateur">Trouver un installateur vérifié</Link>
                        </Button>
                        <Button asChild variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 font-semibold px-7 py-6 h-auto text-base rounded-lg">
                            <Link href="/bureau-etude">Contacter un bureau d&apos;études CVC</Link>
                        </Button>
                    </div>
                    <div className="mt-8 flex flex-wrap justify-center gap-6 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-[#D59B2B]" /> SIRET &amp; Décennale CVC contrôlés
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-[#D59B2B]" /> Attestation fluides frigorigènes
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-[#D59B2B]" /> Aucune revente de leads à la chaîne
                        </span>
                    </div>
                </div>
            </section>
        </div>
    );
}
