"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, MailX } from "lucide-react";

function UnsubscribeFormContent() {
    const searchParams = useSearchParams();
    const initialEmail = searchParams?.get("email") || searchParams?.get("e") || "";
    const campaign = searchParams?.get("c") || "bet_lancement_100";

    const [email, setEmail] = useState(initialEmail);
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (initialEmail && initialEmail.includes("@") && !initialEmail.includes("{") && !initialEmail.includes("[")) {
            setEmail(initialEmail);
        } else {
            setEmail("");
        }
    }, [initialEmail]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            const res = await fetch("/api/unsubscribe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, campaign }),
            });
            if (res.ok) {
                setDone(true);
            } else {
                const d = await res.json();
                setError(d.message || "Une erreur est survenue.");
            }
        } catch {
            setError("Erreur réseau, veuillez réessayer.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-8 shadow-lg text-center space-y-5">
                <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
                    {done ? (
                        <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                    ) : (
                        <MailX className="h-7 w-7 text-[#1F2D3D]" />
                    )}
                </div>

                {done ? (
                    <div className="space-y-3">
                        <h1 className="text-xl font-extrabold text-[#1F2D3D]">Désinscription confirmée</h1>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            L&apos;adresse <strong>{email}</strong> a bien été retirée de notre liste de diffusion professionnelle conformément au RGPD.
                        </p>
                        <Link
                            href="https://www.gainable.fr"
                            className="inline-block mt-3 text-xs font-bold text-[#D59B2B] hover:underline"
                        >
                            Retourner sur Gainable.fr
                        </Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 text-left">
                        <div className="text-center space-y-1">
                            <h1 className="text-xl font-extrabold text-[#1F2D3D]">Gestion de vos préférences email</h1>
                            <p className="text-xs text-slate-500">
                                Confirmez votre adresse email professionnelle pour ne plus recevoir nos communications d&apos;information Gainable.fr.
                            </p>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Votre adresse email :</label>
                            <input
                                type="email"
                                required
                                placeholder="contact@bureau-etudes.fr"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1F2D3D]"
                            />
                        </div>

                        {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-[#1F2D3D] hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                        >
                            {loading ? "Traitement en cours..." : "Me désinscrire immédiatement"}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}

export default function DesinscriptionPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
            <UnsubscribeFormContent />
        </Suspense>
    );
}
