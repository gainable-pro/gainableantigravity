import crypto from "crypto";
import OpenAI from "openai";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { getLocalSEOContext, LocalContextData } from "@/lib/local-seo-engine";

const BUCKET_NAME = "translations-store";
const TARGET_LOCALES = ["en", "de", "fi", "es", "it", "ar"] as const;
type TargetLocale = (typeof TARGET_LOCALES)[number];

const LOCALE_NAMES: Record<TargetLocale, string> = {
    en: "English",
    de: "German",
    fi: "Finnish",
    es: "Spanish",
    it: "Italian",
    ar: "Modern Standard Arabic (العربية الفصحى)",
};

let cachedWriteClient: SupabaseClient | null = null;

function getStorageWriteClient(): SupabaseClient | null {
    if (cachedWriteClient) return cachedWriteClient;
    const supabaseUrl = (
        process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || ""
    ).replace(/\/+$/, "");
    const supabaseKey =
        process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const dbUrl = process.env.DATABASE_URL;

    if (!supabaseUrl || !supabaseKey || !dbUrl) return null;

    try {
        const parsed = new URL(dbUrl);
        if (!parsed.password) return null;
        const writeToken = crypto
            .createHash("sha256")
            .update("gainable-ducted-translations-v1:" + parsed.password)
            .digest("hex");

        cachedWriteClient = createClient(supabaseUrl, supabaseKey, {
            auth: { persistSession: false, autoRefreshToken: false },
            global: { headers: { "x-translation-token": writeToken } },
        });
        return cachedWriteClient;
    } catch {
        return null;
    }
}

interface StoredTranslatedSection {
    type: "section" | "video";
    title?: string;
    content?: Array<{ type: "h3" | "text" | "html"; value: string }>;
    image?: string | null;
    alt?: string | null;
    value?: string;
}

function extractImageFromHtml(html: string) {
    let image: string | null = null;
    let alt: string | null = null;
    let cleanHtml = html;
    const imgMatch = html.match(/<img[^>]+src="([^">]+)"[^>]*>/i);
    if (imgMatch) {
        image = imgMatch[1];
        const altMatch = imgMatch[0].match(/alt="([^">]+)"/i);
        if (altMatch) alt = altMatch[1];
        cleanHtml = html.replace(/<figure[^>]*>[\s\S]*?<img[^>]*>[\s\S]*?<\/figure>/i, "");
        if (cleanHtml.length === html.length) {
            cleanHtml = html.replace(/<img[^>]*>/i, "");
        }
    }
    return { image, alt, cleanHtml };
}

