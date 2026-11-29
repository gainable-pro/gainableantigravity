"use client";

import * as React from "react";
import { ChevronDown, Check } from "lucide-react";
import { useCountry } from "./country-provider";

interface LanguageItem {
  code: string;
  name: string;
  domainLabel: string;
  url: string;
}

export function LanguageDropdown({ mobile = false }: { mobile?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const { isMaroc, language, setLanguage } = useCountry();

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const INTERNATIONAL_LANGS: LanguageItem[] = [
    {
      code: "EN",
      name: "English",
      domainLabel: "DUCTEDEXPERT.COM ↗",
      url: "https://www.ductedexpert.com",
    },
    {
      code: "DE",
      name: "Deutsch",
      domainLabel: "DUCTEDEXPERT.COM ↗",
      url: "https://www.ductedexpert.com/warum-ducted-expert",
    },
    {
      code: "ES",
      name: "Español",
      domainLabel: "DUCTEDEXPERT.COM ↗",
      url: "https://www.ductedexpert.com/por-que-ducted-expert",
    },
    {
      code: "IT",
      name: "Italiano",
      domainLabel: "DUCTEDEXPERT.COM ↗",
      url: "https://www.ductedexpert.com/perche-ducted-expert",
    },
    {
      code: "FI",
      name: "Suomi",
      domainLabel: "DUCTEDEXPERT.COM ↗",
      url: "https://www.ductedexpert.com/miksi-ducted-expert",
    },
    {
      code: "AR",
      name: "العربية (الشرق الأوسط والخليج)",
      domainLabel: "DUCTEDEXPERT.COM ↗",
      url: "https://www.ductedexpert.com/ar",
    },
  ];

  if (mobile) {
    return (
      <div className="py-2 border-t border-slate-100">
        <div className="px-1 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Plateformes Régionales
        </div>
        <div className="flex flex-col gap-1.5 mt-1">
          {/* Gainable.fr */}
          <a
            href="https://www.gainable.fr"
            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
              !isMaroc
                ? "bg-[#1F2D3D] text-white border-[#1F2D3D]"
                : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <span>Français</span>
            <span className="text-[10px] uppercase font-bold text-amber-400">GAINABLE.FR</span>
          </a>

          {/* Gainable.ma FR */}
          <button
            type="button"
            onClick={() => {
              if (isMaroc) {
                setLanguage("fr");
              } else {
                window.location.href = "https://www.gainable.ma";
              }
            }}
            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all text-left ${
              isMaroc && language === "fr"
                ? "bg-[#1F2D3D] text-white border-[#1F2D3D]"
                : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <span>Français (Maroc)</span>
            <span className="text-[10px] uppercase font-bold text-amber-400">GAINABLE.MA FR</span>
          </button>

          {/* Gainable.ma AR */}
          <button
            type="button"
            onClick={() => {
              if (isMaroc) {
                setLanguage("ar");
              } else {
                window.location.href = "https://www.gainable.ma?lang=ar";
              }
            }}
            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all text-left ${
              isMaroc && language === "ar"
                ? "bg-[#D59B2B] text-white border-[#D59B2B]"
                : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <span>العربية (المغرب)</span>
            <span className="text-[10px] uppercase font-bold text-amber-500">GAINABLE.MA AR</span>
          </button>
        </div>

        <div className="px-1 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          International (DuctedExpert)
        </div>
        <div className="grid grid-cols-2 gap-1.5 mt-1">
          {INTERNATIONAL_LANGS.map((lang) => (
            <a
              key={lang.code}
              href={lang.url}
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 bg-white text-slate-700 font-medium hover:border-[#D59B2B] flex items-center justify-between"
            >
              <span>{lang.name}</span>
              <span className="text-[10px] text-slate-400 uppercase font-bold">{lang.code}</span>
            </a>
          ))}
        </div>
      </div>
    );
  }

  const badgeText = isMaroc ? (language === "ar" ? "MA (AR)" : "MA (FR)") : "FR";

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#D59B2B] text-xs font-bold text-[#1F2D3D] transition-all cursor-pointer shadow-sm"
        aria-label="Sélectionner la langue"
      >
        <span className="uppercase tracking-wider">{badgeText}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3.5 py-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
            Langue / Language
          </div>

          {/* 1. Gainable.fr */}
          <a
            href="https://www.gainable.fr"
            onClick={() => setOpen(false)}
            className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors ${
              !isMaroc
                ? "bg-amber-50 text-[#D59B2B] font-bold"
                : "text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D]"
            }`}
          >
            <span className="flex items-center gap-1.5">
              {!isMaroc && <Check className="w-3.5 h-3.5 text-[#D59B2B]" />}
              <span>Français</span>
            </span>
            <span className="uppercase text-[10px] font-bold text-slate-400">GAINABLE.FR</span>
          </a>

          {/* 2. Gainable.ma FR */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              if (isMaroc) {
                setLanguage("fr");
              } else {
                window.location.href = "https://www.gainable.ma";
              }
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
              isMaroc && language === "fr"
                ? "bg-amber-50 text-[#D59B2B] font-bold"
                : "text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D]"
            }`}
          >
            <span className="flex items-center gap-1.5">
              {isMaroc && language === "fr" && <Check className="w-3.5 h-3.5 text-[#D59B2B]" />}
              <span>Français (Maroc)</span>
            </span>
            <span className="uppercase text-[10px] font-bold text-slate-400">GAINABLE.MA</span>
          </button>

          {/* 3. Gainable.ma AR */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              if (isMaroc) {
                setLanguage("ar");
              } else {
                window.location.href = "https://www.gainable.ma?lang=ar";
              }
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
              isMaroc && language === "ar"
                ? "bg-amber-50 text-[#D59B2B] font-bold"
                : "text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D]"
            }`}
          >
            <span className="flex items-center gap-1.5">
              {isMaroc && language === "ar" && <Check className="w-3.5 h-3.5 text-[#D59B2B]" />}
              <span>العربية (المغرب)</span>
            </span>
            <span className="uppercase text-[10px] font-bold text-amber-600">GAINABLE.MA AR</span>
          </button>

          <div className="my-1 border-t border-slate-100" />
          <div className="px-3.5 py-0.5 text-[9px] uppercase font-bold text-slate-400 tracking-wider">
            International (DuctedExpert)
          </div>

          {/* 4. Les autres sites DuctedExpert */}
          {INTERNATIONAL_LANGS.map((lang) => (
            <a
              key={lang.code}
              href={lang.url}
              onClick={() => setOpen(false)}
              className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D] transition-colors"
            >
              <span className="font-medium">{lang.name}</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-[#D59B2B] font-semibold uppercase">
                {lang.domainLabel}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
