"use client";

import * as React from "react";
import { ChevronDown, Check } from "lucide-react";

interface LanguageItem {
  code: string;
  name: string;
  domainLabel: string;
  url: string;
}

export function LanguageDropdown({ mobile = false }: { mobile?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const [currentHost, setCurrentHost] = React.useState<string>("gainable.fr");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      if (host.includes("gainable.ma")) {
        setCurrentHost("gainable.ma");
      } else {
        setCurrentHost("gainable.fr");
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
  ];

  if (mobile) {
    return (
      <div className="py-2 border-t border-slate-100">
        <div className="px-1 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Plateformes Régionales
        </div>
        <div className="flex flex-col gap-1.5 mt-1">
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

          <a
            href="https://www.gainable.ma"
            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
              isMaroc
                ? "bg-[#1F2D3D] text-white border-[#1F2D3D]"
                : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <span>Français (Maroc)</span>
            <span className="text-[10px] uppercase font-bold text-amber-400">GAINABLE.MA</span>
          </a>

          <a
            href="https://www.ductedexpert.com/ar"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#D59B2B]"
          >
            <span>العربية (المغرب)</span>
            <span className="text-[10px] uppercase font-bold text-slate-400">GAINABLE.MA AR ↗</span>
          </a>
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

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#D59B2B] text-xs font-bold text-[#1F2D3D] transition-all cursor-pointer shadow-sm"
        aria-label="Sélectionner la langue"
      >
        <span className="uppercase tracking-wider">{isMaroc ? "MA" : "FR"}</span>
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
          <a
            href="https://www.gainable.ma"
            onClick={() => setOpen(false)}
            className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors ${
              isMaroc
                ? "bg-amber-50 text-[#D59B2B] font-bold"
                : "text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D]"
            }`}
          >
            <span className="flex items-center gap-1.5">
              {isMaroc && <Check className="w-3.5 h-3.5 text-[#D59B2B]" />}
              <span>Français (Maroc)</span>
            </span>
            <span className="uppercase text-[10px] font-bold text-slate-400">GAINABLE.MA</span>
          </a>

          {/* 3. Gainable.ma AR -> DuctedExpert traduction Arabe */}
          <a
            href="https://www.ductedexpert.com/ar"
            onClick={() => setOpen(false)}
            className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#1F2D3D] transition-colors"
          >
            <span className="font-medium">العربية (المغرب)</span>
            <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-[#D59B2B] font-semibold uppercase">
              GAINABLE.MA AR ↗
            </span>
          </a>

          <div className="my-1 border-t border-slate-100" />
          <div className="px-3.5 py-0.5 text-[9px] uppercase font-bold text-slate-400 tracking-wider">
            International (DuctedExpert)
          </div>

          {/* 4. Les autres sites DuctedExpert (EN, DE, ES, IT, FI) */}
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
