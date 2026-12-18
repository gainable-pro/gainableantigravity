"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Globe, Menu } from "lucide-react";
import Image from "next/image";
import { LoginDropdown } from "@/components/layout/login-dropdown";
import { LanguageDropdown } from "@/components/layout/language-dropdown";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { usePathname } from "next/navigation";
import * as React from "react";
import { useCountry } from "@/components/layout/country-provider";
import { GAINABLE_MA_I18N } from "@/lib/morocco-i18n";

export function Header({ countryCode = 'FR' }: { countryCode?: string }) {
    const pathname = usePathname();
    const isLandingPage = pathname === '/demo' || pathname?.startsWith('/demo');
    const { isMaroc, language } = useCountry();
    const [detectedCountry, setDetectedCountry] = React.useState(countryCode);

    React.useEffect(() => {
        if (typeof window === 'undefined') return;
        const host = window.location.hostname.toLowerCase();
        if (host.endsWith('.ch')) {
            setDetectedCountry('CH');
            return;
        }
        if (host.endsWith('.ma')) {
            setDetectedCountry('MA');
            return;
        }
        if (host.endsWith('.be')) {
            setDetectedCountry('BE');
            return;
        }
        const match = document.cookie.match(/(?:^|;\s*)gainable_country=(CH|MA|BE)(?:;|$)/);
        if (match) {
            setDetectedCountry(match[1]);
        }
    }, []);

    // Textes de navigation adaptés selon le pays et la langue
    const t = isMaroc ? GAINABLE_MA_I18N[language].nav : {
        experts: "Nos Experts",
        climatisation: "Climatisation & Chauffage",
        bureauEtude: "Bureau d'étude",
        diagImmo: "Diagnostic Immobilier",
        verifiedExpert: "Expert Vérifié",
        whyUs: "Pourquoi Gainable.fr",
        brands: "Marques",
        careers: "Recrutement",
        contact: "Contact",
    };

    // Dynamic Logo based on Country
    let logoSrc = "/gainable-fr-logo-officiel-climatisation.png"; // Default (FR/Global)
    if (detectedCountry === 'CH') logoSrc = "/gainable-ch-logo-climatisation-suisse.png"; // Suisse
    if (detectedCountry === 'MA' || isMaroc) logoSrc = "/gainable-ma-logo-climatisation-maroc.png"; // Maroc
    if (detectedCountry === 'BE') logoSrc = "/gainable-fr-logo-bureau-etude-thermique.png"; // Belgique

    if (isLandingPage) {
        return (
            <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 border-b border-slate-100 shadow-sm">
                <div className="container mx-auto flex py-2 items-center justify-center md:justify-between px-4">
                    {/* Logo Only (no menu, no distractions) */}
                    <div className="relative h-20 w-52 md:h-24 md:w-60 block">
                        <Image
                            src={logoSrc}
                            alt={isMaroc ? "Gainable.ma" : "Gainable.fr"}
                            fill
                            sizes="240px"
                            className="object-contain"
                            priority
                        />
                    </div>

                    <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200/80 rounded-full px-3.5 py-1.5 shadow-sm">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        {isMaroc ? "Réseau Officiel Certifié Maroc • Démonstration Professionnelle" : "Réseau Officiel Certifié • Démonstration Professionnelle"}
                    </div>
                </div>
            </header>
        );
    }

    return (
        <header className="sticky top-0 z-50 w-full bg-white border-b border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="container mx-auto flex h-16 md:h-20 items-center justify-between gap-4 px-3 sm:px-4">
                {/* Logo */}
                <a href="/" className="relative h-12 w-36 sm:h-14 sm:w-44 md:h-16 md:w-[210px] shrink-0 block transition-opacity hover:opacity-90" aria-label="Retour à l'accueil">
                    <Image
                        src={logoSrc}
                        alt={isMaroc ? "Gainable.ma" : "Gainable.fr"}
                        fill
                        sizes="(max-width: 640px) 144px, (max-width: 768px) 176px, 210px"
                        className="object-contain object-left rtl:object-right"
                        priority
                    />
                </a>

                {/* Desktop Nav */}
                <nav className="hidden md:flex items-center gap-5 lg:gap-7">
                    <Link href="/" className="text-[13.5px] font-medium text-slate-600 hover:text-[#1F2D3D] transition-colors">{t.experts}</Link>
                    <Link href="/climatisation" className="text-[13.5px] font-medium text-slate-600 hover:text-[#1F2D3D] transition-colors">{t.climatisation}</Link>
                    <Link href="/bureau-etude" className="text-[13.5px] font-medium text-slate-600 hover:text-[#1F2D3D] transition-colors">{t.bureauEtude}</Link>
                    {!isMaroc && (
                        <Link href="/diagnostic-immobilier" className="text-[13.5px] font-medium text-slate-600 hover:text-[#1F2D3D] transition-colors">Diagnostic Immobilier</Link>
                    )}
                    <Link href="/labels" className="text-[13.5px] font-medium text-slate-600 hover:text-[#1F2D3D] transition-colors">{t.verifiedExpert}</Link>
                    <Link href="/pourquoi-gainable" className="text-[13.5px] font-medium text-slate-600 hover:text-[#D59B2B] transition-colors">
                        {t.whyUs}
                    </Link>
                    {!isMaroc && (
                        <Link href="/materiel" className="text-[13.5px] font-medium text-slate-600 hover:text-[#D59B2B] transition-colors">
                            {t.brands}
                        </Link>
                    )}
                    <Link href="/contact" className="text-[13.5px] font-medium text-slate-600 hover:text-[#D59B2B] transition-colors">
                        {t.contact}
                    </Link>
                </nav>

                {/* Right Side: CTA */}
                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                    <LanguageDropdown />
                    <div className="hidden md:block">
                        <LoginDropdown />
                    </div>
                    {/* Mobile Menu Button */}
                    <div className="md:hidden">
                        <MobileMenu />
                    </div>
                </div>
            </div>
        </header>
    );
}