function parseSourceSections(article: {
    content: string | null;
    jsonContent: any;
    targetCity: string | null;
}): { sections: StoredTranslatedSection[]; htmlFallback: string } {
    let articleContent = article.content || "";
    if (article.targetCity) {
        articleContent = articleContent.replace(
            /<div class="mt-12 p-8 bg-slate-900 text-white rounded-2xl text-center shadow-lg hover:shadow-2xl transition-all">[\s\S]*?<\/div>/,
            ""
        );
    }

    let rawBlocks: any[] = [];
    try {
        const parsed =
            typeof article.jsonContent === "string"
                ? JSON.parse(article.jsonContent)
                : article.jsonContent;
        rawBlocks = Array.isArray(parsed?.blocks) ? parsed.blocks : [];
    } catch {
        rawBlocks = [];
    }

    const groupedSections: StoredTranslatedSection[] = [];

    if (rawBlocks.length > 0) {
        let currentSection: StoredTranslatedSection | null = null;
        for (const block of rawBlocks) {
            if (block.type === "h2") {
                currentSection = {
                    type: "section",
                    title: String(block.value || ""),
                    content: [],
                    image: null,
                    alt: null,
                };
                groupedSections.push(currentSection);
            } else if (block.type === "image") {
                if (currentSection) {
                    currentSection.image = block.value || null;
                    currentSection.alt = block.alt || null;
                } else {
                    currentSection = {
                        type: "section",
                        content: [],
                        image: block.value || null,
                        alt: block.alt || null,
                    };
                    groupedSections.push(currentSection);
                }
            } else if (block.type === "video") {
                groupedSections.push({ type: "video", value: block.value });
                currentSection = null;
            } else if (block.type === "text" || block.type === "h3") {
                if (!currentSection) {
                    currentSection = { type: "section", content: [] };
                    groupedSections.push(currentSection);
                }
                currentSection.content = currentSection.content || [];
                currentSection.content.push({
                    type: block.type,
                    value: String(block.value || ""),
                });
            }
        }
        return { sections: groupedSections, htmlFallback: "" };
    }

    if (articleContent.trim()) {
        const parts = articleContent.split(/<h2.*?>/i);
        for (let index = 0; index < parts.length; index++) {
            const part = parts[index];
            if (index === 0) {
                if (part.trim()) {
                    const { image, alt, cleanHtml } = extractImageFromHtml(part);
                    groupedSections.push({
                        type: "section",
                        content: [{ type: "html", value: cleanHtml }],
                        image,
                        alt,
                    });
                }
            } else {
                const closeIdx = part.indexOf("</h2>");
                if (closeIdx !== -1) {
                    const rawSectionTitle = part
                        .substring(0, closeIdx)
                        .replace(/<\/?[^>]+(>|$)/g, "");
                    const body = part.substring(closeIdx + 5);
                    const { image, alt, cleanHtml } = extractImageFromHtml(body);
                    groupedSections.push({
                        type: "section",
                        title: rawSectionTitle,
                        content: [{ type: "html", value: cleanHtml }],
                        image,
                        alt,
                    });
                }
            }
        }
        if (groupedSections.length > 0) {
            return { sections: groupedSections, htmlFallback: "" };
        }
    }

    return { sections: [], htmlFallback: articleContent };
}

