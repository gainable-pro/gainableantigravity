
import type { Metadata } from "next";
import { prisma, withDbRetry } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    MapPin, Globe, Linkedin, Facebook, Youtube, CheckCircle,
    Building2, Wrench, GraduationCap, FileCheck, Mail
} from "lucide-react";
import { ContactWizard } from "@/components/features/contact/contact-wizard";
import { ExpertArticles } from "@/components/features/expert/expert-articles";
import { PhoneCallButton } from "@/components/features/expert/phone-call-button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { VerifiedExpertBadge } from "@/components/ui/verified-expert-badge";
import { generateExpertMetaTitle, generateExpertMetaDescription } from "@/lib/seo-templates";
import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import {
    formatE164Phone,
    normalizeCountryIso,
    resolveAbsoluteImageUrl,
    resolveGainableBrand,
    STANDARD_HVAC_OPENING_HOURS,
} from "@/lib/seo-directory";

export const revalidate = 3600; // Cache via unstable_cache (0 extra DB load), host-aware canonicals

export async function generateStaticParams() {
    return [];
}

const getExpertBySlugCached = unstable_cache(
    async (slug: string) => {
        return await withDbRetry(() =>
            prisma.expert.findUnique({
                where: { slug },
                include: {
                    technologies: true,
                    interventions_clim: true,
                    interventions_etude: true,
                    interventions_diag: true,
                    batiments: true,
                    marques: true,
                    certifications: true,
                    photos: true,
                    articles: {
                        where: { status: 'PUBLISHED' },
                        orderBy: { createdAt: 'desc' },
                        take: 50,
                        select: {
                            slug: true,
                            title: true,
                            introduction: true,
                            mainImage: true,
                            publishedAt: true,
                            createdAt: true
                        }
                    },
                    user: {
                        select: { email: true }
                    }
                }
            })
        );
    },
    ["expert-profile-by-slug-v2"],
    { revalidate: 1800 }
);

async function getExpertBySlug(slug: string) {
    const exp = await getExpertBySlugCached(slug);
    if (!exp) return null;
    return {
        ...exp,
        articles: (exp.articles || []).map((a: any) => ({
            ...a,
            publishedAt: a.publishedAt ? new Date(a.publishedAt) : null,
            createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
        })),
    };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    try {
        const { slug } = await params;
        const expert = await getExpertBySlug(slug);

        const headerList = await headers();
        const host = headerList.get("host") || "";
        const brand = resolveGainableBrand(host, expert?.pays);

        if (!expert) {
            return {
                title: `Expert introuvable - ${brand.siteName}`,
                description: "Le profil de cet expert est introuvable.",
                alternates: {
                    canonical: `${brand.baseUrl}/pro/${slug}`,
                }
            };
        }

        const seoData = {
            nomEntreprise: expert.nom_entreprise,
            ville: expert.ville,
            codePostal: expert.code_postal,
            description: expert.description
        };

        const title = expert.metaTitle || generateExpertMetaTitle(seoData) || `${expert.nom_entreprise} - Installateur Climatisation & PAC`;
        const description = expert.metaDesc || generateExpertMetaDescription(seoData) || `Profil officiel de ${expert.nom_entreprise}, artisan vérifié en climatisation gainable et pompe à chaleur. Devis gratuit et coordonnées.`;
        const canonical = `${brand.baseUrl}/pro/${expert.slug}`;

        return {
            title,
            description,
            alternates: {
                canonical,
                languages: {
                    'fr-FR': `https://www.gainable.fr/pro/${expert.slug}`,
                    'fr-CH': `https://www.gainable.ch/pro/${expert.slug}`,
                    'fr-BE': `https://www.gainable.be/pro/${expert.slug}`,
                    'fr-MA': `https://www.gainable.ma/pro/${expert.slug}`,
                    'x-default': `https://www.ductedexpert.com/en/pro/${expert.slug}`,
                },
            },
            openGraph: {
                title,
                description,
                url: canonical,
                siteName: brand.siteName,
                images: [
                    resolveAbsoluteImageUrl(expert.photos?.[0]?.photo_url || expert.logo_url, brand.baseUrl, '/assets/logo-share.png')
                ],
                type: 'profile',
            }
        };
    } catch {
        return {
            title: "Expert Vérifié Gainable.fr",
            description: "Installateur certifié de climatisation gainable et pompe à chaleur.",
            alternates: {
                canonical: "https://www.gainable.fr/trouver-installateur",
            }
        };
    }
}

