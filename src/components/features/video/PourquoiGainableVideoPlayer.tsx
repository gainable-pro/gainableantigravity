"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { Volume2, VolumeX } from "lucide-react";
import { useCountry } from "@/components/layout/country-provider";
import { Button } from "@/components/ui/button";
import { DemoModal } from "@/components/features/demo/DemoModal";

function VideoPlayerInner() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isMuted, setIsMuted] = useState(false);
    // 0 = Vidéo courte 30s (en premier), 1 = Vidéo longue 1 min (juste après), toutes deux en format paysage 16:9
    const [stepIndex, setStepIndex] = useState<0 | 1>(0);
    const { isMaroc, language } = useCountry();

    const isDarija = isMaroc && language === "ar";

    const shortSrc = isDarija
        ? "/videos/gainable-expert-short-ma-darija.mp4"
        : "/videos/gainable-expert-short-fr.mp4";
    const shortPoster = isDarija
        ? "/videos/gainable-expert-short-ma-darija-poster.jpg"
        : "/gainable-fr-label-qualite-climatisation-rge.png";

    const longSrc = isDarija
        ? "/videos/gainable-ma-morocco.mp4"
        : "/videos/gainable-lancement-motion.mp4?v=2";
    const longPoster = isDarija
        ? "/videos/gainable-ma-morocco-poster.jpg"
        : "/images/thumbnail-onboarding-frame.jpg";

    const activeSrc = stepIndex === 0 ? shortSrc : longSrc;
    const activePoster = stepIndex === 0 ? shortPoster : longPoster;

    // Schema.org VideoObject
    const videoSchema = isMaroc
        ? {
              "@context": "https://schema.org",
              "@type": "VideoObject",
              name:
                  language === "ar"
                      ? "Gainable.ma | المنصة الرسمية لخبراء التكييف المركزي والمخفي في المغرب"
                      : "Gainable.ma | La Plateforme des Experts Climatisation Gainable & VRV au Maroc",
              description:
                  language === "ar"
                      ? "اكتشف كيف تربط منصة Gainable.ma أصحاب المشاريع والفلل في المغرب بأفضل مقاولي ومكاتب دراسات التكييف والتبريد المعتمدين."
                      : "Découvrez comment Gainable.ma connecte les propriétaires et professionnels au Maroc aux meilleurs installateurs de gainable et VRV.",
              thumbnailUrl: ["https://www.gainable.ma/videos/gainable-ma-morocco-poster.jpg"],
              uploadDate: "2026-11-29T08:00:00+01:00",
              duration: "PT1M50S",
              contentUrl: "https://www.gainable.ma/videos/gainable-ma-morocco.mp4",
              embedUrl: "https://www.gainable.ma/videos/gainable-ma-morocco.mp4",
              inLanguage: language === "ar" ? "ar-MA" : "fr-MA",
          }
        : {
              "@context": "https://schema.org",
              "@type": "VideoObject",
              name: "Pourquoi Gainable.fr | La plateforme des experts de la climatisation gainable",
              description:
                  "Présentation officielle de Gainable.fr (30 secondes puis présentation complète) pour les professionnels du génie climatique et de la climatisation.",
              thumbnailUrl: ["https://www.gainable.fr/images/thumbnail-onboarding-frame.jpg"],
              uploadDate: "2026-11-04T08:00:00+01:00",
              duration: "PT1M47S",
              contentUrl: "https://www.gainable.fr/videos/gainable-expert-short-fr.mp4",
              embedUrl: "https://www.gainable.fr/videos/gainable-expert-short-fr.mp4",
              inLanguage: "fr-FR",
          };

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        let isSubscribed = true;
        video.load();

        const startPlayback = () => {
            if (!isSubscribed) return;
            video.muted = isMuted;
            video.volume = 0.85;

            const playPromise = video.play();
            if (playPromise !== undefined) {
                playPromise
                    .then(() => {
                        if (isSubscribed) setIsMuted(video.muted);
                    })
                    .catch(() => {
                        if (isSubscribed) {
                            video.muted = true;
                            setIsMuted(true);
                            video.play().catch(() => {});
                        }
                    });
            }
        };

        if (video.readyState >= 2) {
            startPlayback();
        } else {
            video.addEventListener("canplay", startPlayback, { once: true });
            video.addEventListener("loadeddata", startPlayback, { once: true });
        }

        return () => {
            isSubscribed = false;
            video.removeEventListener("canplay", startPlayback);
            video.removeEventListener("loadeddata", startPlayback);
        };
    }, [activeSrc]);

    // Unmute automatically on the very first user interaction if browser forced muted start
    useEffect(() => {
        const handleFirstInteraction = () => {
            const video = videoRef.current;
            if (video && video.muted) {
                video.muted = false;
                video.volume = 0.85;
                setIsMuted(false);
            }
            window.removeEventListener("click", handleFirstInteraction);
            window.removeEventListener("touchstart", handleFirstInteraction);
        };

        window.addEventListener("click", handleFirstInteraction);
        window.addEventListener("touchstart", handleFirstInteraction);

        return () => {
            window.removeEventListener("click", handleFirstInteraction);
            window.removeEventListener("touchstart", handleFirstInteraction);
        };
    }, []);

    const toggleSound = (e: React.MouseEvent) => {
        e.stopPropagation();
        const video = videoRef.current;
        if (!video) return;

        if (video.muted) {
            video.muted = false;
            video.volume = 0.85;
            video.play().catch(() => {});
            setIsMuted(false);
        } else {
            video.muted = true;
            setIsMuted(true);
        }
    };

    const handleEnded = () => {
        // Enchaîne automatiquement : vidéo 30s (0) -> vidéo longue 1 min (1) -> vidéo 30s (0)
        setStepIndex((prev) => (prev === 0 ? 1 : 0));
    };

    const unmuteLabel = isDarija ? "تشغيل الصوت 🔊" : "Activer le son 🔊";
    const soundOnLabel = isDarija ? "الصوت يعمل" : "Son activé";

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(videoSchema) }}
            />

            {/* Deux boutons d'action AU-DESSUS de la vidéo : Inscription & Demander une démo gratuite */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-6">
                <Button
                    asChild
                    className="w-full sm:w-auto bg-[#D59B2B] hover:bg-[#b88622] text-white text-base sm:text-lg px-8 py-6 rounded-xl font-bold shadow-lg transition-transform hover:scale-105"
                >
                    <Link href="/inscription">Inscription</Link>
                </Button>
                <DemoModal
                    buttonText="Demander une démo gratuite"
                    buttonClassName="w-full sm:w-auto bg-[#1F2D3D] hover:bg-slate-800 text-white text-base sm:text-lg px-8 py-6 rounded-xl font-bold shadow-lg transition-transform hover:scale-105 border-none"
                />
            </div>

            {/* Grand format paysage 16:9 identique à la page Expert Vérifié (/labels), lecture enchaînée 30s -> 1 min */}
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-2xl bg-black border border-slate-200">
                <video
                    ref={videoRef}
                    key={activeSrc}
                    onEnded={handleEnded}
                    className="w-full h-full object-contain mx-auto block"
                    autoPlay
                    playsInline
                    preload="auto"
                    controls
                    poster={activePoster}
                >
                    <source src={activeSrc} type="video/mp4" />
                    Votre navigateur ne prend pas en charge la vidéo.
                </video>

                {/* Bouton son flottant */}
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
