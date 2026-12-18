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
import { getGeographicNeighborCities, getLocalSEOContext } from "@/lib/local-seo-engine";
import { cleanCompanyDisplayName } from "@/lib/seo-templates";
import { sanitizeArticleHtml } from "@/lib/sanitize-html";
import { ThermalCalculator } from "@/components/features/articles/thermal-calculator";
import { InternalLinking } from "@/components/features/seo/internal-linking";
import { cache } from "react";
import { unstable_cache } from "next/cache";

const SYSTEM_EXPERT_SLUGS = new Set([
    "gainable-fr",
    "redaction-gainable",
    "gainable-redaction",
    "bureau-etude-gainable",
]);

function isSystemDoorwaySlug(slug: string): boolean {
    return SYSTEM_EXPERT_SLUGS.has(slug) || slug.includes("redaction");
}

function stripHtmlTags(raw?: string | null): string {
    if (!raw) return "";
    return raw
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/\s+/g, " ")
        .trim();
}

function detectArticleDomain(params: {
    articleSlug: string;
    rawTitle: string;
    introduction?: string | null;
    expertType?: string | null;
}): "dpe" | "thermal_study" | "hvac" {
    const slugAndIntro = `${params.articleSlug} ${params.introduction || ""}`.toLowerCase();
    const slugOnly = params.articleSlug.toLowerCase();

    if (
        /\b(dpe|diagnostic-de-performance|diagnostic-immobilier|amiante|plomb|termites|carrez)\b/.test(slugOnly) ||
        (params.expertType === "diagnostics_dpe" && !/climatisation|gainable|pac/.test(slugOnly))
    ) {
        return "dpe";
    }

    if (
        /\b(etude-thermique|re2020|bilan-thermique|audit-energetique|bureau-etude)\b/.test(slugOnly) ||
        (params.expertType === "bureau_detude" &&
            /étude thermique|etude thermique|re2020|audit énergétique/.test(slugAndIntro) &&
            !/climatisation-gainable|split|perfera/.test(slugOnly))
    ) {
        return "thermal_study";
    }

    return "hvac";
}

function resolveCleanArticleTitle(params: {
    rawTitle: string;
    articleSlug: string;
    introduction?: string | null;
    targetCity?: string | null;
    expertName: string;
    expertSlug: string;
    expertType?: string | null;
    firstBlockText?: string | null;
}): { cleanTitle: string; domain: "dpe" | "thermal_study" | "hvac"; usedFirstBlockAsTitle: boolean } {
    const domain = detectArticleDomain({
        articleSlug: params.articleSlug,
        rawTitle: params.rawTitle,
        introduction: params.introduction,
        expertType: params.expertType,
    });

    const cleanCompany = cleanCompanyDisplayName(params.expertName);

    // Strip spammy brackets & trailing brand / company suffixes to prevent triple suffixes
    let title = (params.rawTitle || "")
        .replace(/【[^】]*】\s*/g, "")
        .replace(/\s*\(Gainable\.(fr|ma|ch|be)\)\s*$/i, "")
        .replace(/(\s*[-|–—]\s*(Gainable\.(fr|ma|ch|be)|Rédaction Gainable\.fr))+\s*$/i, "")
        .trim();

    if (cleanCompany) {
        const escapedCompany = cleanCompany.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        title = title.replace(new RegExp(`\\s*[-|–—]\\s*${escapedCompany}\\s*$`, "i"), "").trim();
    }

    // Recover B2B editorial headline if rawTitle was overwritten by generic Paris HVAC template
    let usedFirstBlockAsTitle = false;
    if (
        !params.targetCity &&
        isSystemDoorwaySlug(params.expertSlug) &&
        params.firstBlockText &&
        params.firstBlockText.length >= 20 &&
        params.firstBlockText.length <= 130 &&
        !/\n/.test(params.firstBlockText) &&
        /climatisation|installateur|artisan rge/i.test(title) &&
        !/climatisation/i.test(params.articleSlug)
    ) {
        title = params.firstBlockText.trim();
        usedFirstBlockAsTitle = true;
    }

    const city = (params.targetCity || "").trim();

    // Never overwrite a DPE or Thermal Study article with "Climatisation Gainable à {Ville}"
    if (
        domain === "dpe" &&
        /climatisation|gainable|pac\b|pompe à chaleur/i.test(title) &&
        !/diagnostic|dpe|audit/i.test(title)
    ) {
        title = city
            ? `Diagnostic de Performance Énergétique (DPE) à ${city} : Guide & Obligations`
            : `Diagnostic de Performance Énergétique (DPE) & Obligations Immobilières`;
    } else if (
        domain === "thermal_study" &&
        /artisan rge climatisation|climatisation gainable|installateur de climatisation/i.test(title) &&
        !/étude thermique|etude thermique|re2020|bilan thermique|audit/i.test(title)
    ) {
        title = city
            ? `Étude Thermique Réglementaire & Performance Énergétique à ${city}`
            : `Étude Thermique Réglementaire & Ingénierie CVC`;
    }

    return { cleanTitle: title || params.rawTitle, domain, usedFirstBlockAsTitle };
}

