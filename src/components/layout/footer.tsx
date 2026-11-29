"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCountry } from "@/components/layout/country-provider";

export function Footer() {
    const pathname = usePathname();
    const { isMaroc } = useCountry();
    const siteTitle = isMaroc ? "Gainable.ma" : "Gainable.fr";
    const isLandingPage = pathname === '/demo' || pathname === '/inscription' || pathname?.startsWith('/demo') || pathname?.startsWith('/inscription');

    if (isLandingPage) {
        return (
            <footer className="bg-slate-950 text-slate-400 py-8 border-t border-slate-800">
                <div className="container mx-auto px-4 text-center">
                    <div className="flex justify-center items-center space-x-2 mb-4">
                        <span className="text-xl font-bold text-white tracking-tight">{siteTitle}</span>
                    </div>
                    <div className="flex justify-center flex-wrap gap-6 mb-4 text-xs font-medium text-slate-400">
                        <Link href="/mentions-legales" className="hover:text-amber-500 transition-colors">
                            Mentions Légales
                        </Link>
                        <Link href="/politique-confidentialite" className="hover:text-amber-500 transition-colors">
                            Politique de Confidentialité
                        </Link>
                        <Link href="/politique-cookies" className="hover:text-amber-500 transition-colors">
                            Cookies
                        </Link>
                        <Link href="/cgu" className="hover:text-amber-500 transition-colors">
                            CGU
                        </Link>
                        <Link href="/cgv" className="hover:text-amber-500 transition-colors font-semibold text-amber-500/90">
                            CGV Pro
                        </Link>
                    </div>
                    <p className="text-xs text-slate-600">
                        &copy; {new Date().getFullYear()} {siteTitle}. {isMaroc ? "Plateforme dédiée aux professionnels de la climatisation et du génie climatique au Maroc." : "Plateforme nationale dédiée aux experts du génie climatique."}
                    </p>
                </div>
            </footer>
        );
    }

    return (
        <footer className="bg-slate-950 text-slate-400 py-12 border-t border-slate-800">
            <div className="container mx-auto px-4 text-center">
                <div className="flex justify-center items-center space-x-2 mb-8">
                    <span className="text-2xl font-bold text-white">{siteTitle}</span>
                </div>

                <div className="flex justify-center flex-wrap gap-8 mb-8 text-sm font-medium">
                    <Link href="/mentions-legales" className="hover:text-amber-500 transition-colors">
                        Mentions Légales
                    </Link>
                    <Link href="/politique-confidentialite" className="hover:text-amber-500 transition-colors">
                        Politique de Confidentialité
                    </Link>
                    <Link href="/politique-cookies" className="hover:text-amber-500 transition-colors">
                        Politique de Cookies
                    </Link>
                    <Link href="/cgu" className="hover:text-amber-500 transition-colors">
                        Conditions Générales d'Utilisation (CGU)
                    </Link>
                    <Link href="/cgv" className="hover:text-amber-500 transition-colors font-semibold text-amber-500/90">
                        Conditions Générales de Vente (CGV)
                    </Link>
                    <Link href="/faq-visibilite-referencement" className="hover:text-amber-500 transition-colors text-amber-500/90 font-semibold">
                        FAQ Visibilité & Référencement
                    </Link>
                    <Link href="/trouver-installateur" className="hover:text-amber-500 transition-colors text-white/95 font-semibold">
                        {isMaroc ? "Annuaire Installateurs CVC Maroc" : "Annuaire Installateurs RGE"}
                    </Link>
                    <Link href="/materiel" className="hover:text-amber-500 transition-colors">
                        Catalogue Matériel
                    </Link>
                    <Link href="/articles" className="hover:text-amber-500 transition-colors">
                        Articles
                    </Link>
                    <Link href="/la-solution-gainable" className="hover:text-amber-500 transition-colors">
                        La Solution Gainable
                    </Link>
                    <Link href="/contact" className="hover:text-amber-500 transition-colors">
                        Contact
                    </Link>
                    <Link href="/espace-pro" className="hover:text-amber-500 transition-colors">
                        Espace Pro
                    </Link>
                    <Link href="/plan-du-site" className="hover:text-amber-500 transition-colors">
                        Plan du site (Zones d'intervention)
                    </Link>
                    <Link href="/carrieres" className="hover:text-amber-500 transition-colors text-white/90 font-semibold">
                        Recrutement / Carrières
                    </Link>
                    <Link href="/commercial/login" className="hover:text-amber-500 transition-colors opacity-80">
                        💼 Accès Commercial (CRM)
                    </Link>
                    <Link href="/admin" className="hover:text-amber-500 transition-colors opacity-80">
                        ⚡ Administration
                    </Link>
                </div>

                <p className="text-xs text-slate-600">
                    &copy; {new Date().getFullYear()} {siteTitle}. Tous droits réservés.
                </p>
            </div>
        </footer>
    );
}
