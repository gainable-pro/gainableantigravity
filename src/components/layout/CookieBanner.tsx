"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Cookie, X } from "lucide-react";
import { usePathname } from "next/navigation";

export function CookieBanner() {
    const pathname = usePathname();
    const isLandingPage = pathname === '/demo' || pathname === '/inscription' || pathname?.startsWith('/demo');


    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (isLandingPage) return;
        const consent = localStorage.getItem("cookie-consent");
        if (!consent) {
            // Delay showing to not overwhelm the user immediately
            const timer = setTimeout(() => setIsVisible(true), 2000);
            return () => clearTimeout(timer);
        }
    }, [isLandingPage]);

    if (isLandingPage || !isVisible) return null;

    const handleAccept = () => {
        localStorage.setItem("cookie-consent", "accepted");
        setIsVisible(false);
    };

    const handleDecline = () => {
        localStorage.setItem("cookie-consent", "declined");
        setIsVisible(false);
    };

    if (!isVisible) return null;

    return (
        <div className="fixed bottom-3 left-3 right-3 md:bottom-6 md:left-auto md:right-6 md:max-w-sm z-[100] animate-in slide-in-from-bottom-5 duration-300">
            <div className="bg-white/95 backdrop-blur rounded-xl shadow-xl border border-slate-200 p-3.5 sm:p-4 relative overflow-hidden">
                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 shrink-0">
                            <Cookie className="w-3.5 h-3.5" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-800">Cookies &amp; Confidentialité</h3>
                        <button
                            onClick={() => setIsVisible(false)}
                            className="ml-auto text-slate-400 hover:text-slate-600 transition-colors p-0.5"
                            aria-label="Fermer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-snug mb-3">
                        Nous utilisons des cookies pour améliorer votre navigation et mesurer l&apos;audience ({" "}
                        <Link href="/politique-confidentialite" className="text-amber-600 hover:underline font-medium">
                            confidentialité
                        </Link>
                        ).
                    </p>

                    <div className="flex flex-row items-center gap-2">
                        <Button
                            onClick={handleAccept}
                            size="sm"
                            className="bg-slate-900 hover:bg-slate-800 text-white font-semibold flex-1 h-8 text-xs px-3"
                        >
                            Tout accepter
                        </Button>
                        <Button
                            onClick={handleDecline}
                            variant="outline"
                            size="sm"
                            className="border-slate-200 text-slate-600 hover:bg-slate-50 flex-1 h-8 text-xs px-3"
                        >
                            Refuser
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
