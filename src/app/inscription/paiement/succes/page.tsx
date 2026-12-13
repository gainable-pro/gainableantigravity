"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ArrowRight, Loader2, AlertTriangle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

function PaymentSuccessContent() {
    const searchParams = useSearchParams();
    const sessionId = searchParams?.get("session_id") || "";

    const [status, setStatus] = useState<"verifying" | "ready" | "error">(
        sessionId ? "verifying" : "ready"
    );
    const [companyName, setCompanyName] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [autoConnected, setAutoConnected] = useState<boolean>(false);
    const [errorMsg, setErrorMsg] = useState<string>("");

    useEffect(() => {
        if (!sessionId) {
            setStatus("ready");
            return;
        }

        let cancelled = false;

        async function verifyAndConnect() {
            try {
                const res = await fetch("/api/stripe/verify-checkout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ sessionId }),
                });
                const data = await res.json();
                if (cancelled) return;

                if (!res.ok || !data.ok) {
                    setErrorMsg(
                        data?.message ||
                            "Votre paiement n'a pas encore pu être confirmé automatiquement."
                    );
                    setStatus("error");
                    return;
                }

                setCompanyName(data.nomEntreprise || "");
                setEmail(data.email || "");
                setAutoConnected(Boolean(data.autoConnected));
                setStatus("ready");
            } catch {
                if (!cancelled) {
                    setErrorMsg("Impossible de vérifier la session de paiement pour le moment.");
                    setStatus("error");
                }
            }
        }

        verifyAndConnect();
        return () => {
            cancelled = true;
        };
    }, [sessionId]);

    if (status === "verifying") {
        return (
            <div className="bg-white rounded-2xl shadow-xl p-10 md:p-12 max-w-lg w-full text-center">
                <div className="w-20 h-20 bg-amber-50 text-[#D59B2B] rounded-full flex items-center justify-center mx-auto mb-6">
                    <Loader2 className="w-10 h-10 animate-spin" />
                </div>
                <h1 className="text-2xl font-bold text-[#1F2D3D] mb-3">
                    Activation de votre compte en cours...
                </h1>
                <p className="text-slate-600 text-base">
                    Validation de votre paiement Stripe, création de votre fiche expert et connexion automatique à votre Espace Pro.
                </p>
            </div>
        );
    }

    if (status === "error") {
        return (
            <div className="bg-white rounded-2xl shadow-xl p-10 md:p-12 max-w-lg w-full text-center">
                <div className="w-20 h-20 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertTriangle className="w-10 h-10" />
                </div>
                <h1 className="text-2xl font-bold text-[#1F2D3D] mb-3">
                    Vérification du paiement en attente
                </h1>
                <p className="text-slate-600 mb-6 text-base leading-relaxed">
                    {errorMsg}
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6 text-sm text-slate-600">
                    Notre équipe a été notifiée automatiquement. Si besoin, contactez-nous à{" "}
                    <a href="mailto:contact@gainable.fr" className="font-bold text-[#D59B2B] underline">
                        contact@gainable.fr
                    </a>.
                </div>
                <div className="space-y-3">
                    <Button asChild className="w-full bg-[#1F2D3D] hover:bg-slate-800 text-white py-6 text-base rounded-xl">
                        <Link href="/inscription">Retour à la page d&apos;inscription</Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 max-w-xl w-full text-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5 animate-in zoom-in duration-500">
                <CheckCircle2 className="w-11 h-11" />
            </div>

            {autoConnected && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-4">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Vous êtes automatiquement connecté(e){companyName ? ` — ${companyName}` : ""}
                </div>
            )}

            <h1 className="text-2xl md:text-3xl font-bold text-[#1F2D3D] mb-3">
                Inscription &amp; Paiement Confirmés !
            </h1>

            <p className="text-slate-600 mb-6 text-base md:text-lg leading-relaxed">
                Merci ! Votre abonnement est activé et votre compte expert est désormais{" "}
                <span className="font-bold text-emerald-600">opérationnel</span>.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 mb-8 text-left space-y-3 text-sm text-slate-700">
                <div className="flex items-start gap-2.5">
                    <Mail className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                    <p>
                        <strong>E-mail de confirmation envoyé :</strong> un message vient de vous être adressé par{" "}
                        <span className="font-semibold text-[#1F2D3D]">contact@gainable.fr</span>
                        {email ? ` sur ${email}` : ""} (ainsi que votre facture disponible dans votre espace).
                    </p>
                </div>
                <p className="pt-2 border-t border-slate-200/80">
                    <strong>Prochaine étape recommandée :</strong> accédez dès maintenant à votre Espace Pro pour{" "}
                    <strong>finaliser votre fiche entreprise</strong> (logo, photos de chantiers, rayon d&apos;intervention et premiers articles SEO).
                </p>
            </div>

            <div className="space-y-4">
                <Button
                    asChild
                    className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white py-6 text-base md:text-lg font-bold rounded-xl shadow-lg hover:shadow-xl transition-all"
                >
                    <Link href={autoConnected ? "/dashboard" : "/auth/login?redirect=/dashboard"}>
                        Finaliser ma fiche dans mon Espace Pro
                        <ArrowRight className="w-5 h-5 ml-2" />
                    </Link>
                </Button>
                <Link href="/" className="block text-slate-400 hover:text-slate-600 text-sm">
                    Retour à l&apos;accueil
                </Link>
            </div>
        </div>
    );
}

export default function PaymentSuccessPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <Suspense
                fallback={
                    <div className="bg-white rounded-2xl shadow-xl p-12 max-w-lg w-full text-center">
                        <Loader2 className="w-10 h-10 animate-spin text-[#D59B2B] mx-auto mb-4" />
                        <p className="text-slate-600">Chargement de votre confirmation...</p>
                    </div>
                }
            >
                <PaymentSuccessContent />
            </Suspense>
        </div>
    );
}
