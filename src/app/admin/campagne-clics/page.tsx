"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MousePointerClick, UserCheck, RefreshCw, ExternalLink, Ban, BarChart3 } from "lucide-react";

export default function CampagneClicsDashboardPage() {
    const [campaign, setCampaign] = useState("ALL_BET");
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const loadStats = async (c = campaign) => {
        setLoading(true);
        try {
            const res = await fetch(`/api/track-click?stats=1&c=${encodeURIComponent(c)}`);
            if (res.ok) {
                setData(await res.json());
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStats(campaign);
        const timer = setInterval(() => loadStats(campaign), 15000);
        return () => clearInterval(timer);
    }, [campaign]);

    const totals = data?.totals || { allClicks: 0, allUnique: 0, inscriptionClicks: 0, inscriptionUnique: 0 };

    return (
        <div className="min-h-screen bg-slate-50 p-6 md:p-10 font-sans text-slate-900">
            <div className="max-w-6xl mx-auto space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <span className="text-xs font-extrabold uppercase tracking-widest text-[#D59B2B]">
                            Tracking Emailing Gainable.fr • Temps Réel
                        </span>
                        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1F2D3D] mt-1 flex items-center gap-2.5">
                            <BarChart3 className="h-7 w-7 text-blue-600" />
                            Suivi des Clics — Campagne Bureaux d&apos;Études CVC
                        </h1>
                        <p className="text-xs text-slate-500 mt-1">
                            Mesure exacte en base PostgreSQL des clics vers <strong>/inscription</strong> et les liens de l&apos;email (actualisation auto toutes les 15s).
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <select
                            value={campaign}
                            onChange={(e) => setCampaign(e.target.value)}
                            className="px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                        >
                            <option value="ALL_GLOBAL">🌍 Toutes les campagnes (BET + CVC)</option>
                            <optgroup label="Campagne Acquisition CVC (FR + CH + BE)">
                                <option value="ALL_CVC">🔥 Tous les 5 envois CVC (FR/CH/BE)</option>
                                <option value="cvc_1_video_pourquoi">CVC #1 — Vidéo Pourquoi Gainable.fr</option>
                                <option value="cvc_2_devis_gainable_vrv">CVC #2 — Devis Gainable, VRV &amp; Split</option>
                                <option value="cvc_3_expert_verifie">CVC #3 — Label Expert Vérifié</option>
                                <option value="cvc_4_seo_120_articles">CVC #4 — 120 Articles SEO &amp; FR/CH/BE</option>
                                <option value="cvc_5_cloture_demo">CVC #5 — Transformation &amp; RDV Démo</option>
                            </optgroup>
                            <optgroup label="Campagne Bureaux d'Études CVC">
                                <option value="ALL_BET">📐 Tous les 5 envois BET cumulés</option>
                                <option value="bet_1_lundi_09h">BET #1 — Lundi 09h Ouverture</option>
                                <option value="bet_2_lundi_17h">BET #2 — Lundi 17h 120 Articles SEO</option>
                                <option value="bet_3_mardi_10h">BET #3 — Mardi 10h Partenariats</option>
                                <option value="bet_4_jeudi_10h">BET #4 — Jeudi 10h National/Inter</option>
                                <option value="bet_5_vendredi_08h">BET #5 — Vendredi 08h Dernières places</option>
                            </optgroup>
                        </select>
                        <button
                            type="button"
                            onClick={() => loadStats(campaign)}
                            className="px-4 py-2.5 bg-[#1F2D3D] hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                            Actualiser
                        </button>
                        <Link
                            href="/admin"
                            className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold"
                        >
                            ← Admin
                        </Link>
                    </div>
                </div>

                {/* KPI CARDS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-emerald-600 text-white rounded-2xl p-5 shadow-md">
                        <div className="text-xs font-bold text-emerald-100 flex items-center justify-between">
                            <span>🎯 Clics vers /inscription</span>
                            <UserCheck className="h-4 w-4" />
                        </div>
                        <div className="text-3xl font-black mt-2 font-mono">{totals.inscriptionClicks}</div>
                        <div className="text-[11px] text-emerald-100 mt-1 font-semibold">
                            dont <strong>{totals.inscriptionUnique}</strong> visiteurs uniques
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                        <div className="text-xs font-bold text-slate-500 flex items-center justify-between">
                            <span>🖱️ Total Clics (Tous liens)</span>
                            <MousePointerClick className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="text-3xl font-black text-slate-900 mt-2 font-mono">{totals.allClicks}</div>
                        <div className="text-[11px] text-slate-500 mt-1">
                            sur l&apos;ensemble des boutons du mail
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                        <div className="text-xs font-bold text-slate-500 flex items-center justify-between">
                            <span>👤 Visiteurs Uniques Totaux</span>
                            <ExternalLink className="h-4 w-4 text-[#D59B2B]" />
                        </div>
                        <div className="text-3xl font-black text-slate-900 mt-2 font-mono">{totals.allUnique}</div>
                        <div className="text-[11px] text-slate-500 mt-1">hors robots anti-spam</div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                        <div className="text-xs font-bold text-slate-500 flex items-center justify-between">
                            <span>🔕 Désinscriptions RGPD</span>
                            <Ban className="h-4 w-4 text-red-500" />
                        </div>
                        <div className="text-3xl font-black text-slate-900 mt-2 font-mono">{data?.unsubscribes || 0}</div>
                        <div className="text-[11px] text-slate-500 mt-1">ajoutés en liste noire</div>
                    </div>
                </div>

                {/* DÉTAIL PAR BOUTON */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                        <h2 className="font-extrabold text-sm text-[#1F2D3D] uppercase tracking-wider">
                            Répartition par bouton cliqué
                        </h2>
                        {!data?.byButton || data.byButton.length === 0 ? (
                            <p className="text-xs text-slate-400 italic py-6 text-center">
                                Aucun clic enregistré pour le moment. Testez un lien de l&apos;email pour vérifier le compteur en direct !
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {data.byButton.map((row: any, i: number) => (
                                    <div
                                        key={i}
                                        className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                                    >
                                        <div>
                                            <div className="font-extrabold text-slate-900">{row.button}</div>
                                            <div className="text-[11px] text-slate-500">Cible : /{row.targetKey}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-black text-blue-700 text-sm font-mono">{row.totalClicks} clics</div>
                                            <div className="text-[10px] text-slate-500">{row.uniqueVisitors} uniques</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* DERNIERS CLICS HORODATÉS */}
                    <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                        <h2 className="font-extrabold text-sm text-[#1F2D3D] uppercase tracking-wider">
                            100 derniers clics en direct
                        </h2>
                        {!data?.recentClicks || data.recentClicks.length === 0 ? (
                            <p className="text-xs text-slate-400 italic py-6 text-center">En attente des premiers clics...</p>
                        ) : (
                            <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 text-xs">
                                {data.recentClicks.map((c: any) => (
                                    <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                                        <div>
                                            <span className="font-extrabold text-slate-800">{c.button}</span>
                                            <span className="ml-2 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                                                ➔ /{c.targetKey}
                                            </span>
                                            {c.recipientEmail && (
                                                <span className="ml-2 text-blue-700 font-semibold">{c.recipientEmail}</span>
                                            )}
                                        </div>
                                        <span className="text-[11px] text-slate-500 font-mono shrink-0">
                                            {new Date(c.createdAt).toLocaleString("fr-FR")}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
