"use client";

import { Play } from "lucide-react";
import { useCountry } from "@/components/layout/country-provider";

export function CareerPresentationVideo({ className = "" }: { className?: string }) {
  const { isMaroc, language } = useCountry();

  const isArabicMorocco = isMaroc && language === "ar";

  const title = isArabicMorocco
    ? "فيديو تقديم منصة Gainable.ma"
    : isMaroc
    ? "Vidéo de Présentation Gainable.ma"
    : "Vidéo de Présentation Gainable.fr";

  const subtitle = isArabicMorocco
    ? "اكتشف في الفيديو نموذج المنصة والقيمة المضافة لخبراء التكييف"
    : "Découvrez en vidéo la proposition de valeur et le concept de la plateforme";

  const videoSrc = isArabicMorocco
    ? "/videos/gainable-ma-morocco.mp4"
    : "/videos/gainable-lancement-motion.mp4?v=2";

  const poster = isArabicMorocco
    ? "/videos/gainable-ma-morocco-poster.jpg"
    : "/images/thumbnail-video-play.jpg";

  return (
    <div className={`bg-[#1F2D3D] rounded-3xl p-6 md:p-8 border border-slate-700 shadow-xl space-y-4 text-white ${className}`}>
      <div className="flex items-center gap-3 border-b border-slate-700 pb-4">
        <div className="w-10 h-10 rounded-2xl bg-[#D59B2B] text-white flex items-center justify-center font-bold shadow-md shrink-0">
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </div>
        <div>
          <h3 className="text-xl font-black text-white">{title}</h3>
          <p className="text-xs text-slate-300">{subtitle}</p>
        </div>
      </div>

      <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl">
        <video
          key={videoSrc}
          controls
          playsInline
          preload="metadata"
          poster={poster}
          className="w-full h-full object-cover"
        >
          <source src={videoSrc} type="video/mp4" />
          Votre navigateur ne supporte pas la lecture de la vidéo.
        </video>
      </div>
    </div>
  );
}