async function buildAndUploadLocaleCopy(
    client: SupabaseClient,
    openai: OpenAI,
    expert: { slug: string; nom_entreprise: string; ville: string },
    article: {
        slug: string;
        title: string;
        introduction: string | null;
        content: string | null;
        jsonContent: any;
        mainImage: string | null;
        altText: string | null;
        videoUrl?: string | null;
        targetCity: string | null;
        metaDesc: string | null;
        faq: any;
        publishedAt: Date | string | null;
        updatedAt: Date | string;
    },
    locale: TargetLocale
): Promise<void> {
    const { sections: sourceSections, htmlFallback: sourceHtmlFallback } =
        parseSourceSections(article);

    const targetCity = article.targetCity || expert.ville || null;
    const rawLocalSEO: LocalContextData | null = targetCity
        ? getLocalSEOContext(targetCity)
        : null;

    const rawFaqs = Array.isArray(article.faq) ? article.faq : [];
    const effectiveSourceFaqs =
        rawFaqs.length > 0
            ? rawFaqs.map((f: any) => ({
                  question: String(f.question || f.q || ""),
                  response: String(f.response || f.r || ""),
              }))
            : targetCity
              ? [
                    {
                        question: `HVAC & Ducted Air Conditioning — ${targetCity}`,
                        response: `In ${targetCity}, modern ducted heat pumps and air conditioning systems are engineered for high energy efficiency and all-season thermal comfort.`,
                    },
                ]
              : [];

    const translatableInput = {
        title: article.title,
        metaDesc: article.metaDesc || article.introduction?.slice(0, 160) || article.title,
        altText: article.altText || article.title,
        introduction: article.introduction || "",
        sections: sourceSections.map((sec) =>
            sec.type === "video"
                ? { type: "video" }
                : {
                      type: "section",
                      title: sec.title || "",
                      alt: sec.alt || "",
                      items: (sec.content || []).map((c) => c.value),
                  }
        ),
        htmlFallback: sourceSections.length === 0 ? sourceHtmlFallback : "",
        localSEO: rawLocalSEO
            ? {
                  catchphrase: rawLocalSEO.catchphrase,
                  housingTip: rawLocalSEO.housingTip,
                  climateZone: rawLocalSEO.climateZone,
                  keyPoints: rawLocalSEO.keyPoints,
              }
            : null,
        faqs: effectiveSourceFaqs,
    };

    const targetLanguage = LOCALE_NAMES[locale];
    const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        temperature: 0.1,
        response_format: { type: "json_object" },
        max_tokens: 4096,
        messages: [
            {
                role: "system",
                content: `You are an elite multilingual HVAC SEO editor & translator.
Translate all string values in the input JSON into natural, professional ${targetLanguage}.
Rules:
1. Keep the EXACT same JSON structure and array lengths ("sections", "items", "faqs", "keyPoints").
2. Add a top-level string field "seoMetaTitle" (50-65 chars, optimized for Google SEO in ${targetLanguage}).
3. Optimize "metaDesc" (135-158 chars, compelling SEO meta description in ${targetLanguage}) and "altText" (descriptive SEO image alt text in ${targetLanguage}).
4. Preserve company names (e.g. "${expert.nom_entreprise}", "Daikin", "Mitsubishi", "Airzone"), city names (e.g. "${targetCity || ""}"), numbers, and any HTML tags (<p>, <h3>, <ul>, <li>, <strong>, <em>, <a>) without altering tag names or href/src attributes.
5. Output valid JSON only.`,
            },
            {
                role: "user",
                content: JSON.stringify(translatableInput),
            },
        ],
    });

    const rawJson = completion.choices[0]?.message?.content?.trim();
    if (!rawJson) return;
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed.title !== "string") return;

    const finalSections: StoredTranslatedSection[] = sourceSections.map((srcSec, idx) => {
        if (srcSec.type === "video") {
            return { type: "video", value: srcSec.value };
        }
        const trSec = Array.isArray(parsed.sections) ? parsed.sections[idx] : null;
        const trItems = Array.isArray(trSec?.items) ? trSec.items : [];
        return {
            type: "section",
            title:
                typeof trSec?.title === "string" && trSec.title.trim()
                    ? trSec.title
                    : srcSec.title,
            image: srcSec.image ?? null, // Original photo URL preserved 100%
            alt:
                typeof trSec?.alt === "string" && trSec.alt.trim()
                    ? trSec.alt
                    : srcSec.alt ?? null,
            content: (srcSec.content || []).map((srcItem, itemIdx) => ({
                type: srcItem.type,
                value:
                    typeof trItems[itemIdx] === "string" && trItems[itemIdx].trim()
                        ? trItems[itemIdx]
                        : srcItem.value,
            })),
        };
    });

    const finalHtmlFallback =
        typeof parsed.htmlFallback === "string" && parsed.htmlFallback.trim()
            ? parsed.htmlFallback
            : sourceHtmlFallback;

    const bodyParts: string[] = [];
    for (const sec of finalSections) {
        if (sec.title) bodyParts.push(sec.title);
        for (const c of sec.content || []) {
            bodyParts.push(c.value.replace(/<[^>]+>/g, " "));
        }
    }
    const articleBodyText = (
        bodyParts.join(" ").trim() || finalHtmlFallback.replace(/<[^>]+>/g, " ").trim()
    ).slice(0, 5000);

    const finalTitle = parsed.title || article.title;
    const finalIntro = parsed.introduction || article.introduction || null;

    const payload = {
        version: 1,
        locale,
        slug: article.slug,
        expertSlug: expert.slug,
        sourceUpdatedAt: new Date(article.updatedAt).toISOString(),
        publishedAt: article.publishedAt
            ? new Date(article.publishedAt).toISOString()
            : null,
        title: finalTitle,
        seoMetaTitle:
            typeof parsed.seoMetaTitle === "string" && parsed.seoMetaTitle.trim()
                ? parsed.seoMetaTitle.trim()
                : `${finalTitle} - ${expert.nom_entreprise} | DuctedExpert.com`,
        metaDesc: (
            parsed.metaDesc ||
            finalIntro?.slice(0, 158) ||
            `${finalTitle} - ${expert.nom_entreprise}`
        ).slice(0, 165),
        altText: parsed.altText || article.altText || finalTitle,
        mainImage: article.mainImage || null,
        videoUrl: article.videoUrl || null,
        targetCity,
        introduction: finalIntro,
        groupedSections: finalSections,
        htmlFallback: finalHtmlFallback,
        articleBodyText,
        localSEO: rawLocalSEO
            ? {
                  cityName: rawLocalSEO.cityName,
                  department: rawLocalSEO.department,
                  re2020Zone: rawLocalSEO.re2020Zone,
                  summerPeakTemp: rawLocalSEO.summerPeakTemp,
                  winterMinTemp: rawLocalSEO.winterMinTemp,
                  copEst: rawLocalSEO.copEst,
                  seerEst: rawLocalSEO.seerEst,
                  estimatedSavingsPct: rawLocalSEO.estimatedSavingsPct,
                  catchphrase: parsed.localSEO?.catchphrase || rawLocalSEO.catchphrase,
                  housingTip: parsed.localSEO?.housingTip || rawLocalSEO.housingTip,
                  climateZone: parsed.localSEO?.climateZone || rawLocalSEO.climateZone,
                  keyPoints:
                      Array.isArray(parsed.localSEO?.keyPoints) &&
                      parsed.localSEO.keyPoints.length > 0
                          ? parsed.localSEO.keyPoints
                          : rawLocalSEO.keyPoints,
              }
            : null,
        faqs:
            Array.isArray(parsed.faqs) && parsed.faqs.length > 0
                ? parsed.faqs.map((f: any, i: number) => ({
                      question: String(f?.question || effectiveSourceFaqs[i]?.question || ""),
                      response: String(f?.response || effectiveSourceFaqs[i]?.response || ""),
                  }))
                : effectiveSourceFaqs,
    };

    const storagePath = `articles/${locale}/${expert.slug}/${article.slug}.json`;
    await client.storage.from(BUCKET_NAME).upload(
        storagePath,
        Buffer.from(JSON.stringify(payload), "utf-8"),
        {
            contentType: "application/json; charset=utf-8",
            cacheControl: "3600",
            upsert: true,
        }
    );
}