function MobileMenu() {
    const [isOpen, setIsOpen] = React.useState(false);
    const { isMaroc, language } = useCountry();

    const t = isMaroc ? GAINABLE_MA_I18N[language].nav : {
        experts: "Nos Experts",
        climatisation: "Climatisation & Chauffage",
        bureauEtude: "Bureau d'étude",
        diagImmo: "Diagnostic Immobilier",
        verifiedExpert: "Expert Vérifié",
        whyUs: "Pourquoi Gainable.fr",
        brands: "Marques",
        careers: "Recrutement",
        contact: "Contact",
    };

    return (
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
                <button className="p-2 text-slate-700" aria-label="Menu principal">
                    <Menu className="h-6 w-6" />
                </button>
            </SheetTrigger>
            <SheetContent side={isMaroc && language === "ar" ? "left" : "right"}>
                <SheetTitle className="sr-only">Menu de navigation</SheetTitle>
                <SheetDescription className="sr-only">Menu principal pour mobile</SheetDescription>
                <nav className="flex flex-col space-y-4 mt-8">
                    <div className="mb-4">
                        <LoginDropdown />
                    </div>
                    <LanguageDropdown mobile={true} />
                    <hr className="border-slate-100" />

                    <Link href="/" onClick={() => setIsOpen(false)} className="text-lg font-medium text-slate-700 hover:text-[#1F2D3D] transition-colors">{t.experts}</Link>
                    <Link href="/climatisation" onClick={() => setIsOpen(false)} className="text-lg font-medium text-slate-700 hover:text-[#1F2D3D] transition-colors">{t.climatisation}</Link>
                    <Link href="/bureau-etude" onClick={() => setIsOpen(false)} className="text-lg font-medium text-slate-700 hover:text-[#1F2D3D] transition-colors">{t.bureauEtude}</Link>
                    {!isMaroc && (
                        <Link href="/diagnostic-immobilier" onClick={() => setIsOpen(false)} className="text-lg font-medium text-slate-700 hover:text-[#1F2D3D] transition-colors">Diagnostic Immobilier</Link>
                    )}
                    <Link href="/labels" onClick={() => setIsOpen(false)} className="text-lg font-medium text-slate-700 hover:text-[#1F2D3D] transition-colors">{t.verifiedExpert}</Link>
                    <Link href="/pourquoi-gainable" onClick={() => setIsOpen(false)} className="text-lg font-medium text-slate-700 hover:text-[#D59B2B] transition-colors">
                        {t.whyUs}
                    </Link>
                    {!isMaroc && (
                        <Link href="/materiel" onClick={() => setIsOpen(false)} className="text-lg font-medium text-slate-700 hover:text-[#D59B2B] transition-colors">
                            {t.brands}
                        </Link>
                    )}
                    <Link href="/contact" onClick={() => setIsOpen(false)} className="text-lg font-medium text-slate-700 hover:text-[#D59B2B] transition-colors">
                        {t.contact}
                    </Link>
                </nav>
            </SheetContent>
        </Sheet>
    );
}
