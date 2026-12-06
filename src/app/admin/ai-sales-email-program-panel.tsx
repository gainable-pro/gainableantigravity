"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Calendar,
    MousePointerClick,
    Flame,
    Mail,
    ExternalLink,
    Copy,
    Check,
    RefreshCw,
    Eye,
    X,
} from "lucide-react";

export function AiSalesEmailProgramPanel() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [countryFilter, setCountryFilter] = useState<string>("ALL");
    const [waveFilter, setWaveFilter] = useState<string>("ALL");
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>("diag_1_lundi");
    const [videoMode, setVideoMode] = useState<"short" | "presentation">("short");
    const [htmlCache, setHtmlCache] = useState<Record<string, { htmlShort30s: string; htmlFull1m: string }>>({});
    const [loadingHtml, setLoadingHtml] = useState(false);
    const [togglingCloud, setTogglingCloud] = useState(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [modalHtmlEmail, setModalHtmlEmail] = useState<{
        title: string;
        html: string;
    } | null>(null);

    const loadProgramData = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/ai-sales/email-program");
            if (res.ok) {
                const json = await res.json();
                setData(json);
                const preloaded: Record<string, { htmlShort30s: string; htmlFull1m: string }> = {};
                for (const t of json?.templates || []) {
                    if (t.htmlShort30s && t.htmlFull1m) {
                        preloaded[t.id] = {
                            htmlShort30s: t.htmlShort30s,
                            htmlFull1m: t.htmlFull1m,
                        };
                    }
                }
                if (Object.keys(preloaded).length > 0) {
                    setHtmlCache((prev) => ({ ...prev, ...preloaded }));
                }
            }
        } catch (err) {
            console.error("[EmailProgramPanel]", err);
        } finally {
            setLoading(false);
        }
    }, [selectedTemplateId]);

    useEffect(() => {
        loadProgramData();
    }, [loadProgramData]);

    const templates: any[] = data?.templates || [];
    const filteredTemplates = templates.filter((t) => {
        const matchCountry = countryFilter === "ALL" || t.countryCode === countryFilter;
        const matchWave = waveFilter === "ALL" || t.waveKey === waveFilter;
        return matchCountry && matchWave;
    });

    const activeTemplate =
        filteredTemplates.find((t) => t.id === selectedTemplateId) ||
        filteredTemplates[0] ||
        templates[0] ||
        null;

    const activeCached = activeTemplate ? htmlCache[activeTemplate.id] : null;
    const activeHtml = activeTemplate
        ? videoMode === "short"
            ? activeCached?.htmlShort30s || activeTemplate.htmlShort30s || ""
            : activeCached?.htmlFull1m || activeTemplate.htmlFull1m || ""
        : "";

    useEffect(() => {
        if (!activeTemplate) return;
        if (htmlCache[activeTemplate.id] || (activeTemplate.htmlShort30s && activeTemplate.htmlFull1m)) {
            return;
        }
        let cancelled = false;
        setLoadingHtml(true);
        fetch(`/api/admin/ai-sales/email-program?onlyHtmlId=${encodeURIComponent(activeTemplate.id)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((resJson) => {
                if (!cancelled && resJson?.htmlShort30s && resJson?.htmlFull1m) {
                    setHtmlCache((prev) => ({
                        ...prev,
                        [activeTemplate.id]: {
                            htmlShort30s: resJson.htmlShort30s,
                            htmlFull1m: resJson.htmlFull1m,
                        },
                    }));
                }
            })
            .catch(() => {})
            .finally(() => {
                if (!cancelled) setLoadingHtml(false);
            });
        return () => {
            cancelled = true;
        };
    }, [activeTemplate, htmlCache]);
    const activeLandingUrl = activeTemplate
        ? videoMode === "short"
            ? activeTemplate.landingShortUrl
            : activeTemplate.landingFullUrl
        : "";

    const handleCopyHtml = async () => {
        if (!activeHtml || !activeTemplate) return;
        try {
            await navigator.clipboard.writeText(activeHtml);
            setCopiedId(activeTemplate.id);
            setTimeout(() => setCopiedId(null), 2500);
        } catch {}
    };

    const analytics = data?.analytics || {
        totalClicks: 0,
        clicksToday: 0,
        hotCompaniesCount: 0,
        sentEmailsCount: 0,
        draftsPreparedCount: 0,
        ctrPercent: 0,
    };

    const cloudAutopilot = data?.cloudAutopilot || {
        enabled: true,
        verifiedDomains: [],
        warmupPhase: "Chauffage progressif anti-spam",
        perDomainDailyCap: 220,
        dailyTotalCap: 660,
        sentToday: 0,
        totalSentByCloud: 0,
    };

    const handleToggleCloudAutopilot = async () => {
        setTogglingCloud(true);
        try {
            const nextState = !cloudAutopilot.enabled;
            const res = await fetch("/api/admin/ai-sales/email-program", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ enabled: nextState }),
            });
            if (res.ok) {
                await loadProgramData();
            }
        } catch {}
        setTogglingCloud(false);
    };

    return (
        <div className="space-y-6">
            {/* CLOUD AUTOPILOT BANNER (100% WEB — WORKS EVEN WHEN PC IS OFF) */}
            <div
                className={`rounded-xl p-4 border flex flex-wrap items-center justify-between gap-4 ${
                    cloudAutopilot.enabled
                        ? "bg-emerald-950/30 border-emerald-500/40"
                        : "bg-amber-950/30 border-amber-500/40"
                }`}
            >
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-white">
                            ☁️ Pilote Automatique Cloud 24h/24 (Fonctionne PC Éteint / Fermé) :
                        </span>
                        <Badge
                            className={
                                cloudAutopilot.enabled
                                    ? "bg-emerald-500 text-slate-950 font-extrabold"
                                    : "bg-amber-500 text-slate-950 font-extrabold"
                            }
                        >
                            {cloudAutopilot.enabled ? "✅ ACTIF SUR SERVEUR WEB" : "⏸️ EN PAUSE"}
                        </Badge>
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                        Envoi étalé automatiquement 6 fois par jour (08h15 → 18h15) depuis le Cloud Vercel + Supabase avec{" "}
                        <strong className="text-amber-300">{cloudAutopilot.warmupPhase}</strong> • Plafond anti-spam actuel :{" "}
                        <strong className="text-emerald-300">
                            {cloudAutopilot.sentToday} / {cloudAutopilot.dailyTotalCap} emails/jour
                        </strong>{" "}
                        sur vos domaines vérifiés ({(cloudAutopilot.verifiedDomains || []).join(", ") || "en détection"}).
                    </div>
                </div>

                <Button
                    size="sm"
                    disabled={togglingCloud}
                    onClick={handleToggleCloudAutopilot}
                    className={
                        cloudAutopilot.enabled
                            ? "bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold text-xs"
                            : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
                    }
                >
                    {cloudAutopilot.enabled
                        ? "⏸️ Mettre en pause le Pilote Cloud"
                        : "▶️ Réactiver le Pilote Cloud (PC Éteint)"}
                </Button>
            </div>

            {/* TOP 4 KPI CARDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-amber-400" />
                        Programme Déc. → Fin Février
                    </div>
                    <div className="text-2xl font-extrabold text-white mt-1">
                        {templates.length || 222} envois HTML
                    </div>
                    <div className="text-[11px] text-amber-300 mt-1">
                        2 Diag Immo (DIAG100 : {data?.diag100Promo?.usedCount || 0}/100 utilisés) + 220 CVC (10 pays)
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-sky-400" />
                        Emails Envoyés / Préparés
                    </div>
                    <div className="text-2xl font-extrabold text-white mt-1">
                        {analytics.sentEmailsCount}{" "}
                        <span className="text-sm font-normal text-slate-400">
                            ({analytics.draftsPreparedCount} générés)
                        </span>
                    </div>
                    <div className="text-[11px] text-sky-400 mt-1">
                        Dates d&apos;envoi horodatées en direct
                    </div>
                </div>

                <div className="bg-slate-900 border border-emerald-500/30 rounded-xl p-4">
                    <div className="text-xs text-emerald-300 flex items-center gap-1.5">
                        <MousePointerClick className="h-3.5 w-3.5 text-emerald-400" />
                        Total Clics Vidéo &amp; Site
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                        {analytics.totalClicks}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1">
                        +{analytics.clicksToday} clic(s) aujourd&apos;hui (mCampaign + Agence IA)
                    </div>
                </div>

                <div className="bg-slate-900 border border-orange-500/30 rounded-xl p-4">
                    <div className="text-xs text-orange-300 flex items-center gap-1.5">
                        <Flame className="h-3.5 w-3.5 text-orange-400" />
                        Entreprises Chaudes (Cliqueurs)
                    </div>
                    <div className="text-2xl font-extrabold text-orange-400 mt-1">
                        {analytics.hotCompaniesCount}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                        Taux de clic sur envois IA : {analytics.ctrPercent}%
                    </div>
                </div>
            </div>

            {/* FILTER BAR (COUNTRY + WAVE / DECEMBER WEEKS) */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-300 mr-1">Pays / Marque :</span>
                        {[
                            { code: "ALL", label: "🌍 Tous (222)" },
                            { code: "DIAG_FR", label: "🏠 Diag Immo — Code DIAG100 (2)" },
                            { code: "FR", label: "🇫🇷 France CVC (22)" },
                            { code: "CH", label: "🇨🇭 Suisse (22)" },
                            { code: "BE", label: "🇧🇪 Belgique (22)" },
                            { code: "GB", label: "🇬🇧 Angleterre (22)" },
                            { code: "CA", label: "🇨🇦 Canada (22)" },
                            { code: "US", label: "🇺🇸 USA (22)" },
                            { code: "DE", label: "🇩🇪 Allemagne (22)" },
                            { code: "ES", label: "🇪🇸 Espagne (22)" },
                            { code: "IT", label: "🇮🇹 Italie (22)" },
                            { code: "FI", label: "🇫🇮 Finlande (22)" },
                        ].map((f) => (
                            <button
                                key={f.code}
                                onClick={() => {
                                    setCountryFilter(f.code);
                                    const first = templates.find(
                                        (t) =>
                                            (f.code === "ALL" || t.countryCode === f.code) &&
                                            (waveFilter === "ALL" || t.waveKey === waveFilter)
                                    );
                                    if (first) {
                                        setSelectedTemplateId(first.id);
                                        setVideoMode(first.defaultVideo || "short");
                                    }
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                    countryFilter === f.code
                                        ? "bg-amber-500 text-slate-950 font-bold"
                                        : "bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800"
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    <Button
                        size="sm"
                        onClick={loadProgramData}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
                        Actualiser les clics
                    </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                    <span className="text-xs font-bold text-slate-300 mr-1">Période (2 envois / semaine) :</span>
                    {[
                        { key: "ALL", label: "📅 Toutes les dates (222)" },
                        { key: "diag_launch", label: "🏠 Lancement Diag Immo : Lun 07 & Ven 11 Déc. (2)" },
                        { key: "dec_mid", label: "❄️ Sem. 15–17 Décembre (20)" },
                        { key: "dec_w3", label: "🎄 Sem. 22–23 Décembre (20)" },
                        { key: "dec_w4", label: "✨ Sem. 29–30 Décembre (20)" },
                        { key: "jan", label: "🥂 Janvier — 8 envois/pays (80)" },
                        { key: "feb", label: "🚀 Février — 8 envois/pays (80)" },
                    ].map((w) => (
                        <button
                            key={w.key}
                            onClick={() => {
                                setWaveFilter(w.key);
                                const first = templates.find(
                                    (t) =>
                                        (countryFilter === "ALL" || t.countryCode === countryFilter) &&
                                        (w.key === "ALL" || t.waveKey === w.key)
                                );
                                if (first) {
                                    setSelectedTemplateId(first.id);
                                    setVideoMode(first.defaultVideo || "short");
                                }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                waveFilter === w.key
                                    ? "bg-sky-500 text-slate-950 font-bold"
                                    : "bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800"
                            }`}
                        >
                            {w.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* SPLIT VIEW: SCHEDULED TEMPLATES LIST (LEFT) + LIVE HTML IFRAME PREVIEW (RIGHT) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* LEFT COLUMN: SCHEDULED EMAILS LIST */}
                <div className="lg:col-span-5 space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
                    {filteredTemplates.map((tpl) => {
                        const isSelected = activeTemplate?.id === tpl.id;
                        return (
                            <div
                                key={tpl.id}
                                onClick={() => {
                                    setSelectedTemplateId(tpl.id);
                                    setVideoMode(tpl.defaultVideo || "short");
                                }}
                                className={`rounded-xl p-3.5 border cursor-pointer transition space-y-2 ${
                                    isSelected
                                        ? "bg-slate-900 border-amber-500 shadow-lg"
                                        : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-amber-300">
                                        {tpl.flag} {tpl.brandName}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {(tpl.sentCount || 0) > 0 && (
                                            <Badge className="bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px]">
                                                ✉️ {tpl.sentCount}
                                            </Badge>
                                        )}
                                        <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]">
                                            🖱️ {tpl.clicksCount || 0} clic(s)
                                        </Badge>
                                    </div>
                                </div>

                                <div className="text-xs font-bold text-white leading-snug">
                                    {tpl.subject}
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-sky-300">
                                    <Calendar className="h-3 w-3 shrink-0" />
                                    <span>{tpl.scheduledDate}</span>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-slate-400">
                                    <span>{tpl.phaseBadge}</span>
                                    {tpl.recipientPoolCount ? (
                                        <span className="text-amber-300/90 font-semibold">
                                            {Number(tpl.recipientPoolCount).toLocaleString("fr-FR")} pros
                                        </span>
                                    ) : null}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* RIGHT COLUMN: LIVE RENDERED HTML EMAIL + VIDEO TOGGLE (30s vs 1min) */}
                <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    {activeTemplate ? (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                                <div>
                                    <div className="text-xs text-amber-400 font-bold">
                                        {activeTemplate.flag} {activeTemplate.languageLabel} •{" "}
                                        {activeTemplate.scheduledDate}
                                    </div>
                                    <div className="text-sm font-bold text-white mt-0.5">
                                        Objet : {activeTemplate.subject}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        onClick={() => setVideoMode("short")}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                            videoMode === "short"
                                                ? "bg-amber-500 text-slate-950"
                                                : "bg-slate-950 text-slate-300 border border-slate-700"
                                        }`}
                                    >
                                        ⚡ Vidéo Short (30s)
                                    </button>
                                    <button
                                        onClick={() => setVideoMode("presentation")}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                            videoMode === "presentation"
                                                ? "bg-blue-600 text-white"
                                                : "bg-slate-950 text-slate-300 border border-slate-700"
                                        }`}
                                    >
                                        🎬 Présentation (1 min)
                                    </button>
                                </div>
                            </div>

                            {/* Action Links: Test Landing Page + Copy / Download HTML */}
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs">
                                <a
                                    href={activeLandingUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-emerald-400 hover:underline font-semibold flex items-center gap-1.5 truncate"
                                >
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                    <span>Tester la page Site + Vidéo : {activeLandingUrl}</span>
                                </a>

                                <div className="flex items-center gap-2">
                                    <Button
                                        size="sm"
                                        onClick={() => {
                                            const blob = new Blob([activeHtml], { type: "text/html;charset=utf-8" });
                                            const url = URL.createObjectURL(blob);
                                            const a = document.createElement("a");
                                            a.href = url;
                                            a.download = `${activeTemplate.id}_${videoMode}.html`;
                                            a.click();
                                            URL.revokeObjectURL(url);
                                        }}
                                        className="bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs h-7"
                                    >
                                        ⬇ Télécharger .html
                                    </Button>

                                    <Button
                                        size="sm"
                                        onClick={handleCopyHtml}
                                        className="bg-slate-800 hover:bg-slate-700 text-white text-xs h-7"
                                    >
                                        {copiedId === activeTemplate.id ? (
                                            <>
                                                <Check className="h-3.5 w-3.5 mr-1 text-emerald-400" />
                                                HTML copié !
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="h-3.5 w-3.5 mr-1" />
                                                Copier le HTML
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>

                            {/* French Mirror Translation if Foreign Language */}
                            {activeTemplate.frenchMirror && (
                                <div className="bg-amber-950/30 border border-amber-500/30 rounded-lg p-3 text-xs text-amber-100">
                                    <strong className="text-amber-300">🇫🇷 Traduction Miroir Français : </strong>
                                    {activeTemplate.frenchMirror}
                                </div>
                            )}

                            {/* Real HTML Email Iframe */}
                            <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-[#E2E8F0]">
                                {loadingHtml && !activeHtml && (
                                    <div className="p-10 text-center text-sm font-semibold text-slate-700">
                                        Chargement du rendu HTML 5 blocs...
                                    </div>
                                )}
                                <iframe
                                    title="Aperçu Email HTML Officiel"
                                    srcDoc={activeHtml}
                                    className="w-full h-[880px] border-0 bg-[#E2E8F0]"
                                />
                            </div>
                        </>
                    ) : (
                        <div className="py-16 text-center text-xs text-slate-400">
                            Chargement des modèles HTML...
                        </div>
                    )}
                </div>
            </div>

            {/* LIVE CLICK STREAM & SENT EMAILS HISTORY */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* RECENT CLICKS LIVE FEED */}
                <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <MousePointerClick className="h-4 w-4 text-emerald-400" />
                        Derniers Clics Vidéo &amp; Site en Direct
                    </h3>

                    {(data?.recentClicks || []).length === 0 && (data?.hotCompanies || []).length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                            Aucun clic enregistré pour le moment. Dès vos premiers envois (mCampaign dès lundi 07/12 ou Agence IA), chaque clic s&apos;affiche ici en direct !
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                            {(data?.hotCompanies || []).map((hc: any) => (
                                <div
                                    key={`hc_${hc.id}`}
                                    className="bg-orange-950/30 border border-orange-500/30 rounded-lg p-2.5 text-xs flex items-center justify-between gap-2"
                                >
                                    <div className="min-w-0">
                                        <div className="font-bold text-orange-200 truncate">
                                            🔥 {hc.name} ({hc.countryCode})
                                        </div>
                                        <div className="text-[11px] text-slate-400 truncate">
                                            {hc.email || hc.city} •{" "}
                                            {hc.videoClickedAt
                                                ? new Date(hc.videoClickedAt).toLocaleString("fr-FR")
                                                : ""}
                                        </div>
                                    </div>
                                    <Badge className="bg-orange-500 text-slate-950 font-extrabold text-[11px] shrink-0">
                                        {hc.videoClickCount} clic(s)
                                    </Badge>
                                </div>
                            ))}

                            {(data?.recentClicks || []).map((cl: any) => (
                                <div
                                    key={cl.id}
                                    className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs space-y-1"
                                >
                                    <div className="flex items-center justify-between text-[11px]">
                                        <span className="font-bold text-emerald-400">{cl.who}</span>
                                        <span className="text-slate-400">
                                            {new Date(cl.createdAt).toLocaleString("fr-FR")}
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                        Source : <span className="text-slate-200">{cl.source}</span> • {cl.targetUrl}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* SENT & PREPARED EMAILS TABLE WITH HTML VIEWER */}
                <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Mail className="h-4 w-4 text-sky-400" />
                        Historique des Mails Individuels IA, Dates d&apos;Envoi &amp; Clics
                    </h3>

                    {(data?.sentAndPreparedEmails || []).length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                            Aucun email individuel encore envoyé depuis l&apos;Agence IA.
                        </div>
                    ) : (
                        <div className="overflow-x-auto max-h-80 overflow-y-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="text-[11px] text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                                    <tr>
                                        <th className="py-2 pr-2">Entreprise</th>
                                        <th className="py-2 pr-2">Pays</th>
                                        <th className="py-2 pr-2">Statut &amp; Date d&apos;envoi</th>
                                        <th className="py-2 pr-2">Clics</th>
                                        <th className="py-2 text-right">Mail HTML</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/70">
                                    {(data?.sentAndPreparedEmails || []).map((em: any) => (
                                        <tr key={em.id} className="hover:bg-slate-950/60">
                                            <td className="py-2 pr-2">
                                                <div className="font-semibold text-white">{em.companyName}</div>
                                                <div className="text-[10px] text-slate-400">{em.email}</div>
                                            </td>
                                            <td className="py-2 pr-2 font-mono text-slate-300">
                                                {em.countryCode}
                                            </td>
                                            <td className="py-2 pr-2">
                                                {em.sentAt ? (
                                                    <span className="text-emerald-400 font-semibold">
                                                        Envoyé le{" "}
                                                        {new Date(em.sentAt).toLocaleString("fr-FR")}
                                                    </span>
                                                ) : (
                                                    <span className="text-amber-300">
                                                        {em.status} ({new Date(em.createdAt).toLocaleDateString("fr-FR")})
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-2 pr-2">
                                                <span
                                                    className={`font-bold ${
                                                        em.clicks > 0 ? "text-orange-400" : "text-slate-500"
                                                    }`}
                                                >
                                                    {em.clicks}
                                                </span>
                                            </td>
                                            <td className="py-2 text-right">
                                                {em.html && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            setModalHtmlEmail({
                                                                title: `${em.companyName} — ${em.subject || ""}`,
                                                                html: em.html,
                                                            })
                                                        }
                                                        className="bg-slate-800 hover:bg-slate-700 text-white text-[11px] h-7 px-2.5"
                                                    >
                                                        <Eye className="h-3 w-3 mr-1" /> Voir HTML
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* MODAL PREVIEW FOR INDIVIDUAL SENT HTML EMAIL */}
            {modalHtmlEmail && (
                <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl">
                        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                            <span className="text-xs font-bold text-white truncate">
                                📧 {modalHtmlEmail.title}
                            </span>
                            <button
                                onClick={() => setModalHtmlEmail(null)}
                                className="p-1 text-slate-400 hover:text-white"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <iframe
                            title="Aperçu Email Envoyé"
                            srcDoc={modalHtmlEmail.html}
                            className="w-full h-[580px] border-0 bg-white"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
