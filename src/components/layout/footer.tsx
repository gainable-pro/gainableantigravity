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
        <footer className="bg-[#0F172A] text-slate-400 border-t border-slate-800/80">
            <div className="container mx-auto px-4 py-14">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-slate-800/80">
                    {/* Brand */}
                    <div className="space-y-3">
                        <span className="text-xl font-bold text-white tracking-tight block">
                            {siteTitle}
                        </span>
                            <p className="text-sm text-slate-400 leading-relaxed">
                            {isMaroc
                                ? "La plateforme marocaine de référence dédiée aux installateurs de climatisation gainable, VRV/DRV et bureaux d'études CVC."
                                : "La plateforme de référence dédiée aux installateurs certifiés en climatisation gainable, pompes à chaleur et génie climatique."}
                        </p>
                        {!isMaroc && (
                            <div className="flex items-center gap-4 pt-1 text-xs font-semibold">
                                <a
                                    href="https://www.youtube.com/@gainablefr"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-slate-300 hover:text-[#D59B2B] transition-colors"
                                >
                                    YouTube @gainablefr
                                </a>
                                <span className="text-slate-700" aria-hidden="true">•</span>
                                <a
                                    href="https://www.linkedin.com/company/gainable-fr"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-slate-300 hover:text-[#D59B2B] transition-colors"
                                >
                                    LinkedIn
                                </a>
                            </div>
                        )}
                    </div>

                    {/* Annuaire & Ressources */}
                    <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-4">
                            Annuaire & Ressources
                        </h3>
                        <ul className="space-y-2.5 text-sm">
                            <li>
                                <Link href="/trouver-installateur" className="text-slate-300 hover:text-[#D59B2B] transition-colors">
                                    {isMaroc ? "Annuaire Installateurs CVC Maroc" : "Annuaire Installateurs RGE"}
                                </Link>
                            </li>
                            {!isMaroc && (
                                <li>
                                    <Link href="/guides" className="text-slate-200 font-medium hover:text-[#D59B2B] transition-colors">
                                        Guides &amp; Budget Gainable
                                    </Link>
                                </li>
                            )}
                            {!isMaroc && (
                                <li>
                                    <Link href="/materiel" className="hover:text-[#D59B2B] transition-colors">
                                        Catalogue Matériel
                                    </Link>
                                </li>
                            )}
                            <li>
                                <Link href="/la-solution-gainable" className="hover:text-[#D59B2B] transition-colors">
                                    La Solution Gainable
                                </Link>
                            </li>
                            {!isMaroc && (
                                <li>
                                    <Link href="/articles" className="hover:text-[#D59B2B] transition-colors">
                                        Articles & Guides
                                    </Link>
                                </li>
                            )}
                            <li>
                                <Link href="/plan-du-site" className="hover:text-[#D59B2B] transition-colors">
                                    Zones d&apos;intervention
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Professionnels */}
                    <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-4">
                            Professionnels
                        </h3>
                        <ul className="space-y-2.5 text-sm">
                            <li>
                                <Link href="/espace-pro" className="text-slate-300 hover:text-[#D59B2B] transition-colors">
                                    Espace Pro
                                </Link>
                            </li>
                            <li>
                                <Link href="/faq-visibilite-referencement" className="hover:text-[#D59B2B] transition-colors">
                                    FAQ Visibilité & Référencement
                                </Link>
                            </li>
                            <li>
                                <Link href="/carrieres" className="hover:text-[#D59B2B] transition-colors">
                                    Recrutement / Carrières
                                </Link>
                            </li>
                            <li>
                                <Link href="/contact" className="hover:text-[#D59B2B] transition-colors">
                                    Contact
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Informations légales */}
                    <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-4">
                            Informations légales
                        </h3>
                        <ul className="space-y-2.5 text-sm">
                            <li>
                                <Link href="/mentions-legales" className="hover:text-[#D59B2B] transition-colors">
                                    Mentions Légales
                                </Link>
                            </li>
                            <li>
                                <Link href="/politique-confidentialite" className="hover:text-[#D59B2B] transition-colors">
                                    Politique de Confidentialité
                                </Link>
                            </li>
                            <li>
                                <Link href="/politique-cookies" className="hover:text-[#D59B2B] transition-colors">
                                    Politique de Cookies
                                </Link>
                            </li>
                            <li>
                                <Link href="/cgu" className="hover:text-[#D59B2B] transition-colors">
                                    Conditions Générales d&apos;Utilisation (CGU)
                                </Link>
                            </li>
                            <li>
                                <Link href="/cgv" className="hover:text-[#D59B2B] transition-colors">
                                    Conditions Générales de Vente (CGV)
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                    <p>&copy; {new Date().getFullYear()} {siteTitle}. Tous droits réservés.</p>
                    <div className="flex items-center gap-5">
                        <Link href="/espace-pro" className="hover:text-slate-300 transition-colors">
                            Accès Professionnels
                        </Link>
                        <span className="text-slate-700" aria-hidden="true">·</span>
                        <Link href="/commercial/login" rel="nofollow" className="hover:text-slate-300 transition-colors">
                            Accès Commercial
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