export async function syncArticleAcrossAllLocales(
    expert: { slug: string; nom_entreprise: string; ville: string },
    article: {
        slug: string;
        title: string;
        introduction: string | null;
        content: string | null;
        jsonContent: any;
        mainImage: string | null;
        altText: string | null;
        videoUrl?: string | null;
        targetCity: string | null;
        metaDesc: string | null;
        faq: any;
        publishedAt: Date | string | null;
        updatedAt: Date | string;
    }
): Promise<void> {
    const client = getStorageWriteClient();
    const apiKey = process.env.OPENAI_API_KEY;
    if (!client || !apiKey) return;

    const openai = new OpenAI({ apiKey });
    await Promise.allSettled(
        TARGET_LOCALES.map((locale) =>
            buildAndUploadLocaleCopy(client, openai, expert, article, locale)
        )
    );
}

export async function deleteArticleAcrossAllLocales(
    expertSlug: string,
    articleSlug: string
): Promise<void> {
    try {
        const client = getStorageWriteClient();
        if (!client) return;
        const paths = TARGET_LOCALES.map(
            (locale) => `articles/${locale}/${expertSlug}/${articleSlug}.json`
        );
        await client.storage.from(BUCKET_NAME).remove(paths);
    } catch {
        // Non-blocking cleanup
    }
}
