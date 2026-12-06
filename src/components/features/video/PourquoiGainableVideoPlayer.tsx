"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Volume2, VolumeX, ChevronDown } from "lucide-react";
import { useCountry } from "@/components/layout/country-provider";

function VideoPlayerInner() {
    const searchParams = useSearchParams();
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isMobile, setIsMobile] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const { isMaroc, language } = useCountry();

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    const [videoFormat, setVideoFormat] = useState<"presentation" | "short">(() =>
        searchParams?.get("v") === "short" ? "short" : "presentation"
    );

    useEffect(() => {
        if (searchParams?.get("v") === "short") {
            setVideoFormat("short");
        } else if (searchParams?.get("v") === "presentation") {
            setVideoFormat("presentation");
        }
    }, [searchParams]);

    // Vidéo spécifique (Short 30s Acquisition vs Présentation complète 1min) :
    let activeSrc = "/videos/gainable-lancement-motion.mp4?v=2";
    let activePoster = "/images/thumbnail-onboarding-frame.jpg";

    if (videoFormat === "short") {
        if (isMaroc && language === "ar") {
            activeSrc = "/videos/gainable-expert-short-ma-darija.mp4";
            activePoster = "/videos/gainable-expert-short-ma-darija-poster.jpg";
        } else {
            activeSrc = "/videos/gainable-expert-short-fr.mp4";
            activePoster = "/images/thumbnail-video-play.jpg";
        }
    } else if (isMaroc && language === "ar") {
        activeSrc = "/videos/gainable-ma-morocco.mp4";
        activePoster = "/videos/gainable-ma-morocco-poster.jpg";
    } else if (isMobile) {
        activeSrc = "/videos/gainable-lancement-motion-mobile.mp4?v=2";
    }

    // Google Video SEO Structured Data (Spécifique au Maroc quand isMaroc est vrai)
    const videoSchema = isMaroc ? {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        "name": language === "ar"
            ? "Gainable.ma | المنصة الرسمية لخبراء التكييف المركزي والمخفي في المغرب"
            : "Gainable.ma | La Plateforme des Experts Climatisation Gainable & VRV au Maroc",
        "description": language === "ar"
            ? "اكتشف كيف تربط منصة Gainable.ma أصحاب المشاريع والفلل في المغرب (الدار البيضاء، مراكش، الرباط، طنجة...) بأفضل مقاولي ومكاتب دراسات التكييف والتبريد المعتمدين."
            : "Découvrez comment Gainable.ma connecte les propriétaires et professionnels au Maroc (Casablanca, Marrakech, Rabat, Tanger...) aux meilleurs installateurs de gainable et VRV.",
        "thumbnailUrl": ["https://www.gainable.ma/videos/gainable-ma-morocco-poster.jpg"],
        "uploadDate": "2026-11-29T08:00:00+01:00",
        "duration": "PT1M50S",
        "contentUrl": "https://www.gainable.ma/videos/gainable-ma-morocco.mp4",
        "embedUrl": "https://www.gainable.ma/videos/gainable-ma-morocco.mp4",
        "inLanguage": language === "ar" ? "ar-MA" : "fr-MA",
        "regionsAllowed": ["MA", "FR"],
        "keywords": "Gainable Maroc, climatisation gainable Maroc, VRV Maroc, Daikin Maroc, climatiseur Casablanca, installation gainable Marrakech, AMPF Maroc",
        "publisher": {
            "@type": "Organization",
            "name": "Gainable.ma",
            "logo": {
                "@type": "ImageObject",
                "url": "https://www.gainable.ma/gainable-ma-logo-climatisation-maroc.png"
            }
        }
    } : {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        "name": "Pourquoi Gainable.fr | La plateforme des experts de la climatisation gainable",
        "description": "Présentation officielle de Gainable.fr pour les professionnels du génie climatique et de la climatisation gainable en France.",
        "thumbnailUrl": ["https://www.gainable.fr/images/thumbnail-onboarding-frame.jpg"],
        "uploadDate": "2026-11-04T08:00:00+01:00",
        "duration": "PT1M17S",
        "contentUrl": "https://www.gainable.fr/videos/gainable-lancement-motion.mp4",
        "embedUrl": "https://www.gainable.fr/videos/gainable-lancement-motion.mp4",
        "inLanguage": "fr-FR",
        "publisher": {
            "@type": "Organization",
            "name": "Gainable.fr",
            "logo": {
                "@type": "ImageObject",
                "url": "https://www.gainable.fr/gainable-fr-logo-officiel-climatisation.png"
            }
        }
    };

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        // Configure default sound to 70%
        video.muted = false;
        video.volume = 0.7;

        const startPlayback = async () => {
            try {
                await video.play();
                setIsPlaying(true);
                setIsMuted(video.muted);
            } catch (err) {
                // If browser blocks unmuted autoplay, fallback to muted autoplay
                video.muted = true;
                setIsMuted(true);
                try {
                    await video.play();
                    setIsPlaying(true);
                } catch (e) {}
            }
        };

        startPlayback();
    }, [searchParams, activeSrc]);

    // Unmute automatically to 70% on the very first user interaction
    useEffect(() => {
        const handleFirstInteraction = () => {
            const video = videoRef.current;
            if (video && video.muted) {
                video.muted = false;
                video.volume = 0.7;
                setIsMuted(false);
            }
            window.removeEventListener("click", handleFirstInteraction);
            window.removeEventListener("touchstart", handleFirstInteraction);
            window.removeEventListener("scroll", handleFirstInteraction);
        };

        window.addEventListener("click", handleFirstInteraction);
        window.addEventListener("touchstart", handleFirstInteraction);
        window.addEventListener("scroll", handleFirstInteraction);

        return () => {
            window.removeEventListener("click", handleFirstInteraction);
            window.removeEventListener("touchstart", handleFirstInteraction);
            window.removeEventListener("scroll", handleFirstInteraction);
        };
    }, []);

    const toggleSound = () => {
        const video = videoRef.current;
        if (!video) return;

        if (video.muted) {
            video.muted = false;
            video.volume = 0.7;
            setIsMuted(false);
        } else {
            video.muted = true;
            setIsMuted(true);
        }
    };

    const unmuteLabel = isMaroc && language === "ar" ? "تشغيل الصوت 🔊" : "Activer le son 🔊";
    const soundOnLabel = isMaroc && language === "ar" ? "الصوت يعمل" : "Son activé";

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(videoSchema) }}
            />
            <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
                <button
                    type="button"
                    onClick={() => setVideoFormat("short")}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                        videoFormat === "short"
                            ? "bg-[#D59B2B] text-white border-[#D59B2B] shadow-md"
                            : "bg-white text-[#1F2D3D] border-slate-300 hover:border-[#D59B2B]"
                    }`}
                >
                    ⚡ Vidéo Acquisition Rapide (30s)
                </button>
                <button
                    type="button"
                    onClick={() => setVideoFormat("presentation")}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                        videoFormat === "presentation"
                            ? "bg-[#1F2D3D] text-white border-[#1F2D3D] shadow-md"
                            : "bg-white text-[#1F2D3D] border-slate-300 hover:border-[#1F2D3D]"
                    }`}
                >
                    🎬 Présentation Complète (1 min)
                </button>
            </div>
            <div className={`relative ${videoFormat === "short" ? "max-w-sm mx-auto aspect-[9/16] max-h-[72vh]" : "aspect-video w-full"} rounded-2xl overflow-hidden shadow-2xl bg-black border border-slate-200`}>
                <video
                    ref={videoRef}
                    key={activeSrc}
                    className={`w-full h-full ${videoFormat === "short" ? "object-contain" : "object-cover"}`}
                    loop
                    playsInline
                    preload="auto"
                    controls
                    poster={activePoster}
                >
                    <source src={activeSrc} type="video/mp4" />
                    Votre navigateur ne prend pas en charge la vidéo.
                </video>

                {/* Floating Sound Toggle Pill */}
                <button
                    onClick={toggleSound}
                    type="button"
                    className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-[#1F2D3D]/90 hover:bg-[#1F2D3D] text-white text-xs sm:text-sm font-semibold px-3 py-2 sm:px-4 sm:py-2 rounded-full shadow-xl backdrop-blur-md transition-all duration-300 transform hover:scale-105 border border-white/20 cursor-pointer"
                >
                    {isMuted ? (
                        <>
                            <VolumeX className="w-4 h-4 text-[#D59B2B] animate-pulse" />
                            <span>{unmuteLabel}</span>
                        </>
                    ) : (
                        <>
                            <Volume2 className="w-4 h-4 text-emerald-400" />
                            <span>{soundOnLabel}</span>
                        </>
                    )}
                </button>
            </div>
        </>
    );
}

export function PourquoiGainableVideoPlayer() {
    return (
        <Suspense fallback={<div className="aspect-video w-full bg-slate-900 animate-pulse rounded-2xl" />}>
            <VideoPlayerInner />
        </Suspense>
    );
}
