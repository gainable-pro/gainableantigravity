"use client";

import * as React from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { setPageLanguage } from "./google-translate-script";

interface CountryOption {
  code: string;
  flag: string;
  country: string;
  label: string;
  domain: string;
  url: string;
  isCurrent?: boolean;
}

export function LanguageDropdown({ mobile = false }: { mobile?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const [currentHost, setCurrentHost] = React.useState<string>("gainable.fr");
  const [currentLang, setCurrentLang] = React.useState<"fr" | "ar">("fr");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      if (host.includes("gainable.ma")) {
        setCurrentHost("gainable.ma");
      } else if (host.includes("gainable.ch")) {
        setCurrentHost("gainable.ch");
      } else if (host.includes("gainable.be")) {
        setCurrentHost("gainable.be");
      } else {
        setCurrentHost("gainable.fr");
      }

      // Vérifier le cookie Google Translate
      const match = document.cookie.match(/(?:^|;\s*)googtrans=\/fr\/(ar|fr)(?:;|$)/);
      if (match && match[1] === "ar") {
        setCurrentLang("ar");
        document.documentElement.setAttribute("dir", "rtl");
        document.documentElement.setAttribute("lang", "ar");
      }
    }
  }, []);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isMaroc = currentHost === "gainable.ma";

  const handleTranslate = (lang: "fr" | "ar") => {
    setCurrentLang(lang);
    setPageLanguage(lang);
    setOpen(false);
  };

  const COUNTRIES: CountryOption[] = [
    {
      code: "FR",
      flag: "🇫🇷",
      country: "France",
      label: "Français",
      domain: "gainable.fr",
      url: "https://www.gainable.fr",
      isCurrent: currentHost === "gainable.fr",
    },
    {
      code: "MA",
      flag: "🇲🇦",
      country: "Maroc",
      label: "Français / العربية",
      domain: "gainable.ma",
      url: "https://www.gainable.ma",
      isCurrent: isMaroc,
    },
    {
      code: "CH",
      flag: "🇨🇭",
      country: "Suisse",
      label: "Français / Romandie",
      domain: "gainable.ch",
      url: "https://www.gainable.ch",
      isCurrent: currentHost === "gainable.ch",
    },
    {
      code: "BE",
      flag: "🇧🇪",
      country: "Belgique",
      label: "Français",
      domain: "gainable.be",
      url: "https://www.gainable.be",
      isCurrent: currentHost === "gainable.be",
    },
  ];

  const INTERNATIONAL_LANGS = [
    { code: "EN", name: "English", url: "https://www.ductedexpert.com" },
    { code: "ES", name: "Español", url: "https://www.ductedexpert.com/por-que-ducted-expert" },
    { code: "DE", name: "Deutsch", url: "https://www.ductedexpert.com/warum-ducted-expert" },
    { code: "IT", name: "Italiano", url: "https://www.ductedexpert.com/perche-ducted-expert" },
    { code: "AR", name: "العربية (International)", url: "https://www.ductedexpert.com/ar" },
  ];

  if (mobile) {
    return (
      <div className="py-2 border-t border-slate-100">
        {/* Toggle FR / AR spécifique au Maroc sur mobile */}
        {isMaroc && (
          <div className="mb-3 p-2 bg-amber-50/70 rounded-xl border border-amber-200/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-1.5 flex items-center justify-between">
              <span>🇲🇦 Langue d'affichage</span>
              <span className="text-[10px] text-amber-700 font-medium">Gainable.ma</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleTranslate("fr")}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all text-center ${
                  currentLang === "fr"
                    ? "bg-[#1F2D3D] text-white shadow-sm"
                    : "bg-white text-slate-700 border border-slate-200"
                }`}
              >
                Français
              </button>
              <button
                type="button"
                onClick={() => handleTranslate("ar")}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all text-center ${
                  currentLang === "ar"
                    ? "bg-[#D59B2B] text-white shadow-sm"
                    : "bg-white text-slate-700 border border-slate-200"
                }`}
              >
                العربية
              </button>
            </div>
          </div>
        )}

        <div className="px-1 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Pays &amp; Plateforme
        </div>
        <div className="grid grid-cols-2 gap-2 mt-1">
          {COUNTRIES.map((item) => (
            <a
              key={item.code}
              href={item.url}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                item.isCurrent
                  ? "bg-[#1F2D3D] text-white border-[#1F2D3D]"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#D59B2B]"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <span>{item.flag}</span>
                <span>{item.country}</span>
              </span>
              <span className={`text-[10px] font-bold ${item.isCurrent ? "text-amber-400" : "text-slate-400"}`}>
                {item.code}
              </span>
            </a>
          ))}
        </div>

        <div className="px-1 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Portail International (DuctedExpert)
        </div>
        <div className="flex flex-wrap gap-1.5 mt-1">
          {INTERNATIONAL_LANGS.map((lang) => (
            <a
              key={lang.code}
              href={lang.url}
              className="px-2.5 py-1 text-xs rounded-md border border-slate-200 bg-white text-slate-600 font-medium hover:border-[#D59B2B]"
            >
              {lang.name}
            </a>
          ))}
        </div>
      </div>
    );
  }

  const currentSelection = isMaroc ? { code: currentLang === "ar" ? "AR" : "FR", flag: "🇲🇦" } : { code: "FR", flag: "🇫🇷" };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#D59B2B] text-xs font-bold text-[#1F2D3D] transition-all cursor-pointer shadow-sm"
        aria-label="Sélectionner le pays et la langue"
      >
        <span className="text-sm">{currentSelection.flag}</span>
        <span className="uppercase tracking-wider">{currentSelection.code}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
          {/* Si nous sommes sur Gainable.ma, afficher le switch FR / AR en tête de gondole */}
          {isMaroc && (
            <div className="px-3 pb-2.5 mb-2 border-b border-slate-100">
              <div className="text-[10px] uppercase font-black text-amber-900 tracking-wider mb-1.5 flex items-center justify-between">
                <span>Langue Gainable.ma</span>
                <span className="text-xs">🇲🇦</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => handleTranslate("fr")}
                  className={`py-1 px-2 rounded-md text-xs font-bold transition-all ${
                    currentLang === "fr"
                      ? "bg-white text-[#1F2D3D] shadow-sm"
                      : "text-slate-600 hover:text-black"
                  }`}
                >
                  Français
                </button>
                <button
                  type="button"
                  onClick={() => handleTranslate("ar")}
                  className={`py-1 px-2 rounded-md text-xs font-bold transition-all ${
                    currentLang === "ar"
                      ? "bg-[#D59B2B] text-white shadow-sm"
                      : "text-slate-600 hover:text-black"
                  }`}
                >
                  العربية
                </button>
              </div>
            </div>
          )}

          <div className="px-3.5 py-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
            Sélectionnez votre Pays / Zone
          </div>

          <div className="space-y-0.5 mt-1">
            {COUNTRIES.map((item) => (
              <a
                key={item.code}
                href={item.url}
                onClick={() => setOpen(false)}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors ${
                  item.isCurrent
                    ? "bg-amber-50 text-[#D59B2B] font-bold"
                    : "text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{item.flag}</span>
                  <div>
                    <div className="font-semibold">{item.country}</div>
                    <div className="text-[10px] text-slate-400 font-normal">{item.label}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {item.isCurrent && <Check className="w-3.5 h-3.5 text-[#D59B2B]" />}
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    {item.domain}
                  </span>
                </div>
              </a>
            ))}
          </div>

          <div className="my-1.5 border-t border-slate-100" />
          <div className="px-3.5 py-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center justify-between">
            <span>Portail International</span>
            <Globe className="w-3 h-3 text-slate-400" />
          </div>

          <div className="px-3 py-1 grid grid-cols-2 gap-1">
            {INTERNATIONAL_LANGS.map((lang) => (
              <a
                key={lang.code}
                href={lang.url}
                onClick={() => setOpen(false)}
                className="px-2 py-1 text-[11px] rounded font-medium text-slate-600 hover:bg-slate-100 hover:text-[#1F2D3D] transition-colors"
              >
                {lang.name} ↗
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
