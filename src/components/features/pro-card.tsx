"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { MapPin, Building2, Wrench, CheckCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { VerifiedExpertBadge } from "@/components/ui/verified-expert-badge";
import { useCountry } from "@/components/layout/country-provider";

interface ProCardProps {
    id: string;
    slug: string;
    name: string;
    city: string;
    country: string;
    expertTypes: string[];
    interventions: string[];
    technologies: string[];
    marques?: string[];
    logoUrl?: string;
    telephone?: string | null;
    // Selection Props
    isSelected?: boolean;
    onToggleSelect?: () => void;
    selectable?: boolean;
    actionButton?: React.ReactNode;
    // Label Prop
    isLabeled?: boolean;
    // Optimization
    priority?: boolean;
}

const EXPERT_TYPE_LABELS: Record<string, { fr: string; ar: string }> = {
    cvc_climatisation: { fr: "Climatisation & CVC", ar: "التكييف والتبريد (CVC)" },
    societe: { fr: "Installateur CVC", ar: "شركة تكييف وتبريد" },
    bureau_detude: { fr: "Bureau d'études CVC", ar: "مكتب دراسات هندسية" },
    bureau: { fr: "Bureau d'études CVC", ar: "مكتب دراسات هندسية" },
    diagnostics_dpe: { fr: "Diagnostic Immobilier & DPE", ar: "التشخيص العقاري والطاقي" },
    diag: { fr: "Diagnostiqueur Certifié", ar: "خبير تشخيص معتمد" },
    diagnostiqueur: { fr: "Diagnostiqueur Certifié", ar: "خبير تشخيص معتمد" },
};

