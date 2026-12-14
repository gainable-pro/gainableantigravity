import { notFound } from "next/navigation";
import Image from "next/image";
import { ShareButtons } from "@/components/features/articles/share-buttons";
import Link from "next/link";
import { prisma, withDbRetry } from "@/lib/prisma";
import { Metadata } from "next";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { MapPin, ArrowRight, User, HelpCircle, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InternationalLeadForm } from "@/components/features/contact/forms/international-form";
import { getLocalSEOContext } from "@/lib/local-seo-engine";
import { sanitizeArticleHtml } from "@/lib/sanitize-html";
import { ThermalCalculator } from "@/components/features/articles/thermal-calculator";
import { InternalLinking } from "@/components/features/seo/internal-linking";
import { cache } from "react";
import { unstable_cache } from "next/cache";

const SYSTEM_EXPERT_SLUGS = new Set(["gainable-fr", "redaction-gainable", "bureau-etude-gainable"]);

export const dynamic = 'force-dynamic';

interface PageProps {
    params: Promise<{
        slug: string; // Expert slug
        articleSlug: string; // Article slug
    }>;
}

const fetchArticleFromDbCached = unstable_cache(
    async (slug: string, articleSlug: string) => {
        return await withDbRetry(async () => {
            const expert = await prisma.expert.findUnique({
                where: { slug },
                select: {
                    id: true,
                    nom_entreprise: true,
                    slug: true,
                    ville: true,
                    pays: true,
                    code_postal: true,
                    lat: true,
                    lng: true,
                    logo_url: true,
                    site_web: true,
                    telephone: true,
                    user: { select: { email: true } },
                    expert_type: true
                }
            });

            if (!expert) return null;

            const article = await prisma.article.findUnique({
                where: {
                    expertId_slug: {
                        expertId: expert.id,
                        slug: articleSlug
                    }
                },
            });

            if (!article || article.status !== 'PUBLISHED') return null;

            const isSystemAccount = SYSTEM_EXPERT_SLUGS.has(expert.slug) || expert.slug.includes('redaction');
            let otherArticles: any[] = [];
            if (!isSystemAccount) {
                otherArticles = await prisma.article.findMany({
                    where: {
                        expertId: expert.id,
                        status: 'PUBLISHED',
                        slug: { not: articleSlug }
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 6,
                    select: {
                        slug: true,
                        title: true,
                        targetCity: true,
                        mainImage: true,
                        publishedAt: true,
                        createdAt: true
                    }
                });
            } else {
                // Uses @@unique([expertId, slug]) B-tree index range seek in <0.2ms (0 seq scan)
                // Creates a complete circular internal link mesh across all 56,000+ articles
                const nextNeighbors = await prisma.article.findMany({
                    where: {
                        expertId: expert.id,
                        slug: { gt: articleSlug },
                        status: 'PUBLISHED',
                    },
                    orderBy: { slug: 'asc' },
                    take: 6,
                    select: {
                        slug: true,
                        title: true,
                        targetCity: true,
                        mainImage: true,
                        publishedAt: true,
                        createdAt: true,
                    },
                });
                if (nextNeighbors.length < 6) {
                    const wrapNeighbors = await prisma.article.findMany({
                        where: {
                            expertId: expert.id,
                            slug: { gt: '', lt: articleSlug },
                            status: 'PUBLISHED',
                        },
                        orderBy: { slug: 'asc' },
                        take: 6 - nextNeighbors.length,
                        select: {
                            slug: true,
                            title: true,
                            targetCity: true,
                            mainImage: true,
                            publishedAt: true,
                            createdAt: true,
                        },
                    });
                    otherArticles = [...nextNeighbors, ...wrapNeighbors];
                } else {
                    otherArticles = nextNeighbors;
                }
            }

            return { expert, article, otherArticles };
        });
    },
    ["public-article-detail-v3"],
    { revalidate: 3600 }
);

const getArticleData = cache(async (slug: string, articleSlug: string) => {
    if (!slug || !articleSlug) return null;
    const data = await fetchArticleFromDbCached(slug, articleSlug);
    if (!data) return null;
    // Restore Date instances after unstable_cache JSON serialization
    return {
        ...data,
        article: {
            ...data.article,
            publishedAt: data.article.publishedAt ? new Date(data.article.publishedAt) : null,
            createdAt: data.article.createdAt ? new Date(data.article.createdAt) : new Date(),
            updatedAt: data.article.updatedAt ? new Date(data.article.updatedAt) : new Date(),
        },
        otherArticles: (data.otherArticles || []).map((a: any) => ({
            ...a,
            publishedAt: a.publishedAt ? new Date(a.publishedAt) : null,
            createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
        })),
    };
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug, articleSlug } = await params;
    const canonical = `https://www.gainable.fr/entreprise/${slug}/articles/${articleSlug}`;
    const data = await getArticleData(slug, articleSlug);
    if (!data) {
        return {
            title: "Article introuvable | Gainable.fr",
            alternates: { canonical }
        };
    }

    const { article, expert } = data;
    const city = article.targetCity || expert.ville || "";

    // Generate Dynamic and GEO-optimized Meta Title & Description with strong Acquisition intent
    let metaTitle = article.title;
    
    // Ensure acquisition & local artisan keywords are present in Meta Title
    const hasAcquisition = /installateur|artisan|devis|entreprise|société/i.test(metaTitle);
    const hasCity = city ? new RegExp(city, 'i').test(metaTitle) : true;

    if (city && (!hasAcquisition || !hasCity)) {
        if (!hasAcquisition && !hasCity) {
            metaTitle = `Trouver un Installateur de Climatisation à ${city} : Devis & ${article.title}`;
        } else if (!hasAcquisition) {
            metaTitle = `Installateur Climatisation - ${article.title}`;
        } else if (!hasCity) {
            metaTitle = `${article.title} à ${city}`;
        }
    }
    
    // Add company name suffix
    metaTitle = `${metaTitle} - ${expert.nom_entreprise}`;

    let metaDesc = article.metaDesc || article.introduction?.slice(0, 160) || "Trouvez un installateur certifié RGE de climatisation gainable et pompe à chaleur au meilleur tarif.";
    
    // Enhance description for Local SEO & Artisan Acquisition
    if (city) {
        const hasAcquisitionDesc = /installateur|artisan|devis|rge|expert/i.test(metaDesc);
        if (!hasAcquisitionDesc) {
            metaDesc = `Trouvez un installateur certifié RGE à ${city}. Devis gratuit & étude thermique sur-mesure. ${metaDesc}`.slice(0, 160);
        }
    }

    return {
        title: metaTitle,
        description: metaDesc,
        robots: {
            index: true,
            follow: true,
        },
        alternates: {
            canonical: `https://www.gainable.fr/entreprise/${slug}/articles/${articleSlug}`,
        },
        openGraph: {
            title: metaTitle,
            description: metaDesc,
            images: article.mainImage 
                ? [{ 
                    url: article.mainImage.startsWith('http') 
                        ? article.mainImage 
                        : `https://www.gainable.fr${article.mainImage.startsWith('/') ? '' : '/'}${article.mainImage}`, 
                    alt: article.altText || article.title 
                  }] 
                : [{ url: 'https://www.gainable.fr/assets/logo-share.png' }],
            type: 'article',
            authors: [expert.nom_entreprise],
            publishedTime: article.publishedAt?.toISOString(),
        },
        other: {
            ...(expert.lat && expert.lng ? {
                "geo.position": `${expert.lat};${expert.lng}`,
                "ICBM": `${expert.lat}, ${expert.lng}`
            } : {}),
            "geo.placename": city,
            "geo.region": expert.pays ? `${expert.pays}` : "FR",
        }
    };
}

export default async function PublicArticlePage({ params }: PageProps) {
    const { slug, articleSlug } = await params;
    const data = await getArticleData(slug, articleSlug);

    if (!data) {
        notFound();
    }

    const { expert, article, otherArticles } = data;

    let articleContent = article.content || "";
    if (article.targetCity) {
        // Strip out the hardcoded Spintax HTML button so we can render the dynamic React form instead
        articleContent = articleContent.replace(/<div class="mt-12 p-8 bg-slate-900 text-white rounded-2xl text-center shadow-lg hover:shadow-2xl transition-all">[\s\S]*?<\/div>/, '');
    }

    // Resolve Content Blocks (New System)
    let blocks: any[] = [];
    try {
        const jsonContent = typeof article.jsonContent === 'string'
            ? JSON.parse(article.jsonContent)
            : article.jsonContent;
        blocks = (jsonContent as any)?.blocks || [];
    } catch (e) {
        console.error("Error parsing jsonContent", e);
    }

    const hasBlocks = Array.isArray(blocks) && blocks.length > 0;

    // Group Blocks for Zig-Zag Layout
    const groupedSections: any[] = [];

    // Helper for Legacy HTML Parsing
    const extractImageFromHtml = (html: string) => {
        let image = null;
        let alt = null;
        let cleanHtml = html;
        const imgMatch = html.match(/<img[^>]+src="([^">]+)"[^>]*>/i);
        if (imgMatch) {
            image = imgMatch[1];
            const altMatch = imgMatch[0].match(/alt="([^">]+)"/i);
            if (altMatch) alt = altMatch[1];
            // Remove figure wrapper if exists (using [\s\S] instead of s flag for compatibility)
            cleanHtml = html.replace(/<figure[^>]*>[\s\S]*?<img[^>]*>[\s\S]*?<\/figure>/i, "");
            if (cleanHtml.length === html.length) {
                // Fallback: Remove just the img tag
                cleanHtml = html.replace(/<img[^>]*>/i, "");
            }
        }
        return { image, alt, cleanHtml };
    };

    if (hasBlocks) {
        let currentSection: any = null;
        blocks.forEach((block: any) => {
            if (block.type === 'h2') {
                currentSection = { type: 'section', title: block.value, content: [], image: null, alt: null };
                groupedSections.push(currentSection);
            } else if (block.type === 'image') {
                if (currentSection) {
                    currentSection.image = block.value;
                    currentSection.alt = block.alt;
                } else {
                    currentSection = { type: 'section', content: [], image: block.value, alt: block.alt };
                    groupedSections.push(currentSection);
                }
            } else if (block.type === 'video') {
                groupedSections.push({ type: 'video', value: block.value });
                currentSection = null;
            } else if (block.type === 'text' || block.type === 'h3') {
                if (!currentSection) {
                    currentSection = { type: 'section', content: [] };
                    groupedSections.push(currentSection);
                }
                currentSection.content.push(block);
            }
        });
    } else if (articleContent) {
        // Fallback: Parse Legacy HTML to Zig-Zag Sections
        const parts = articleContent.split(/<h2.*?>/i);
        parts.forEach((part: string, index: number) => {
            if (index === 0) {
                // Introduction (text before first H2)
                if (part.trim()) {
                    const { image, alt, cleanHtml } = extractImageFromHtml(part);
                    groupedSections.push({
                        type: 'section',
                        content: [{ type: 'html', value: cleanHtml }],
                        image,
                        alt
                    });
                }
            } else {
                // "Title</h2> Content..."
                const closeIdx = part.indexOf('</h2>');
                if (closeIdx !== -1) {
                    const title = part.substring(0, closeIdx).replace(/<\/?[^>]+(>|$)/g, ""); // strip tags
                    const body = part.substring(closeIdx + 5);
                    const { image, alt, cleanHtml } = extractImageFromHtml(body);
                    groupedSections.push({
                        type: 'section',
                        title: title,
                        content: [{ type: 'html', value: cleanHtml }],
                        image,
                        alt
                    });
                }
            }
        });
    }

    console.log("--- DEBUG ARTICLE RENDER ---");
    console.log("Title:", article.title);
    console.log("Has Blocks:", hasBlocks);
    console.log("Blocks Count:", blocks?.length);
    console.log("Raw JSON:", JSON.stringify(article.jsonContent));
    console.log("----------------------------");

    // Structured Data (Schema.org)
    const targetCity = article.targetCity || expert.ville;
    
    // Dynamic FAQs for GEO / AI Overview
    const rawFaqs = (article.faq as any[]) || [];
    const defaultFaqs = targetCity ? [
        {
            question: `Quelles sont les normes RE2020 pour l'installation de climatisation à ${targetCity} ?`,
            response: `À ${targetCity}, l'installation d'une climatisation réversible ou d'un système gainable doit respecter l'indice de confort d'été (DH) et privilégier les équipements à haute efficacité énergétique décarbonée conformément à la réglementation thermique RE2020.`
        },
        {
            question: `Quelles sont les aides financières disponibles à ${targetCity} pour la pompe à chaleur gainable ?`,
            response: `Les résidents de ${targetCity} peuvent bénéficier de MaPrimeRénov', de la prime CEE (Certificats d'Économies d'Énergie) ainsi que du prêt à taux zéro pour le remplacement d'un ancien chauffage par un système réversible performant.`
        },
        {
            question: `Comment dimensionner une climatisation gainable à ${targetCity} ?`,
            response: `Le dimensionnement nécessite une étude thermique préalable prenant en compte l'altitude, l'orientation du logement et l'isolation spécifique aux normes thermiques en vigueur à ${targetCity}.`
        }
    ] : [];

    const effectiveFaqs = rawFaqs.length > 0 ? rawFaqs : defaultFaqs;

    const faqSchema = effectiveFaqs.length > 0 ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": effectiveFaqs.map(f => ({
            "@type": "Question",
            "name": f.question || f.q,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": f.response || f.r
            }
        }))
    } : null;

    const jsonLd: any = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": article.title,
        "image": article.mainImage ? {
            "@type": "ImageObject",
            "url": article.mainImage.startsWith('http') ? article.mainImage : `https://www.gainable.fr${article.mainImage.startsWith('/') ? '' : '/'}${article.mainImage}`,
            "caption": article.altText || `${article.title} - Climatisation Gainable & RGE ${targetCity}`
        } : {
            "@type": "ImageObject",
            "url": "https://www.gainable.fr/assets/logo-share.png",
            "caption": "Gainable.fr - Réseau National Climatisation & Pompes à Chaleur"
        },
        "datePublished": article.publishedAt?.toISOString() || article.createdAt?.toISOString(),
        "dateModified": article.updatedAt?.toISOString() || article.createdAt?.toISOString() || new Date().toISOString(),
        "author": [{
            "@type": "Organization",
            "name": expert.nom_entreprise,
            "url": `https://www.gainable.fr/pro/${expert.slug}`
        }],
        "publisher": {
            "@type": "Organization",
            "name": "Gainable.fr",
            "logo": {
                "@type": "ImageObject",
                "url": "https://www.gainable.fr/gainable-fr-logo-officiel-climatisation.png"
            }
        },
        "description": article.metaDesc || article.introduction,
        "articleBody": hasBlocks ? blocks.map(b => b.value).join(' ') : articleContent
    };

    if (targetCity) {
        jsonLd.contentLocation = {
            "@type": "Place",
            "name": targetCity,
            "address": {
                "@type": "PostalAddress",
                "addressLocality": targetCity,
                "addressCountry": expert.pays || "FR"
            }
        };
    }

    const breadcrumbJsonLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://www.gainable.fr" },
            { "@type": "ListItem", "position": 2, "name": expert.nom_entreprise, "item": `https://www.gainable.fr/pro/${expert.slug}` },
            { "@type": "ListItem", "position": 3, "name": "Articles", "item": `https://www.gainable.fr/pro/${expert.slug}#articles` },
            { "@type": "ListItem", "position": 4, "name": article.title, "item": `https://www.gainable.fr/entreprise/${slug}/articles/${articleSlug}` }
        ]
    };

    const schemaList = [jsonLd, breadcrumbJsonLd];
    if (faqSchema) schemaList.push(faqSchema);

    return (
        <div className="bg-slate-50 min-h-screen pb-20">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaList) }}
            />


            {/* Article Image */}
            {article.mainImage && (
                <div className="max-w-4xl mx-auto w-full px-6 mt-8">
                    <div className="relative w-full h-[350px] md:h-[480px] rounded-3xl overflow-hidden shadow-xl border border-slate-200/80">
                        <Image
                            src={article.mainImage.startsWith('http') || article.mainImage.startsWith('/') ? article.mainImage : `/${article.mainImage}`}
                            alt={article.altText || article.title}
                            fill
                            className="object-cover"
                            priority
                        />
                    </div>
                </div>
            )}

            {/* HEADER CONTENT */}
            <div className={`max-w-4xl mx-auto w-full px-6 relative z-10 ${article.mainImage ? 'mt-8' : 'mt-8'}`}>
                <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-100 space-y-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex flex-wrap items-center gap-4 text-sm md:text-base">
                            <span className="bg-[#D59B2B] text-white px-3 py-1 rounded-full font-bold text-xs uppercase tracking-wider">
                                Conseil Expert
                            </span>
                            {article.publishedAt && (
                                <time dateTime={article.publishedAt.toISOString()} className="text-slate-500 font-medium">
                                    {format(article.publishedAt, "d MMMM yyyy", { locale: fr })}
                                </time>
                            )}
                        </div>

                        {/* Social Share Buttons */}
                        <ShareButtons
                            url={`https://www.gainable.fr/entreprise/${slug}/articles/${articleSlug}`}
                            title={article.title}
                        />
                    </div>

                    <h1 className="text-3xl md:text-5xl font-bold leading-tight text-slate-800">
                        {article.title}
                    </h1>

                    {/* Author mini-block */}
                    <div className="flex items-center gap-3 pt-2 border-t border-slate-100 mt-4">
                        {expert.logo_url ? (
                            <div className="relative w-24 h-10">
                                <Image
                                    src={expert.logo_url}
                                    alt={expert.nom_entreprise}
                                    fill
                                    className="object-contain"
                                />
                            </div>
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                                <User className="w-5 h-5 text-slate-500" />
                            </div>
                        )}
                        <div className="font-medium text-slate-600">
                            Par{' '}
                            {expert.slug === 'gainable-fr' || expert.slug.includes('redaction') || expert.slug === 'bureau-etude-gainable' ? (
                                <span className="text-[#D59B2B] font-bold">
                                    {expert.nom_entreprise}
                                </span>
                            ) : (
                                <Link href={`/pro/${expert.slug}`} className="text-[#D59B2B] hover:underline underline-offset-4">
                                    {expert.nom_entreprise}
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-[1fr_350px] gap-12 mt-12">

                {/* ARTICLE CONTENT */}
                {/* ARTICLE CONTENT */}
                <article className="max-w-none">
                    {/* Introduction */}
                    {article.introduction && (
                        <div className="lead text-xl md:text-2xl text-slate-700 font-serif mb-12 border-l-[6px] border-[#D59B2B] pl-8 italic leading-relaxed bg-[#D59B2B]/5 py-6 pr-4 rounded-r-lg">
                            {article.introduction}
                        </div>
                    )}

                    {/* Dynamic Block Rendering OR Fallback HTML */}
                    {/* Dynamic Zig-Zag Rendering (Works for Blocks AND Legacy HTML) */}
                    {groupedSections.length > 0 ? (
                        <div className="space-y-24">
                            {groupedSections.map((section, idx) => {
                                if (section.type === 'video') {
                                    return (
                                        <figure key={idx} className="my-12">
                                            <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-2xl bg-black border-4 border-slate-800">
                                                <video controls src={section.value} className="w-full h-full" />
                                            </div>
                                        </figure>
                                    );
                                }

                                const isReversed = idx % 2 !== 0; // Alternate layout
                                const hasImage = !!section.image;

                                return (
                                    <section key={idx} className={`grid gap-12 items-center ${hasImage ? 'md:grid-cols-2' : ''}`}>
                                        {/* TEXT COLUMN */}
                                        <div className={`space-y-6 ${hasImage ? (isReversed ? 'md:order-2' : 'md:order-1') : ''}`}>
                                            {section.title && (
                                                <h2 className="text-3xl font-bold text-[#1F2D3D] mb-6 relative inline-block">
                                                    {section.title}
                                                    <span className="absolute -bottom-2 left-0 w-12 h-1 bg-[#D59B2B] rounded-full"></span>
                                                </h2>
                                            )}

                                            <div className="text-lg text-slate-700 leading-relaxed font-sans space-y-6">
                                                {section.content.map((b: any, bIdx: number) => (
                                                    <div key={bIdx}>
                                                        {b.type === 'h3' && <h3 className="text-xl font-bold text-[#1F2D3D] mt-4 mb-2">{b.value}</h3>}
                                                        {b.type === 'text' && b.value.split('\n').map((line: string, i: number) => (
                                                            line.trim() ? <p key={i} className="mb-4">{line}</p> : null
                                                        ))}
                                                        {b.type === 'html' && (
                                                            <div dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(b.value) }} />
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* IMAGE COLUMN */}
                                        {hasImage && (
                                            <div className={`${isReversed ? 'md:order-1' : 'md:order-2'}`}>
                                                <div className="relative w-full h-[400px] rounded-2xl overflow-hidden shadow-xl border border-slate-100 group hover:shadow-2xl transition-shadow duration-500">
                                                    <Image
                                                        src={section.image}
                                                        alt={section.alt || "Illustration"}
                                                        fill
                                                        className="object-cover transform group-hover:scale-105 transition-transform duration-700"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </section>
                                );
                            })}
                        </div>
                    ) : (
                        <div
                            className="prose prose-slate prose-lg max-w-none prose-headings:font-bold prose-headings:text-[#1F2D3D] prose-a:text-[#D59B2B] prose-img:rounded-xl prose-p:leading-relaxed prose-p:mb-6"
                            dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(articleContent) }}
                        />
                    )}

                    {/* DYNAMIC LOCAL CLIMATE & RE2020 BLOCK (For Unique GEO Value) */}
                    {targetCity && (() => {
                        const localSEO = getLocalSEOContext(targetCity);
                        if (!localSEO) return null;
                        return (
                            <>
                                <section className="mt-16 bg-gradient-to-br from-slate-900 via-slate-800 to-[#1F2D3D] text-white p-8 md:p-10 rounded-3xl shadow-2xl relative overflow-hidden border border-slate-700/60">
                                    <div className="absolute top-0 right-0 w-80 h-80 bg-[#D59B2B]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                                    
                                    <div className="relative z-10 space-y-6">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D59B2B]/20 border border-[#D59B2B]/30 rounded-full text-[#D59B2B] text-xs font-bold uppercase tracking-wider">
                                                <MapPin className="w-3.5 h-3.5" /> Fiche Climat & Normes • {localSEO.cityName} ({localSEO.department})
                                            </div>
                                            <span className="text-xs text-slate-400 bg-white/5 px-3 py-1 rounded-full border border-white/10">
                                                Zone RE2020 : <strong className="text-white">{localSEO.re2020Zone}</strong>
                                            </span>
                                        </div>

                                        <h3 className="text-2xl md:text-3xl font-bold leading-snug text-white">
                                            Spécificités thermiques et opportunités à <span className="text-[#D59B2B]">{localSEO.cityName}</span>
                                        </h3>

                                        <p className="text-slate-300 text-sm leading-relaxed border-l-2 border-[#D59B2B] pl-4 italic">
                                            "{localSEO.catchphrase}" — {localSEO.housingTip}
                                        </p>

                                        <div className="grid md:grid-cols-3 gap-6 pt-4 border-t border-slate-700/60">
                                            <div className="bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/10 space-y-2">
                                                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Zone & Climat</div>
                                                <div className="text-lg font-bold text-white">{localSEO.climateZone}</div>
                                                <p className="text-xs text-slate-300 leading-relaxed">
                                                    Pics estivaux jusqu'à {localSEO.summerPeakTemp} et min hivernales à {localSEO.winterMinTemp}.
                                                </p>
                                            </div>

                                            <div className="bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/10 space-y-2">
                                                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Rendement Inverter</div>
                                                <div className="text-lg font-bold text-[#D59B2B]">SCOP {localSEO.copEst} • SEER {localSEO.seerEst}</div>
                                                <p className="text-xs text-slate-300 leading-relaxed">
                                                    Économies estimées jusqu'à {localSEO.estimatedSavingsPct} sur la facture de chauffage à {localSEO.cityName}.
                                                </p>
                                            </div>

                                            <div className="bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/10 space-y-2">
                                                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Aides Financières</div>
                                                <div className="text-lg font-bold text-emerald-400">MaPrimeRénov' & CEE</div>
                                                <p className="text-xs text-slate-300 leading-relaxed">
                                                    Cumul possible avec l'Éco-PTZ pour les rénovations certifiées RGE à {localSEO.cityName}.
                                                </p>
                                            </div>
                                        </div>

                                        {/* Key Points */}
                                        <div className="pt-4 border-t border-slate-700/60">
                                            <div className="text-xs font-bold text-[#D59B2B] uppercase tracking-wider mb-3">Recommandations clés pour {localSEO.cityName} :</div>
                                            <ul className="grid sm:grid-cols-2 gap-3 text-xs text-slate-300">
                                                {localSEO.keyPoints.map((pt, idx) => (
                                                    <li key={idx} className="flex items-start gap-2 bg-white/5 p-2.5 rounded-xl border border-white/5">
                                                        <span className="text-[#D59B2B] font-bold">✓</span> {pt}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </section>

                                {/* INTERACTIVE SIMULATION WIDGET */}
                                <ThermalCalculator cityName={localSEO.cityName} climateZone={localSEO.climateZone} />
                            </>
                        );
                    })()}

                    {/* FAQ SECTION */}
                    {effectiveFaqs.length > 0 && (
                        <section className="mt-16 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                            <h2 className="text-2xl font-bold text-slate-800 mb-8 flex items-center gap-3">
                                <div className="bg-[#D59B2B]/10 p-2 rounded-lg">
                                    <HelpCircle className="text-[#D59B2B] w-6 h-6" />
                                </div>
                                Questions Fréquentes
                            </h2>
                            <div className="space-y-8">
                                {effectiveFaqs.map((f: any, i: number) => (
                                    <div key={i} className="border-b border-slate-50 pb-6 last:border-0 last:pb-0">
                                        <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-start gap-3">
                                            <span className="text-[#D59B2B] shrink-0 mt-0.5">Q.</span>
                                            {f.question || f.q}
                                        </h3>
                                        <div className="text-slate-600 pl-8 leading-relaxed whitespace-pre-line">
                                            {f.response || f.r}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* DYNAMIC LEAD FORM FOR CITY OR CATALOG ARTICLES (ALWAYS PRESENT WITH ID="devis") */}
                    <div id="devis" className="mt-16 w-full max-w-4xl mx-auto bg-white p-8 md:p-10 rounded-3xl shadow-xl border border-slate-100 relative overflow-hidden scroll-mt-28">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-[#D59B2B]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                        
                        <div className="text-center mb-8 relative z-10">
                            <span className="inline-block px-3 py-1 bg-amber-50 border border-amber-200 text-[#D59B2B] rounded-full text-xs font-bold uppercase tracking-wider mb-3">
                                Étude Thermique & Devis Gratuit
                            </span>
                            <h3 className="text-3xl font-bold text-slate-800">
                                {targetCity ? (
                                    <>Démarrer votre projet à <span className="text-[#D59B2B]">{targetCity}</span></>
                                ) : (
                                    <>Besoin d'un installateur certifié ? <span className="text-[#D59B2B]">Faites votre demande</span></>
                                )}
                            </h3>
                            <p className="text-slate-500 mt-2 max-w-xl mx-auto">
                                Décrivez votre besoin pour recevoir une étude personnalisée et des devis d'installateurs locaux certifiés RGE {targetCity ? `à ${targetCity}` : ""}.
                            </p>
                        </div>
                        
                        <div className="relative z-10">
                            <InternationalLeadForm 
                                city={targetCity || "votre secteur"}
                                expertId={expert.slug !== 'bureau-etude-gainable' && expert.slug !== 'gainable-fr' && !expert.slug.includes('redaction') ? expert.id : undefined}
                                expertName={expert.nom_entreprise}
                                hideHeader={true}
                            />
                        </div>
                    </div>

                    {/* OTHER REALISATIONS BY THIS ARTISAN (INTERNAL LINKING ENGINE) */}
                    {otherArticles && otherArticles.length > 0 && (
                        <section className="mt-16 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                                <h2 className="text-2xl font-bold text-[#1F2D3D]">
                                    {(expert.slug === 'gainable-fr' || expert.slug.includes('redaction') || expert.slug === 'bureau-etude-gainable')
                                        ? "Guides techniques & études CVC associés"
                                        : `Autres chantiers & conseils de ${expert.nom_entreprise}`}
                                </h2>
                                <Link
                                    href={(expert.slug === 'gainable-fr' || expert.slug.includes('redaction') || expert.slug === 'bureau-etude-gainable')
                                        ? "/articles"
                                        : `/pro/${expert.slug}`}
                                    className="text-sm font-bold text-[#D59B2B] hover:underline flex items-center gap-1"
                                >
                                    {(expert.slug === 'gainable-fr' || expert.slug.includes('redaction') || expert.slug === 'bureau-etude-gainable')
                                        ? "Tous les dossiers techniques"
                                        : "Voir le profil complet"} <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-4">
                                {otherArticles.map((oa) => (
                                    <Link
                                        key={oa.slug}
                                        href={`/entreprise/${expert.slug}/articles/${oa.slug}`}
                                        className="group p-4 rounded-2xl border border-slate-100 hover:border-[#D59B2B] hover:shadow-md transition-all bg-slate-50/60 flex flex-col justify-between"
                                    >
                                        <div>
                                            {oa.targetCity && (
                                                <span className="text-xs font-bold text-[#D59B2B] uppercase tracking-wider block mb-1">
                                                    {oa.targetCity}
                                                </span>
                                            )}
                                            <h3 className="font-bold text-slate-800 group-hover:text-[#D59B2B] transition-colors line-clamp-2 text-base">
                                                {oa.title}
                                            </h3>
                                        </div>
                                        <span className="text-xs font-semibold text-[#D59B2B] mt-3 inline-flex items-center gap-1">
                                            Lire l&apos;article <ArrowRight className="w-3.5 h-3.5" />
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}

                </article>

                {/* SIDEBAR : AUTHOR & CTA */}
                <aside className="space-y-8 sticky top-24 h-fit">

                    {/* Author Card */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center space-y-4">
                        {expert.logo_url ? (
                            <div className="relative w-48 h-24">
                                <Image
                                    src={expert.logo_url}
                                    alt={expert.nom_entreprise}
                                    fill
                                    className="object-contain"
                                />
                            </div>
                        ) : (
                            <div className="w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-2">
                                <User className="w-10 h-10" />
                            </div>
                        )}

                        <div>
                            <h3 className="font-bold text-lg text-[#1F2D3D]">{expert.nom_entreprise}</h3>
                            <p className="text-sm text-slate-500 flex items-center justify-center gap-1 mt-1">
                                <MapPin className="w-3 h-3" /> {expert.ville}
                            </p>
                        </div>

                        {expert.slug !== 'gainable-fr' && !expert.slug.includes('redaction') && expert.slug !== 'bureau-etude-gainable' && (
                            <div className="w-full space-y-2">
                                <Link href={`/pro/${expert.slug}`} className="w-full block">
                                    <Button variant="outline" className="w-full">
                                        Voir le profil
                                    </Button>
                                </Link>
                                {expert.site_web && (
                                    <a
                                        href={expert.site_web.startsWith('http') ? expert.site_web : `https://${expert.site_web}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#D59B2B] py-1.5"
                                    >
                                        <Globe className="w-3.5 h-3.5" /> Site officiel de l&apos;artisan
                                    </a>
                                )}
                            </div>
                        )}
                    </div>

                    {/* CTA Contact */}
                    <div className="bg-[#1F2D3D] p-8 rounded-2xl shadow-lg text-white text-center space-y-6 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-[#D59B2B]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

                        {(expert.slug === 'gainable-fr' || expert.slug.includes('redaction') || expert.slug === 'bureau-etude-gainable') ? (
                            <>
                                <h3 className="text-xl font-bold relative z-10">
                                    Développez votre activité CVC
                                </h3>
                                <p className="text-slate-300 text-sm relative z-10">
                                    Rejoignez la plateforme dédiée aux professionnels et générez des chantiers rentables sans commission.
                                </p>
                                <Link href="/pourquoi-gainable" className="block relative z-10">
                                    <Button size="lg" className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold h-12 text-base">
                                        Devenir membre
                                        <ArrowRight className="ml-2 w-4 h-4" />
                                    </Button>
                                </Link>
                                <p className="text-xs text-slate-400 mt-4 relative z-10">
                                    Comparez nos formules d'abonnement et prenez le contrôle de votre visibilité locale.
                                </p>
                            </>
                        ) : (
                            <>
                                <h3 className="text-xl font-bold relative z-10">
                                    Besoin d'un conseil ou d'un devis ?
                                </h3>
                                <p className="text-slate-300 text-sm relative z-10">
                                    Contactez <strong>{expert.nom_entreprise}</strong> pour votre projet de climatisation gainable.
                                </p>
                                <Link href={`/pro/${expert.slug}#contact`} className="block relative z-10">
                                    <Button size="lg" className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold h-12 text-base">
                                        Contacter cet expert
                                        <ArrowRight className="ml-2 w-4 h-4" />
                                    </Button>
                                </Link>
                            </>
                        )}
                    </div>
                </aside>
            </div>
            {(expert.slug === 'gainable-fr' || expert.slug.includes('redaction') || expert.slug === 'bureau-etude-gainable') && (
                <InternalLinking
                    zipCode={expert.code_postal}
                    city={targetCity}
                    currentExpertSlug={expert.slug}
                    currentArticleSlug={article.slug}
                />
            )}
        </div>
    );
}
