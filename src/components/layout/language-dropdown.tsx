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

  const DUCTED_LANGS: LanguageItem[] = [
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
      name: "Arabic",
      domainLabel: "DUCTEDEXPERT.COM ↗",
      url: "https://www.ductedexpert.com/ar",
    },
  ];

  if (mobile) {
    return (
      <div className="py-2 border-t border-slate-100">
        <div className="px-1 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {isMaroc ? "Gainable.ma" : "Gainable.fr"}
        </div>
        <div className="flex flex-col gap-1.5 mt-1">
          {isMaroc ? (
            <>
              {/* Gainable.ma FR */}
              <button
                type="button"
                onClick={() => setLanguage("fr")}
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all text-left ${
                  language === "fr"
                    ? "bg-[#1F2D3D] text-white border-[#1F2D3D]"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span>🇫🇷</span>
                  <span>Français</span>
                </span>
                <span className="text-[10px] uppercase font-bold text-amber-400">FR</span>
              </button>

              {/* Gainable.ma AR */}
              <button
                type="button"
                onClick={() => setLanguage("ar")}
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all text-left ${
                  language === "ar"
                    ? "bg-[#D59B2B] text-white border-[#D59B2B]"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span>🇲🇦</span>
                  <span>العربية (Arabe)</span>
                </span>
                <span className="text-[10px] uppercase font-bold text-amber-500">AR</span>
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border bg-[#1F2D3D] text-white border-[#1F2D3D]">
              <span className="flex items-center gap-1.5">
                <span>🇫🇷</span>
                <span>Français</span>
              </span>
              <span className="text-[10px] uppercase font-bold text-amber-400">FR</span>
            </div>
          )}
        </div>

        <div className="px-1 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Autres plateformes
        </div>
        <div className="flex flex-col gap-1.5 mt-1">
          {/* Lien vers l'autre site national */}
          {isMaroc ? (
            <a
              href="https://www.gainable.fr"
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 bg-white text-slate-700 font-medium hover:border-[#D59B2B] flex items-center justify-between"
            >
              <span className="flex items-center gap-1.5">
                <span>🇫🇷</span>
                <span>Gainable France</span>
              </span>
              <span className="text-[10px] text-slate-400 uppercase font-bold">GAINABLE.FR ↗</span>
            </a>
          ) : (
            <a
              href="https://www.gainable.ma"
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 bg-white text-slate-700 font-medium hover:border-[#D59B2B] flex items-center justify-between"
            >
              <span className="flex items-center gap-1.5">
                <span>🇲🇦</span>
                <span>Gainable Maroc</span>
              </span>
              <span className="text-[10px] text-slate-400 uppercase font-bold">GAINABLE.MA ↗</span>
            </a>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5 mt-2">
          {DUCTED_LANGS.map((lang) => (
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

  const badgeCode = isMaroc ? (language === "ar" ? "AR" : "FR") : "FR";
  const badgeFlag = badgeCode === "AR" ? "🇲🇦" : "🇫🇷";

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#D59B2B] text-xs font-bold text-[#1F2D3D] transition-all cursor-pointer shadow-sm"
        aria-label="Sélectionner la langue"
      >
        <span>{badgeFlag}</span>
        <span className="uppercase tracking-wider">{badgeCode}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
          {/* SECTION 1: SITE ACTUEL EN AVANT */}
          <div className="px-3.5 py-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
            {isMaroc ? "Gainable.ma" : "Gainable.fr"}
          </div>

          {isMaroc ? (
            <>
              {/* Option FR sur Gainable.ma */}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setLanguage("fr");
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
                  language === "fr"
                    ? "bg-amber-50 text-[#D59B2B] font-bold"
                    : "text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D]"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {language === "fr" && <Check className="w-3.5 h-3.5 text-[#D59B2B]" />}
                  <span>🇫🇷</span>
                  <span>Français</span>
                </span>
                <span className="uppercase text-[10px] font-bold text-slate-400">FR</span>
              </button>

              {/* Option AR sur Gainable.ma */}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setLanguage("ar");
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
                  language === "ar"
                    ? "bg-amber-50 text-[#D59B2B] font-bold"
                    : "text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D]"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {language === "ar" && <Check className="w-3.5 h-3.5 text-[#D59B2B]" />}
                  <span>🇲🇦</span>
                  <span>العربية (Arabe)</span>
                </span>
                <span className="uppercase text-[10px] font-bold text-amber-600">AR</span>
              </button>
            </>
          ) : (
            /* Option unique FR sur Gainable.fr */
            <div className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-bold bg-amber-50 text-[#D59B2B]">
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#D59B2B]" />
                <span>🇫🇷</span>
                <span>Français</span>
              </span>
              <span className="uppercase text-[10px] font-bold text-slate-400">FR</span>
            </div>
          )}

          {/* SÉPARATEUR : AUTRES PLATEFORMES DU RÉSEAU */}
          <div className="my-1.5 border-t border-slate-100" />
          <div className="px-3.5 py-1 text-[9px] uppercase font-bold text-slate-400 tracking-wider">
            Autres plateformes
          </div>

          {/* Lien vers l'autre site national (Gainable.fr ou Gainable.ma) */}
          {isMaroc ? (
            <a
              href="https://www.gainable.fr"
              onClick={() => setOpen(false)}
              className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D] transition-colors"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <span>🇫🇷</span>
                <span>Gainable France</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-[#D59B2B] font-semibold uppercase">
                GAINABLE.FR ↗
              </span>
            </a>
          ) : (
            <a
              href="https://www.gainable.ma"
              onClick={() => setOpen(false)}
              className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D] transition-colors"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <span>🇲🇦</span>
                <span>Gainable Maroc</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-[#D59B2B] font-semibold uppercase">
                GAINABLE.MA ↗
              </span>
            </a>
          )}

          {/* Liens internationaux DuctedExpert */}
          {DUCTED_LANGS.map((lang) => (
            <a
              key={lang.code}
              href={lang.url}
              onClick={() => setOpen(false)}
              className="w-full flex items-center justify-between px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D] transition-colors"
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
