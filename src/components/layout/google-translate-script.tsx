"use client";

import Script from "next/script";
import * as React from "react";

declare global {
  interface Window {
    google: any;
    googleTranslateElementInit: () => void;
  }
}

export function GoogleTranslateScript() {
  React.useEffect(() => {
    window.googleTranslateElementInit = () => {
      if (window.google && window.google.translate) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "fr",
            includedLanguages: "ar,fr",
            autoDisplay: false,
          },
          "google_translate_element"
        );
      }
    };
  }, []);

  return (
    <>
      <div id="google_translate_element" className="hidden" />
      <Script
        src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
        strategy="lazyOnload"
      />
      <style jsx global>{`
        /* Masquer le bandeau par défaut de Google Translate */
        .goog-te-banner-frame.skiptranslate,
        .goog-te-gadget-icon,
        #goog-gt-tt,
        .goog-te-balloon-frame {
          display: none !important;
        }
        body {
          top: 0px !important;
        }
        .goog-tooltip {
          display: none !important;
        }
        .goog-tooltip:hover {
          display: none !important;
        }
        .goog-text-highlight {
          background-color: transparent !important;
          box-shadow: none !important;
        }
      `}</style>
    </>
  );
}

/**
 * Fonction pour basculer la langue vers l'arabe ou le français
 */
export function setPageLanguage(lang: "fr" | "ar") {
  if (typeof document === "undefined") return;

  const select = document.querySelector(".goog-te-combo") as HTMLSelectElement;
  if (select) {
    select.value = lang;
    select.dispatchEvent(new Event("change"));
  } else {
    // Si l'élément Google n'est pas encore prêt, on utilise le cookie standard de Google Translate
    document.cookie = `googtrans=/fr/${lang}; path=/; domain=${window.location.hostname}`;
    document.cookie = `googtrans=/fr/${lang}; path=/;`;
    window.location.reload();
  }

  // Direction RTL si arabe
  if (lang === "ar") {
    document.documentElement.setAttribute("dir", "rtl");
    document.documentElement.setAttribute("lang", "ar");
  } else {
    document.documentElement.setAttribute("dir", "ltr");
    document.documentElement.setAttribute("lang", "fr");
  }
}