function formatExpertType(raw: string, isAr: boolean): string {
    const key = raw.trim().toLowerCase();
    const mapped = EXPERT_TYPE_LABELS[key];
    if (mapped) return isAr ? mapped.ar : mapped.fr;
    return raw.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export function ProCard({
    id, slug, name, city, country, expertTypes, interventions, technologies, marques, logoUrl, telephone,
    isSelected = false, onToggleSelect, selectable = false, actionButton, isLabeled = false, priority = false
}: ProCardProps) {
    const [showPhone, setShowPhone] = useState(false);
    const { isMaroc, language } = useCountry();
    const isAr = isMaroc && language === "ar";

    const handleContactClick = () => {
        if (!telephone) return;
        setShowPhone(true);
        window.location.href = `tel:${telephone}`;
    };

    return (
        <div className="bg-white rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.05)] border border-slate-200/80 p-4 md:p-5 lg:p-4 xl:p-6 flex flex-col md:flex-row gap-4 lg:gap-4 xl:gap-6 hover:shadow-md hover:border-slate-300/90 transition-all duration-200">
            {/* Logo & Selection */}
            <div className="relative w-full h-32 md:w-52 md:h-36 lg:w-40 lg:h-28 xl:w-60 xl:h-40 bg-slate-50/70 rounded-lg flex-shrink-0 flex items-center justify-center border border-slate-200/60 group overflow-hidden">
                {logoUrl ? (
                    <Image
                        src={logoUrl}
                        alt={name}
                        fill
                        className="object-contain p-3"
                        priority={priority}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 20vw, 15vw"
                    />
                ) : (
                    <span className="text-3xl font-bold text-slate-300">{name.charAt(0)}</span>
                )}

                {/* Selection Checkbox Overlay */}
                {selectable && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            onToggleSelect?.();
                        }}
                        title={isAr ? "اختيار لطلب عرض سعر جماعي" : "Sélectionner pour un devis groupé"}
                        aria-label={isAr ? "اختيار لطلب عرض سعر جماعي" : "Sélectionner pour un devis groupé"}
                        aria-pressed={isSelected}
                        className={`absolute top-2 left-2 rtl:left-auto rtl:right-2 h-6 px-1.5 rounded-md border text-[11px] font-semibold cursor-pointer flex items-center gap-1 transition-all shadow-xs ${
                            isSelected
                                ? 'bg-[#D59B2B] border-[#D59B2B] text-white'
                                : 'bg-white/95 border-slate-300 text-slate-500 hover:border-[#D59B2B] hover:text-[#1F2D3D]'
                        }`}
                    >
                        <span className={`w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center ${isSelected ? 'border-white bg-white/20' : 'border-slate-300'}`}>
                            {isSelected && <CheckCircle className="w-3 h-3 text-white" />}
                        </span>
                        <span className="hidden sm:inline">{isSelected ? (isAr ? "مختار" : "Sélectionné") : (isAr ? "مقارنة" : "Comparer")}</span>
                    </button>
                )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 space-y-2 md:space-y-3 break-words">
                <div className="flex justify-between items-start">
                    <div className="min-w-0">
                        <h3 className="text-lg md:text-[19px] font-bold text-[#1F2D3D] leading-snug break-words">{name}</h3>
                        <div className="flex items-center text-xs md:text-sm text-slate-500 mt-1">
                            <MapPin className="w-3.5 h-3.5 mr-1 rtl:mr-0 rtl:ml-1 shrink-0 text-[#D59B2B]" />
                            <span>{city} – {country}</span>
                        </div>
                    </div>
                </div>

                <div className="space-y-1.5 md:space-y-2 text-xs md:text-[13.5px] text-slate-600">
                    <p className="flex items-start gap-2">
                        <Building2 className="w-3.5 h-3.5 md:w-4 md:h-4 mt-0.5 text-slate-400 shrink-0" />
                        <span className="font-semibold text-slate-700 whitespace-nowrap shrink-0">{isAr ? "التخصص :" : "Expert :"}</span>
                        <span className="min-w-0">{expertTypes.map((t) => formatExpertType(t, isAr)).join(", ")}</span>
                    </p>

                    {/* Hidden on mobile to save space */}
                    <p className="hidden md:flex items-start gap-2">
                        <Wrench className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                        <span className="font-semibold text-slate-700 whitespace-nowrap shrink-0">{isAr ? "مجال التدخل :" : "Interventions :"}</span>
                        <span className="min-w-0">{interventions.join(", ")}</span>
                    </p>

                    {/* Simplified on mobile */}
                    {technologies.length > 0 && (
                        <p className="flex items-start gap-2">
                            <CheckCircle className="w-3.5 h-3.5 md:w-4 md:h-4 mt-0.5 text-slate-400 shrink-0" />
                            <span className="font-semibold text-slate-700 whitespace-nowrap shrink-0">{isAr ? "الأنظمة :" : "Technos :"}</span>
                            <span className="md:hidden min-w-0">{technologies.slice(0, 3).join(", ")}{technologies.length > 3 ? "..." : ""}</span>
                            <span className="hidden md:inline min-w-0">{technologies.join(", ")}</span>
                        </p>
                    )}

                    {marques && marques.length > 0 && (
                        <div className="hidden md:flex flex-wrap items-center gap-1.5 pt-2">
                            {marques.map(m => (
                                <BrandLogo key={m} brand={m} size={26} />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 justify-center lg:min-w-[155px] xl:min-w-[180px]">
                <a href={`/pro/${slug}`} target="_blank" rel="noopener noreferrer" className="w-full">
                    <Button variant="outline" className="w-full border-slate-300 text-[#1F2D3D] font-medium hover:bg-slate-50 hover:border-[#1F2D3D]/40 transition-colors">
                        {isAr ? "عرض الملف" : "Voir la fiche"}
                    </Button>
                </a>

                <Button
                    variant={showPhone ? "default" : "outline"}
                    className={`w-full transition-all ${showPhone ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-transparent' : 'border-slate-300 text-[#1F2D3D] hover:bg-slate-50 hover:border-[#1F2D3D]/40'}`}
                    onClick={handleContactClick}
                    aria-label="Afficher le numéro de téléphone"
                >
                    {showPhone ? (
                        <span className="flex items-center gap-2">
                            <Phone className="w-4 h-4" /> {telephone}
                        </span>
                    ) : (
                        <span className="flex items-center justify-center w-full">
                            <Phone className="w-4 h-4" />
                        </span>
                    )}
                </Button>

                {actionButton || (
                    <Button className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white font-semibold shadow-xs">
                        Devis gratuit
                    </Button>
                )}

                {/* Verified Badge - Conditioned */}
                {isLabeled && (
                    <div className="flex justify-center mt-2">
                        <VerifiedExpertBadge size="sm" />
                    </div>
                )}
            </div>
        </div>
    );
}
