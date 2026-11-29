"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type SiteCountry = "FR" | "MA" | "CH" | "BE";
export type SiteLanguage = "fr" | "ar";

interface CountryContextType {
  country: SiteCountry;
  language: SiteLanguage;
  isMaroc: boolean;
  setLanguage: (lang: SiteLanguage) => void;
}

const CountryContext = createContext<CountryContextType>({
  country: "FR",
  language: "fr",
  isMaroc: false,
  setLanguage: () => {},
});

export function CountryProvider({
  children,
  initialCountry = "FR",
}: {
  children: React.ReactNode;
  initialCountry?: SiteCountry;
}) {
  const [country, setCountry] = useState<SiteCountry>(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      if (host.includes("gainable.ma")) return "MA";
      if (host.includes("gainable.ch")) return "CH";
      if (host.includes("gainable.be")) return "BE";
      if (host.includes("gainable.fr")) return "FR";
    }
    return initialCountry;
  });
  const [language, setLanguageState] = useState<SiteLanguage>("fr");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      const searchParams = new URLSearchParams(window.location.search);
      const urlLang = searchParams.get("lang");

      let detectedCountry: SiteCountry = "FR";
      if (host.includes("gainable.ma")) {
        detectedCountry = "MA";
      } else if (host.includes("gainable.ch")) {
        detectedCountry = "CH";
      } else if (host.includes("gainable.be")) {
        detectedCountry = "BE";
      } else if (host.includes("gainable.fr")) {
        detectedCountry = "FR";
      }

      setCountry(detectedCountry);

      // Détecter la langue
      if (detectedCountry === "MA") {
        const savedLang = localStorage.getItem("gainable_ma_lang") as SiteLanguage | null;
        const activeLang = (urlLang === "ar" || urlLang === "fr") ? urlLang : (savedLang || "fr");
        setLanguageState(activeLang);
        applyHtmlAttributes(activeLang);
      } else {
        setLanguageState("fr");
        applyHtmlAttributes("fr");
      }
    }
  }, []);

  const applyHtmlAttributes = (lang: SiteLanguage) => {
    if (typeof document !== "undefined") {
      if (lang === "ar") {
        document.documentElement.setAttribute("dir", "rtl");
        document.documentElement.setAttribute("lang", "ar");
      } else {
        document.documentElement.setAttribute("dir", "ltr");
        document.documentElement.setAttribute("lang", "fr");
      }
    }
  };

  const setLanguage = (lang: SiteLanguage) => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem("gainable_ma_lang", lang);
      applyHtmlAttributes(lang);
      
      // Mettre à jour l'URL proprement sans rechargement lourd
      const url = new URL(window.location.href);
      if (lang === "ar") {
        url.searchParams.set("lang", "ar");
      } else {
        url.searchParams.delete("lang");
      }
      window.history.pushState({}, "", url.toString());
    }
  };

  return (
    <CountryContext.Provider
      value={{
        country,
        language,
        isMaroc: country === "MA",
        setLanguage,
      }}
    >
      {children}
    </CountryContext.Provider>
  );
}

export function useCountry() {
  return useContext(CountryContext);
}