export const dynamic = "force-static";
export const revalidate = 3600;

export async function generateStaticParams() {
    return [];
}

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

            const isSystemAccount = isSystemDoorwaySlug(expert.slug);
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
                        createdAt: true,
                    }
                });
            } else {
                // Fetch real verified artisan articles (fast indexed lookup on ~30 real pros, zero alphabetical doorway mesh!)
                const realExperts = await prisma.expert.findMany({
                    where: {
                        status: 'active',
                        slug: { notIn: Array.from(SYSTEM_EXPERT_SLUGS) },
                    },
                    select: { id: true, slug: true },
                });
                const realExpertMap = new Map(realExperts.map((e) => [e.id, e.slug]));
                const realIds = Array.from(realExpertMap.keys());
                if (realIds.length > 0) {
                    const realArts = await prisma.article.findMany({
                        where: {
                            expertId: { in: realIds },
                            status: 'PUBLISHED',
                        },
                        orderBy: { createdAt: 'desc' },
                        take: 4,
                        select: {
                            slug: true,
                            title: true,
                            targetCity: true,
                            mainImage: true,
                            publishedAt: true,
                            createdAt: true,
                            expertId: true,
                        },
                    });
                    otherArticles = realArts.map((ra) => ({
                        ...ra,
                        ownerSlug: realExpertMap.get(ra.expertId) || expert.slug,
                    }));
                }
            }

            return { expert, article, otherArticles };
        });
    },
    ["public-article-detail-v4"],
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
    const isSystemDoorway = isSystemDoorwaySlug(slug);
    const data = await getArticleData(slug, articleSlug);
    if (!data) {
        return {
            title: "Article introuvable",
            robots: { index: false, follow: false },
            alternates: { canonical }
        };
    }

    const { article, expert } = data;
    const city = article.targetCity || (!isSystemDoorway ? expert.ville : "") || "";

    let firstBlockText: string | null = null;
    try {
        const jc = typeof article.jsonContent === "string" ? JSON.parse(article.jsonContent) : article.jsonContent;
        if (Array.isArray(jc?.blocks) && jc.blocks[0]?.type === "text") {
            firstBlockText = jc.blocks[0].value;
        }
    } catch {
        firstBlockText = null;
    }

    const { cleanTitle, domain } = resolveCleanArticleTitle({
        rawTitle: article.title,
        articleSlug,
        introduction: article.introduction,
        targetCity: city,
        expertName: expert.nom_entreprise,
        expertSlug: expert.slug,
        expertType: expert.expert_type,
        firstBlockText,
    });

    // Build clean <title> without overwriting DPE/Thermal Study topics and without duplicating Gainable.fr (layout template appends "| Gainable.fr")
    let metaTitle = cleanTitle;
    if (!isSystemDoorway) {
        const cleanCompany = cleanCompanyDisplayName(expert.nom_entreprise);
        if (cleanCompany && !new RegExp(cleanCompany.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(metaTitle)) {
            metaTitle = `${metaTitle} - ${cleanCompany}`;
        }
    }

    const fallbackDesc =
        domain === "dpe"
            ? `Guide complet sur le diagnostic immobilier et le DPE${city ? ` à ${city}` : ""} : obligations légales, validité et conseils d'experts.`
            : domain === "thermal_study"
            ? `Étude thermique réglementaire, dimensionnement CVC et performance énergétique${city ? ` à ${city}` : ""} par un bureau d'études qualifié.`
            : `Conseils techniques, étude et installation de climatisation gainable et pompe à chaleur${city ? ` à ${city}` : ""}.`;

    const rawDesc = stripHtmlTags(article.metaDesc || article.introduction) || fallbackDesc;
    const metaDesc = rawDesc.slice(0, 160);

    return {
        title: metaTitle,
        description: metaDesc,
        robots: isSystemDoorway
            ? { index: false, follow: true }
            : { index: true, follow: true },
        alternates: {
            canonical,
        },
        openGraph: {
            title: metaTitle,
            description: metaDesc,
            images: article.mainImage 
                ? [{ 
                    url: article.mainImage.startsWith('http') 
                        ? article.mainImage 
                        : `https://www.gainable.fr${article.mainImage.startsWith('/') ? '' : '/'}${article.mainImage}`, 
                    alt: article.altText || cleanTitle 
                  }] 
                : [{ url: 'https://www.gainable.fr/assets/logo-share.png' }],
            type: 'article',
            authors: [cleanCompanyDisplayName(expert.nom_entreprise)],
            publishedTime: article.publishedAt?.toISOString(),
        },
        other: {
            ...(!isSystemDoorway && expert.lat && expert.lng ? {
                "geo.position": `${expert.lat};${expert.lng}`,
                "ICBM": `${expert.lat}, ${expert.lng}`
            } : {}),
            ...(city ? { "geo.placename": city } : {}),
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
    const isSystemDoorway = isSystemDoorwaySlug(expert.slug);
    const displayCompanyName = cleanCompanyDisplayName(expert.nom_entreprise);

    let articleContent = article.content || "";
    if (article.targetCity) {
        // Strip out the hardcoded Spintax HTML button so we can render the dynamic React form instead
        articleContent = articleContent.replace(/<div class="mt-12 p-8 bg-slate-900 text-white rounded-2xl text-center shadow-lg hover:shadow-2xl transition-all">[\s\S]*?<\/div>/, '');
    }

    // Prevent rendering the lead/introduction paragraph TWICE in a row when articleContent begins with <p class="lead">...</p>
    if (article.introduction) {
        articleContent = articleContent.replace(/^\s*<p[^>]*class=["'][^"']*lead[^"']*["'][^>]*>[\s\S]*?<\/p>\s*/i, "");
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

    const firstBlockText = (Array.isArray(blocks) && blocks[0]?.type === 'text') ? blocks[0].value : null;
    const targetCity = article.targetCity || (!isSystemDoorway ? expert.ville : null);
    const { cleanTitle: displayTitle, usedFirstBlockAsTitle } = resolveCleanArticleTitle({
        rawTitle: article.title,
        articleSlug,
        introduction: article.introduction,
        targetCity,
        expertName: expert.nom_entreprise,
        expertSlug: expert.slug,
        expertType: expert.expert_type,
        firstBlockText,
    });

    const activeBlocks = usedFirstBlockAsTitle ? blocks.slice(1) : blocks;
    const hasBlocks = Array.isArray(activeBlocks) && activeBlocks.length > 0;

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
        activeBlocks.forEach((block: any) => {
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
            } else if (block.type === 'text' || block.type === 'h3' || block.type === 'html') {
                if (!currentSection) {
                    currentSection = { type: 'section', content: [] };
                    groupedSections.push(currentSection);
                }
                currentSection.content.push(block);
            }
        });
    } else if (articleContent) {
        const introNorm = stripHtmlTags(article.introduction).toLowerCase();
        // Fallback: Parse Legacy HTML to Zig-Zag Sections
        const parts = articleContent.split(/<h2.*?>/i);
        parts.forEach((part: string, index: number) => {
            if (index === 0) {
                // Introduction (text before first H2) — skip if duplicate of article.introduction
                if (part.trim()) {
                    const { image, alt, cleanHtml } = extractImageFromHtml(part);
                    const partTextNorm = stripHtmlTags(cleanHtml).toLowerCase();
                    const isDuplicateIntro =
                        Boolean(introNorm && partTextNorm) &&
                        (partTextNorm === introNorm ||
                            (introNorm.length > 60 && partTextNorm.startsWith(introNorm.slice(0, 60))));

                    if (!isDuplicateIntro && (partTextNorm || image)) {
                        groupedSections.push({
                            type: 'section',
                            content: partTextNorm ? [{ type: 'html', value: cleanHtml }] : [],
                            image,
                            alt
                        });
                    } else if (isDuplicateIntro && image) {
                        groupedSections.push({
                            type: 'section',
                            content: [],
                            image,
                            alt
                        });
                    }
                }
            } else {
                // "Title</h2> Content..."
                const closeIdx = part.indexOf('</h2>');
                if (closeIdx !== -1) {
                    const title = part.substring(0, closeIdx).replace(/<\/?[^>]+(>|$)/g, "").trim(); // strip tags
                    const body = part.substring(closeIdx + 5);
                    const { image, alt, cleanHtml } = extractImageFromHtml(body);
                    if (title || stripHtmlTags(cleanHtml) || image) {
                        groupedSections.push({
                            type: 'section',
                            title: title,
                            content: [{ type: 'html', value: cleanHtml }],
                            image,
                            alt
                        });
                    }
                }
            }
        });
    }

    const localSEO = targetCity ? getLocalSEOContext(targetCity, !isSystemDoorway ? expert.pays : undefined) : null;
    const neighborCities = targetCity ? getGeographicNeighborCities(targetCity, 6) : [];

    // Dynamic FAQs tailored accurately to territory (zero French RE2020/MaPrimeRénov' hallucination outside Metro France)
    const rawFaqs = (article.faq as any[]) || [];
    const defaultFaqs = localSEO ? localSEO.localFaqs : [];
    const effectiveFaqs = rawFaqs.length > 0 ? rawFaqs : defaultFaqs;

    // Clean plain-text articleBody for Schema.org Article (zero raw HTML tags, no retired FAQPage JSON-LD)
    const plainArticleBody = [
        stripHtmlTags(article.introduction),
        hasBlocks
            ? activeBlocks
                  .filter((b: any) => b.type === 'h2' || b.type === 'h3' || b.type === 'text' || b.type === 'html')
                  .map((b: any) => stripHtmlTags(b.value))
                  .join(' ')
            : stripHtmlTags(articleContent),
    ]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

    const jsonLd: any = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": displayTitle,
        "image": article.mainImage ? {
            "@type": "ImageObject",
            "url": article.mainImage.startsWith('http') ? article.mainImage : `https://www.gainable.fr${article.mainImage.startsWith('/') ? '' : '/'}${article.mainImage}`,
            "caption": article.altText || displayTitle
        } : {
            "@type": "ImageObject",
            "url": "https://www.gainable.fr/assets/logo-share.png",
            "caption": "Gainable.fr - Plateforme Génie Climatique & Performance Énergétique"
        },
        "datePublished": article.publishedAt?.toISOString() || article.createdAt?.toISOString(),
        "dateModified": article.updatedAt?.toISOString() || article.createdAt?.toISOString(),
        "author": [{
            "@type": "Organization",
            "name": displayCompanyName,
            "url": isSystemDoorway ? "https://www.gainable.fr" : `https://www.gainable.fr/pro/${expert.slug}`
        }],
        "publisher": {
            "@type": "Organization",
            "name": "Gainable.fr",
            "logo": {
                "@type": "ImageObject",
                "url": "https://www.gainable.fr/gainable-fr-logo-officiel-climatisation.png"
            }
        },
        "description": stripHtmlTags(article.metaDesc || article.introduction),
        "articleBody": plainArticleBody
    };

    if (targetCity) {
        jsonLd.contentLocation = {
            "@type": "Place",
            "name": targetCity,
            "address": {
                "@type": "PostalAddress",
                "addressLocality": targetCity,
                "addressCountry": localSEO?.territory.countryIso || "FR"
            }
        };
    }

    const breadcrumbJsonLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": isSystemDoorway
            ? [
                { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://www.gainable.fr" },
                { "@type": "ListItem", "position": 2, "name": "Articles & Conseils", "item": "https://www.gainable.fr/articles" },
                { "@type": "ListItem", "position": 3, "name": displayTitle, "item": `https://www.gainable.fr/entreprise/${slug}/articles/${articleSlug}` }
            ]
            : [
                { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://www.gainable.fr" },
                { "@type": "ListItem", "position": 2, "name": displayCompanyName, "item": `https://www.gainable.fr/pro/${expert.slug}` },
                { "@type": "ListItem", "position": 3, "name": displayTitle, "item": `https://www.gainable.fr/entreprise/${slug}/articles/${articleSlug}` }
            ]
    };

    const schemaList = [jsonLd, breadcrumbJsonLd];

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
                            title={displayTitle}
                        />
                    </div>

                    <h1 className="text-3xl md:text-5xl font-bold leading-tight text-slate-800">
                        {displayTitle}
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

                    {/* DYNAMIC LOCAL CLIMATE & TERRITORY-ACCURATE NORMS BLOCK */}
                    {localSEO && (
                        <>
                            <section className="mt-16 bg-gradient-to-br from-slate-900 via-slate-800 to-[#1F2D3D] text-white p-8 md:p-10 rounded-3xl shadow-2xl relative overflow-hidden border border-slate-700/60">
                                <div className="absolute top-0 right-0 w-80 h-80 bg-[#D59B2B]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                                
                                <div className="relative z-10 space-y-6">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D59B2B]/20 border border-[#D59B2B]/30 rounded-full text-[#D59B2B] text-xs font-bold uppercase tracking-wider">
                                            <MapPin className="w-3.5 h-3.5" /> Fiche Climat & Normes • {localSEO.cityName} ({localSEO.region})
                                        </div>
                                        <span className="text-xs text-slate-300 bg-white/5 px-3 py-1 rounded-full border border-white/10">
                                            {localSEO.territory.kind === 'FR_METRO' ? (
                                                <>Zone RE2020 : <strong className="text-white">{localSEO.re2020Zone}</strong></>
                                            ) : (
                                                <strong className="text-white">{localSEO.re2020Zone}</strong>
                                            )}
                                        </span>
                                    </div>

                                    <h3 className="text-2xl md:text-3xl font-bold leading-snug text-white">
                                        Spécificités thermiques et dimensionnement à <span className="text-[#D59B2B]">{localSEO.cityName}</span>
                                    </h3>

                                    <p className="text-slate-300 text-sm leading-relaxed border-l-2 border-[#D59B2B] pl-4 italic">
                                        &ldquo;{localSEO.catchphrase}&rdquo; — {localSEO.housingTip}
                                    </p>

                                    <div className="grid md:grid-cols-3 gap-6 pt-4 border-t border-slate-700/60">
                                        <div className="bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/10 space-y-2">
                                            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Zone & Climat</div>
                                            <div className="text-lg font-bold text-white">{localSEO.climateZone}</div>
                                            <p className="text-xs text-slate-300 leading-relaxed">
                                                Pics chauds jusqu&apos;à {localSEO.summerPeakTemp} et températures basses autour de {localSEO.winterMinTemp}.
                                            </p>
                                        </div>

                                        <div className="bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/10 space-y-2">
                                            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Rendement Inverter</div>
                                            <div className="text-lg font-bold text-[#D59B2B]">SCOP {localSEO.copEst} • SEER {localSEO.seerEst}</div>
                                            <p className="text-xs text-slate-300 leading-relaxed">
                                                Économies d&apos;énergie estimées jusqu&apos;à {localSEO.estimatedSavingsPct} par rapport aux systèmes anciens à {localSEO.cityName}.
                                            </p>
                                        </div>

                                        <div className="bg-white/5 backdrop-blur p-5 rounded-2xl border border-white/10 space-y-2">
                                            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Cadre & Dispositifs</div>
                                            <div className="text-lg font-bold text-emerald-400">{localSEO.territory.aidTitle}</div>
                                            <p className="text-xs text-slate-300 leading-relaxed">
                                                {localSEO.territory.aidDescription}
                                            </p>
                                        </div>
                                    </div>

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

                            <ThermalCalculator cityName={localSEO.cityName} climateZone={localSEO.climateZone} />
                        </>
                    )}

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
                                Décrivez votre besoin pour recevoir une étude personnalisée et être recontacté par un professionnel qualifié {targetCity ? `intervenant à ${targetCity}` : ""}.
                            </p>
                        </div>
                        
                        <div className="relative z-10">
                            <InternationalLeadForm 
                                city={targetCity || "votre secteur"}
                                expertId={!isSystemDoorway ? expert.id : undefined}
                                expertName={displayCompanyName}
                                hideHeader={true}
                            />
                        </div>
                    </div>

                    {/* SAME-COUNTRY GEOGRAPHIC PROXIMITY LINKS (REPLACES ALPHABETICAL CROSS-COUNTRY NEIGHBOR MESH) */}
                    {neighborCities.length > 0 && (
                        <section className="mt-12 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                            <h2 className="text-xl font-bold text-[#1F2D3D] mb-4 flex items-center gap-2">
                                <MapPin className="w-5 h-5 text-[#D59B2B]" />
                                Secteurs proches de {targetCity} ({localSEO?.region})
                            </h2>
                            <div className="flex flex-wrap gap-2.5">
                                {neighborCities.map((nc) => (
                                    <Link
                                        key={nc.slug}
                                        href={`/climatisation/${nc.slug}`}
                                        className="px-4 py-2 rounded-full text-sm font-medium bg-slate-50 border border-slate-200 text-slate-700 hover:border-[#D59B2B] hover:text-[#D59B2B] transition-colors"
                                    >
                                        Climatisation {nc.name}
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* OTHER REALISATIONS BY THIS ARTISAN OR VERIFIED ARTISANS */}
                    {otherArticles && otherArticles.length > 0 && (!isSystemDoorway || localSEO?.territory.kind === 'FR_METRO' || !localSEO) && (
                        <section className="mt-12 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                                <h2 className="text-2xl font-bold text-[#1F2D3D]">
                                    {isSystemDoorway
                                        ? "Réalisations & études de nos professionnels vérifiés"
                                        : `Autres chantiers & conseils de ${displayCompanyName}`}
                                </h2>
                                <Link
                                    href={isSystemDoorway ? "/articles" : `/pro/${expert.slug}`}
                                    className="text-sm font-bold text-[#D59B2B] hover:underline flex items-center gap-1"
                                >
                                    {isSystemDoorway ? "Tous les articles d'experts" : "Voir le profil complet"} <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-4">
                                {otherArticles.map((oa) => {
                                    const targetExpertSlug = oa.ownerSlug || expert.slug;
                                    return (
                                        <Link
                                            key={`${targetExpertSlug}-${oa.slug}`}
                                            href={`/entreprise/${targetExpertSlug}/articles/${oa.slug}`}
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
                                    );
                                })}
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
            {isSystemDoorway && (
                <InternalLinking
                    zipCode={targetCity ? undefined : expert.code_postal}
                    city={targetCity}
                    countryCode={localSEO?.territory.countryIso}
                    currentExpertSlug={expert.slug}
                    currentArticleSlug={article.slug}
                />
            )}
        </div>
    );
}
