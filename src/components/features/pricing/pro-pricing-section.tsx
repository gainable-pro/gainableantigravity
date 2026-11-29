"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Building2, Briefcase, FileText, CheckCircle2 } from "lucide-react";
import { useCountry } from "@/components/layout/country-provider";

export function ProPricingSection({ showRedirect = true }: { showRedirect?: boolean }) {
    const { isMaroc } = useCountry();
    const [billingInterval, setBillingInterval] = useState<'yearly' | 'monthly'>('yearly');

    const signupLink = "/inscription#offres";

    return (
        <section className="py-20 bg-white" id="tarifs">
            <div className="container max-w-7xl mx-auto px-4">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-black mb-4 uppercase tracking-wider shadow-xs">
                        <span className="text-amber-600 animate-pulse">⚡</span>
                        <span>
                            {isMaroc
                                ? "OFFRE PRIVILÈGE EXPERT CVC MAROC : 8 500 MAD HT / AN AU LIEU DE 12 000 MAD HT • -3 500 MAD DE REMISE"
                                : "OFFRE PRIVILÈGE EXPERT CVC : 1 200 € HT / AN AU LIEU DE 1 550 € HT • -350 € DE REMISE IMMÉDIATE"}
                        </span>
                    </div>
                    <h2 className="text-3xl md:text-5xl font-black tracking-tight text-slate-900 mb-4 leading-tight">
                        Des formules simples et <span className="bg-gradient-to-r from-[#D59B2B] to-[#b58221] bg-clip-text text-transparent">transparentes</span>
                    </h2>
                    <p className="text-slate-500 text-base md:text-lg font-light leading-relaxed max-w-2xl mx-auto">
                        {isMaroc
                            ? "Rejoignez le réseau de référence en génie climatique au Maroc. Aucun intermédiaire, visibilité directe auprès des clients qualifiés."
                            : "Choisissez la formule adaptée à vos besoins. Aucun frais caché, aucun engagement de durée pour l'offre mensuelle."}
                    </p>
                </div>

                <div className={`grid gap-8 items-stretch pt-4 ${isMaroc ? 'md:grid-cols-2 max-w-5xl mx-auto' : 'md:grid-cols-3'}`}>
                    
                    {/* CARD 1: BUREAU D'ÉTUDE */}
                    <div className="rounded-3xl p-8 border border-slate-200 shadow-lg hover:shadow-xl transition-all relative flex flex-col h-full bg-white">
                        <div className="mb-6">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-5 border border-emerald-100/40">
                                <Briefcase className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900">Bureau d'étude</h3>
                            <p className="text-slate-400 text-xs mt-1">Pour les experts en thermique</p>
                            <div className="mt-4">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-emerald-600 font-extrabold text-4xl tracking-tight">Offert</span>
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/50 px-2 py-0.5 rounded-md uppercase tracking-wider">
                                        Pour les 100 premiers
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="h-px bg-slate-100 w-full mb-6" />

                        <ul className="space-y-3.5 mb-8 flex-1">
                            {[
                                "0% commission sur contact",
                                "0 vente de contact",
                                isMaroc ? "Visibilité sur Gainable.ma" : "Visibilité sur Gainable.fr",
                                "Page dédiée",
                                "Création 10 articles / mois (Optimisé SEO)",
                                isMaroc ? "Zone d'intervention élargie sur tout le Maroc" : "Zone d'intervention possible élargie sur toute la France",
                                "Assistant IA : Génération intégrale du contenu",
                                "SEO standard",
                                "Leads & contacts illimités",
                                "Accès codes APE / Ingénierie thermique"
                            ].map((feat, i) => (
                                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                    <span className="leading-snug">{feat}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-auto pt-2">
                            <Link href={signupLink} className="w-full">
                                <Button variant="outline" className="w-full py-6 rounded-xl font-bold text-slate-700 hover:bg-slate-100">
                                    Choisir cette offre
                                </Button>
                            </Link>
                        </div>
                    </div>

                    {/* CARD 2: SOCIÉTÉ EXPERT CVC (Recommandé) */}
                    <div className="rounded-3xl p-8 border-2 border-[#D59B2B] shadow-2xl relative flex flex-col h-full bg-white transform md:-translate-y-4">
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-[#D59B2B] to-[#b58221] text-white px-4 py-1.5 rounded-full text-xs font-black tracking-wider uppercase shadow-md">
                            Recommandé
                        </div>
                        <div className="mb-6 mt-2">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D59B2B] to-[#b58221] flex items-center justify-center text-white mb-5 shadow-md shadow-[#D59B2B]/20">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900">
                                {isMaroc ? "Société Expert CVC Maroc" : "Société Expert CVC"}
                            </h3>
                            <p className="text-slate-400 text-xs mt-1">Pour les installateurs clim / PAC</p>

                            {/* Toggle Switch */}
                            <div className="flex items-center gap-1 mt-5 mb-4 bg-slate-100 p-1 rounded-xl w-full border border-slate-200/40">
                                <button
                                    type="button"
                                    className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${billingInterval === 'yearly' ? 'bg-white text-[#1F2D3D] shadow-sm ring-1 ring-slate-200/30' : 'text-slate-500 hover:text-slate-800'}`}
                                    onClick={() => setBillingInterval('yearly')}
                                >
                                    Annuel
                                </button>
                                <button
                                    type="button"
                                    className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${billingInterval === 'monthly' ? 'bg-[#1F2D3D] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                                    onClick={() => setBillingInterval('monthly')}
                                >
                                    Mensuel
                                </button>
                            </div>

                            <div className="mt-4">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-[#D59B2B] font-black text-4xl tracking-tight">
                                        {isMaroc
                                            ? (billingInterval === 'yearly' ? '8 500 MAD' : '1 000 MAD')
                                            : (billingInterval === 'yearly' ? '1 200 €' : '120 €')}
                                    </span>
                                    <span className="text-base text-slate-400 line-through font-semibold">
                                        {isMaroc
                                            ? (billingInterval === 'yearly' ? '12 000 MAD' : '1 200 MAD')
                                            : (billingInterval === 'yearly' ? '1 550 €' : '160 €')}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-slate-500 font-medium">
                                        {billingInterval === 'yearly' ? ' / an HT' : ' / mois HT'}
                                    </span>
                                    <span className="text-[10px] font-black text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
                                        <span>🔥</span> Tarif Privilège
                                    </span>
                                </div>
                            </div>

                            {/* Flash Promo Box */}
                            <div className="mt-3.5 p-3 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-400/15 to-amber-500/10 border border-amber-300/90 text-left">
                                <div className="flex items-center gap-1.5">
                                    <span className="flex h-2 w-2 relative">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#D59B2B]"></span>
                                    </span>
                                    <span className="text-[11px] font-black text-amber-900 uppercase tracking-wide">
                                        ⚡ {isMaroc ? "OFFRE PRIVILÈGE PARTENAIRE MAROC" : "OFFRE PRIVILÈGE PARTENAIRE"}
                                    </span>
                                </div>
                                <div className="text-[11px] font-bold text-amber-800 mt-1">
                                    Tarif annuel préférentiel garanti
                                </div>
                                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                                    {isMaroc ? (
                                        <>Profitez de <strong>-3 500 MAD de remise immédiate</strong> sur le tarif de base de <strong>12 000 MAD HT / an</strong>.</>
                                    ) : (
                                        <>Profitez de <strong>-350 € de remise immédiate</strong> sur le tarif de base de <strong>1 550 € HT / an</strong>.</>
                                    )}
                                </p>
                            </div>

                            {/* Commitment Note */}
                            <div className="mt-3 text-[11px] leading-relaxed text-slate-500 bg-amber-50/10 p-3 rounded-xl border border-amber-200/20 text-left">
                                <span className="text-[#D59B2B] font-bold">
                                    {billingInterval === 'monthly' ? 'Engagement 12 mois reconductible.' : 'Abonnement annuel reconductible.'}
                                </span>
                                <br />
                                Résiliation possible 1 mois avant la date d'anniversaire.
                            </div>
                        </div>

                        <div className="h-px bg-slate-100 w-full mb-6" />

                        <ul className="space-y-3.5 mb-8 flex-1">
                            {[
                                "0% commission sur contact",
                                "0 vente de contact",
                                "Outil d'Audit SEO & Analyse Concurrentielle en direct",
                                isMaroc ? "Priorité SEO réelle et mesurable au Maroc" : "Priorité SEO réelle et mesurable",
                                isMaroc ? "Mise en avant Premium (Gainable.ma + Carte)" : "Mise en avant Premium (Site + Carte)",
                                isMaroc ? "Badge Expert visible (Confiance & AMPF)" : "Badge Expert visible (Confiance)",
                                isMaroc ? "Création 10 articles / mois (Optimisé SEO Maroc)" : "Création 10 articles / mois (Optimisé SEO)",
                                "Assistant IA : Génération intégrale du contenu",
                                isMaroc ? "Leads qualifiés orientés installation (Villas, Tertiaire, Riads)" : "Leads qualifiés orientés installation",
                                "Le client choisit lui-même",
                                "Toutes fonctionnalités incluses"
                            ].map((feat, i) => (
                                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 font-medium">
                                    <CheckCircle2 className="w-4 h-4 text-[#D59B2B] shrink-0 mt-0.5" />
                                    <span className="leading-snug">{feat}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-auto pt-2">
                            <Link href={signupLink} className="w-full">
                                <Button className="w-full py-6 rounded-xl font-bold text-white bg-[#1F2D3D] hover:bg-[#2c3e50] shadow-lg hover:shadow-xl transition-all">
                                    Choisir l'offre Expert
                                </Button>
                            </Link>
                        </div>
                    </div>

                    {/* CARD 3: DIAGNOSTIQUEUR (Uniquement hors Maroc) */}
                    {!isMaroc && (
                        <div className="rounded-3xl p-8 border border-slate-200 shadow-lg hover:shadow-xl transition-all relative flex flex-col h-full bg-white">
                            <div className="mb-6">
                                <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600 mb-5 border border-purple-100/40">
                                    <FileText className="w-6 h-6" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900">Diagnostiqueur</h3>
                                <p className="text-slate-400 text-xs mt-1">Pour les cabinets de diagnostic / DPE</p>

                                <div className="mt-4">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-purple-600 font-black text-4xl tracking-tight">
                                            {billingInterval === 'yearly' ? '750 €' : '90 €'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-xs text-slate-500 font-medium">
                                            {billingInterval === 'yearly' ? ' / an HT' : ' / mois HT'}
                                        </span>
                                        <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/50 px-2 py-0.5 rounded-md uppercase tracking-wider">
                                            Tarif lancement
                                        </span>
                                    </div>
                                </div>

                                <div className="mt-4 text-[11px] leading-relaxed text-slate-500 bg-purple-50/5 p-3 rounded-xl border border-purple-200/10 text-left">
                                    <span className="text-[#D59B2B] font-bold">
                                        {billingInterval === 'monthly' ? 'Engagement 12 mois reconductible.' : 'Abonnement annuel reconductible.'}
                                    </span>
                                    <br />
                                    Résiliation possible 1 mois avant la date d'anniversaire.
                                </div>
                            </div>

                            <div className="h-px bg-slate-100 w-full mb-6" />

                            <ul className="space-y-3.5 mb-8 flex-1">
                                {[
                                    "0% commission sur contact",
                                    "0 vente de contact",
                                    "Outil d'Audit SEO & Analyse Concurrentielle en direct",
                                    "Visibilité locale sur Gainable.fr",
                                    "Page PRO dédiée",
                                    "Création 10 articles / mois (Optimisé SEO)",
                                    "Assistant IA : Génération intégrale du contenu",
                                    "Carte interactive",
                                    "Leads & contacts illimités",
                                    "Missions de diagnostic",
                                    "Le client choisit lui-même"
                                ].map((feat, i) => (
                                    <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                                        <CheckCircle2 className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                                        <span className="leading-snug">{feat}</span>
                                    </li>
                                ))}
                            </ul>

                            <div className="mt-auto pt-2">
                                <Link href={signupLink} className="w-full">
                                    <Button variant="outline" className="w-full py-6 rounded-xl font-bold text-slate-700 hover:bg-slate-100">
                                        Choisir cette offre
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