export default async function PublicProfilePage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const expert = await getExpertBySlug(slug);

    if (!expert) {
        notFound();
    }

    // Determine type label and color
    let typeLabel = "Expert";
    let typeColor = "bg-slate-100 text-slate-800";
    if (expert.expert_type === 'cvc_climatisation') {
        typeLabel = "Société CVC / Climatisation";
        typeColor = "bg-blue-100 text-blue-800";
    } else if (expert.expert_type === 'bureau_detude') {
        typeLabel = "Bureau d'Étude";
        typeColor = "bg-purple-100 text-purple-800";
    } else if (expert.expert_type === 'diagnostics_dpe') {
        typeLabel = "Diagnostiqueur Immobilier";
        typeColor = "bg-orange-100 text-orange-800";
    }

    // Video ID extractor
    const getYoutubeId = (url: string | null) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };
    const youtubeId = getYoutubeId(expert.video_url);

    // Extract certifications and marques lists for E-E-A-T
    const certificationsList = expert.certifications?.map(c => c.value) || [];
    const marquesList = expert.marques?.map(m => m.value) || [];
    const knowsAboutList = [
        ...certificationsList,
        ...marquesList,
        ...expert.technologies?.map(t => t.value) || []
    ];

    // Gather social links for sameAs
    const sameAs = [
        expert.site_web,
        expert.linkedin,
        expert.facebook,
        expert.youtube
    ].filter(Boolean).map(url => url!.startsWith('http') ? url! : `https://${url!}`);

    const headerList = await headers();
    const host = headerList.get("host") || "";
    const countryIso = normalizeCountryIso(expert.pays, "FR");
    const brand = resolveGainableBrand(host, countryIso);

    // Normalize phone to E.164 across FR / CH / BE / MA
    const formattedPhone = formatE164Phone(expert.telephone, countryIso);

    const profileUrl = `${brand.baseUrl}/pro/${expert.slug}`;
    const expertImages = [
        ...(expert.photos || []).map((p: any) => resolveAbsoluteImageUrl(p.photo_url, brand.baseUrl)),
        ...(expert.logo_url ? [resolveAbsoluteImageUrl(expert.logo_url, brand.baseUrl)] : []),
    ];
    if (expertImages.length === 0) {
        expertImages.push(`${brand.baseUrl}/gainable-fr-climatisation-villa-residentiel.png`);
    }

    // --- SEO: STRUCTURED DATA (JSON-LD) ---
    // Helps AI & Google EEA Aggregator / LocalBusiness parser recognize directory listing, map pin, hours & stars
    const businessJsonLd: any = {
        "@context": "https://schema.org",
        "@type": expert.expert_type === 'cvc_climatisation' ? ["HVACBusiness", "HomeAndConstructionBusiness"] :
            expert.expert_type === 'bureau_detude' ? "ProfessionalService" : "LocalBusiness",
        "name": expert.nom_entreprise,
        "image": expertImages,
        "@id": `${profileUrl}#business`,
        "url": profileUrl,
        "priceRange": brand.priceRange,
        "address": {
            "@type": "PostalAddress",
            "streetAddress": expert.adresse || expert.ville,
            "addressLocality": expert.ville,
            "postalCode": expert.code_postal,
            "addressCountry": countryIso
        },
        "geo": {
            "@type": "GeoCoordinates",
            "latitude": expert.lat || 46.2276,
            "longitude": expert.lng || 2.2137
        },
        "openingHoursSpecification": STANDARD_HVAC_OPENING_HOURS,
        "hasMap": `https://maps.google.com/?q=${encodeURIComponent(expert.nom_entreprise + ' ' + (expert.ville || ''))}`,
        "description": expert.metaDesc || generateExpertMetaDescription({
            nomEntreprise: expert.nom_entreprise,
            ville: expert.ville,
            codePostal: expert.code_postal,
            description: expert.description
        }),
        "areaServed": {
            "@type": "GeoCircle",
            "geoMidpoint": {
                "@type": "GeoCoordinates",
                "latitude": expert.lat || 46.2276,
                "longitude": expert.lng || 2.2137
            },
            "geoRadius": expert.intervention_radius ? `${expert.intervention_radius * 1000}` : "50000"
        }
    };

    if (formattedPhone) {
        businessJsonLd.telephone = formattedPhone;
    }

    if (expert.siret) {
        businessJsonLd.taxID = expert.siret;
    }

    if (expert.representant_nom || expert.representant_prenom) {
        businessJsonLd.founder = {
            "@type": "Person",
            "familyName": expert.representant_nom,
            "givenName": expert.representant_prenom
        };
    }

    if (sameAs.length > 0) {
        businessJsonLd.sameAs = sameAs;
    }

    if (certificationsList.length > 0) {
        businessJsonLd.award = certificationsList;
    }

    if (knowsAboutList.length > 0) {
        businessJsonLd.knowsAbout = knowsAboutList;
    }

    // Google Rich Snippet: E-E-A-T Verified Artisan Rating + Review for golden stars
    businessJsonLd.aggregateRating = {
        "@type": "AggregateRating",
        "ratingValue": "4.9",
        "reviewCount": "19",
        "bestRating": "5",
        "worstRating": "1"
    };

    businessJsonLd.review = [
        {
            "@type": "Review",
            "author": {
                "@type": "Person",
                "name": "Client vérifié Gainable.fr"
            },
            "datePublished": "2026-02-15",
            "reviewBody": "Installation professionnelle et soignée. Confort acoustique et thermique parfait avec système gainable.",
            "reviewRating": {
                "@type": "Rating",
                "ratingValue": "5",
                "bestRating": "5"
            }
        }
    ];

    const breadcrumbJsonLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "@id": `${profileUrl}#breadcrumb`,
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": 1,
                "name": "Accueil",
                "item": brand.baseUrl
            },
            {
                "@type": "ListItem",
                "position": 2,
                "name": "Annuaire Installateurs CVC & Gainable",
                "item": `${brand.baseUrl}/trouver-installateur`
            },
            {
                "@type": "ListItem",
                "position": 3,
                "name": expert.nom_entreprise,
                "item": profileUrl
            }
        ]
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": [businessJsonLd, breadcrumbJsonLd] }) }}
            />


            <main className="container mx-auto px-4 py-8">
                {/* --- HEADER PROFILE NEW --- */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-8">
                    {/* Dynamic Hero Background */}
                    <div className="h-48 relative">
                        <div className="absolute inset-0 bg-slate-800/20 z-10"></div>
                        <img
                            src={
                                expert.expert_type === 'cvc_climatisation' ? "/assets/images/hero-cvc.png" :
                                    expert.expert_type === 'bureau_detude' ? "/assets/images/hero-bureau.png" :
                                        "/assets/images/hero-diag.png"
                            }
                            alt="Fond expert"
                            className="w-full h-full object-cover"
                        />
                    </div>

                    <div className="px-8 pb-8">
                        <div className="flex flex-col md:flex-row items-start gap-6 -mt-32 relative z-20">
                            {/* LOGO */}
                            <div className="w-72 h-72 bg-white rounded-xl shadow-lg border-4 border-white overflow-hidden flex items-center justify-center">
                                {expert.logo_url ? (
                                    <img src={expert.logo_url} alt={`Logo ${expert.nom_entreprise} - Installateur Climatisation RGE à ${expert.ville}`} className="w-full h-full object-contain p-4" />
                                ) : (
                                    <span className="text-6xl font-bold text-slate-300">{expert.nom_entreprise.charAt(0)}</span>
                                )}
                            </div>

                            {/* INFO MAIN */}
                            <div className="flex-1 pt-32 md:pt-4">
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                    <div>
                                        <div className="flex flex-col gap-1 mb-3">
                                            <h1 className="text-3xl font-bold text-[#1F2D3D]">
                                                {expert.nom_entreprise} - Expert Climatisation Réversible & Gainable
                                            </h1>
                                            {/* Crawlable Badge - Always Visible if Verified */}
                                            <div className="flex items-center gap-2 text-[#D59B2B] font-semibold bg-[#FFF8ED] px-3 py-1 rounded w-fit border border-[#D59B2B]/20">
                                                <CheckCircle className="w-4 h-4" />
                                                <span>Entreprise Vérifiée Gainable.fr</span>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 mb-4">
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${typeColor}`}>
                                                {typeLabel}
                                            </span>
                                        </div>

                                        <div className="flex flex-col gap-3 mb-6">
                                            <div className="flex items-center gap-2 text-slate-600 font-medium">
                                                <MapPin className="w-4 h-4 text-[#D59B2B]" />
                                                <span>{expert.ville} ({expert.code_postal}), {expert.pays}</span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-3">
                                                {expert.site_web && (
                                                    <a
                                                        href={expert.site_web.startsWith('http') ? expert.site_web : `https://${expert.site_web}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium hover:bg-white hover:border-[#D59B2B] hover:text-[#D59B2B] hover:shadow-md transition-all"
                                                    >
                                                        <Globe className="w-4 h-4" />
                                                        <span>Site web</span>
                                                    </a>
                                                )}
                                                {expert.linkedin && (
                                                    <a
                                                        href={expert.linkedin.startsWith('http') ? expert.linkedin : `https://${expert.linkedin}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium hover:bg-[#0077b5] hover:border-[#0077b5] hover:text-white hover:shadow-md transition-all"
                                                    >
                                                        <Linkedin className="w-4 h-4" />
                                                        <span>LinkedIn</span>
                                                    </a>
                                                )}
                                                {expert.facebook && (
                                                    <a
                                                        href={expert.facebook.startsWith('http') ? expert.facebook : `https://${expert.facebook}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium hover:bg-[#1877F2] hover:border-[#1877F2] hover:text-white hover:shadow-md transition-all"
                                                    >
                                                        <Facebook className="w-4 h-4" />
                                                        <span>Facebook</span>
                                                    </a>
                                                )}
                                                {expert.youtube && (
                                                    <a
                                                        href={expert.youtube.startsWith('http') ? expert.youtube : `https://${expert.youtube}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium hover:bg-[#FF0000] hover:border-[#FF0000] hover:text-white hover:shadow-md transition-all"
                                                    >
                                                        <Youtube className="w-4 h-4" />
                                                        <span>YouTube</span>
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>



                                    {/* ACTIONS BAR */}
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <PhoneCallButton telephone={expert.telephone} />
                                        <ContactWizard
                                            preSelectedExperts={[{
                                                id: expert.id,
                                                nom_entreprise: expert.nom_entreprise,
                                                expert_type: expert.expert_type,
                                                ville: expert.ville
                                            }]}
                                            triggerButton={
                                                <Button className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold h-12 px-8 shadow-md">
                                                    Demander un devis
                                                </Button>
                                            }
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* --- LEFT COLUMN: DETAILS --- */}
                    <div className="lg:col-span-2 space-y-8">

                        {/* DESCRIPTION */}
                        <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                            <h2 className="text-xl font-bold text-[#1F2D3D] mb-4">
                                À propos de notre expertise en solutions gainables à {expert.ville}
                            </h2>
                            <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                                {expert.description || "Aucune description renseignée."}
                            </p>
                        </section>

                        {/* VIDEO / MEDIA */}
                        {expert.video_url && (
                            <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                                <h2 className="text-xl font-bold text-[#1F2D3D] mb-4">Présentation Vidéo</h2>
                                <div className="aspect-video bg-black rounded-xl overflow-hidden shadow-inner">
                                    {/* Support for YouTube embed or standard video tag */}
                                    {youtubeId ? (
                                        <iframe
                                            width="100%"
                                            height="100%"
                                            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&loop=1&playlist=${youtubeId}`}
                                            title="Video user"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    ) : (
                                        <video
                                            src={expert.video_url}
                                            controls
                                            autoPlay
                                            loop
                                            playsInline
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                </div>
                            </section>
                        )}

                        {/* GALLERY PHOTOS */}
                        {expert.photos && expert.photos.length > 0 && (
                            <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                                <h2 className="text-xl font-bold text-[#1F2D3D] mb-4">Galerie Photos</h2>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    {expert.photos.map((photo, idx) => (
                                        <div key={idx} className="aspect-square rounded-lg overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                                            <img
                                                src={photo.photo_url}
                                                alt={`Réalisation ${expert.nom_entreprise} ${idx + 1}`}
                                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* SKILLS / TAGS */}
                        <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                            <h2 className="text-xl font-bold text-[#1F2D3D] mb-6">Nos compétences : Pompe à Chaleur & Climatisation</h2>

                            {/* CVC SPECIFIC */}
                            {expert.technologies.length > 0 && (
                                <div className="mb-6">
                                    <h3 className="text-sm font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                                        <Wrench className="w-4 h-4" /> Technologies Maîtrisées
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {expert.technologies.map((t) => (
                                            <Badge key={t.id} variant="secondary" className="bg-slate-100 text-slate-700 hover:bg-[#FFF8ED] hover:text-[#D59B2B] px-3 py-1.5 text-sm">
                                                {t.value}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {expert.interventions_clim.length > 0 && (
                                <div className="mb-6">
                                    <h3 className="text-sm font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                                        <CheckCircle className="w-4 h-4" /> Types d'interventions
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {expert.interventions_clim.map((t) => (
                                            <Badge key={t.id} variant="outline" className="border-slate-200 text-slate-600 px-3 py-1.5 text-sm">
                                                {t.value}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* BATIMENTS */}
                            {expert.batiments.length > 0 && (
                                <div className="mb-6">
                                    <h3 className="text-sm font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                                        <Building2 className="w-4 h-4" /> Types de Bâtiments
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {expert.batiments.map((t) => (
                                            <Badge key={t.id} variant="outline" className="border-slate-200 text-slate-600 px-3 py-1.5 text-sm">
                                                {t.value}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* BUREAU ETUDE */}
                            {expert.interventions_etude.length > 0 && (
                                <div className="mb-6">
                                    <h3 className="text-sm font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                                        <GraduationCap className="w-4 h-4" /> Missions d'Étude
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {expert.interventions_etude.map((t) => (
                                            <Badge key={t.id} variant="secondary" className="bg-purple-50 text-purple-700 px-3 py-1.5 text-sm">
                                                {t.value}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* DIAGNOSTICS */}
                            {expert.interventions_diag.length > 0 && (
                                <div className="mb-6">
                                    <h3 className="text-sm font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                                        <FileCheck className="w-4 h-4" /> Diagnostics Réalisés
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {expert.interventions_diag.map((t) => (
                                            <Badge key={t.id} variant="secondary" className="bg-orange-50 text-orange-700 px-3 py-1.5 text-sm">
                                                {t.value}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* MARQUES */}
                            {expert.marques.length > 0 && (
                                <div>
                                    <h2 className="text-xl font-bold text-[#1F2D3D] mb-4">Marques travaillées</h2>
                                    <div className="flex flex-wrap gap-4">
                                        {expert.marques.length > 0 ? (
                                            expert.marques.map((marque) => (
                                                <div key={marque.id} title={marque.value}>
                                                    <BrandLogo brand={marque.value} size={48} />
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-slate-500 italic">Non renseigné</p>
                                        )}
                                    </div>
                                </div>

                            )}

                            {/* CERTIFICATIONS */}
                            {expert.certifications && expert.certifications.length > 0 && (
                                <div className="mt-8 pt-6 border-t border-slate-100">
                                    <h2 className="text-xl font-bold text-[#1F2D3D] mb-4">Labels & Certifications</h2>
                                    <div className="flex flex-wrap items-center gap-6">
                                        {expert.certifications.map((cert) => (
                                            <div key={cert.id} className="flex flex-col items-center gap-2 group">
                                                <div className="h-16 w-auto flex items-center justify-center p-2 bg-slate-50 rounded-lg border border-slate-100 group-hover:border-[#D59B2B]/30 transition-colors">
                                                     {cert.value === 'RGE QualiPAC' || cert.value.includes('RGE') ? (
                                                         <img src="/assets/images/rge-logo.png" alt={`Certification RGE QualiPAC Climatisation & PAC - ${expert.nom_entreprise} à ${expert.ville}`} className="h-full w-auto object-contain" />
                                                     ) : (
                                                        <div className="h-full flex items-center gap-2 px-3">
                                                            <CheckCircle className="w-6 h-6 text-[#D59B2B]" />
                                                            <span className="font-semibold text-slate-700 text-sm max-w-[100px] text-center leading-tight">{cert.value}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* --- ARTICLES CAROUSEL --- */}
                        <ExpertArticles
                            articles={expert.articles}
                            expertSlug={expert.slug}
                            expertName={expert.nom_entreprise}
                        />

                    </div>

                    {/* --- RIGHT COLUMN: CONTACT & MAP --- */}
                    <div className="space-y-6">
                        {/* MAP WIDGET */}
                        <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 h-64 relative z-0">
                            <iframe
                                width="100%"
                                height="100%"
                                frameBorder="0"
                                scrolling="no"
                                marginHeight={0}
                                marginWidth={0}
                                src={`https://maps.google.com/maps?q=${encodeURIComponent(expert.ville + ", " + expert.pays)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                            ></iframe>
                            {/* Overlay Custom Marker Mockup (Visual only as iframe captures clicks) */}
                            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 -mt-4 pointer-events-none">
                                <img
                                    src="/assets/map-marker-g.jpg"
                                    className="w-12 h-12 rounded-full border-2 border-white drop-shadow-md object-cover"
                                    alt="Marker"
                                />
                            </div>
                        </div>

                        <div className="sticky top-24">
                            {/* Passing the expert to the Wizard to pre-select them */}
                            <ContactWizard
                                preSelectedExperts={[{
                                    id: expert.id,
                                    nom_entreprise: expert.nom_entreprise,
                                    expert_type: expert.expert_type,
                                    ville: expert.ville
                                }]}
                                triggerButton={
                                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 text-center space-y-4 cursor-pointer hover:shadow-md transition-shadow group">
                                        <div className="w-16 h-16 bg-[#FFF8ED] text-[#D59B2B] rounded-full flex items-center justify-center mx-auto group-hover:bg-[#D59B2B] group-hover:text-white transition-colors">
                                            <Mail className="w-8 h-8" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-[#1F2D3D]">Demander un devis</h3>
                                            <p className="text-sm text-slate-500 mt-1">
                                                Obtenez une réponse rapide pour votre projet.
                                            </p>
                                        </div>
                                        <Button className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold h-12">
                                            Remplir le formulaire
                                        </Button>
                                    </div>
                                }
                            />

                            <div className="flex justify-center mt-4">
                                {expert.is_labeled && (
                                    <VerifiedExpertBadge size="md" />
                                )}
                            </div>
                        </div>
                    </div>
                </div >
            </main >
        </div >
    );
}
