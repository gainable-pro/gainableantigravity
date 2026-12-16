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
    Download,
    ShieldCheck,
    Smartphone,
    Monitor,
    Gift,
    Activity,
    CheckCircle2,
    Send,
    Clock,
} from "lucide-react";

type TrackingViewTab =
    | "send_progress"
    | "funnel"
    | "html_library"
    | "live_clicks"
    | "deliverability";

function formatCountdownFr(minutes: number): string {
    if (!minutes || minutes <= 0) return "imminent";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `dans ${m} min`;
    return `dans ${h}h${String(m).padStart(2, "0")}`;
}

export function AiSalesEmailProgramPanel() {
    const [loading, setLoading] = useState(true);
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [data, setData] = useState<any>(null);
    const [viewTab, setViewTab] = useState<TrackingViewTab>("send_progress");
    const [countryFilter, setCountryFilter] = useState<string>("ALL");
    const [waveFilter, setWaveFilter] = useState<string>("ALL");
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>("diag_1_lundi");
    const [videoMode, setVideoMode] = useState<"short" | "presentation">("short");
    const [htmlCache, setHtmlCache] = useState<
        Record<string, { htmlShort30s: string; htmlFull1m: string }>
    >({});
    const [loadingHtml, setLoadingHtml] = useState(false);
    const [togglingCloud, setTogglingCloud] = useState(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [modalHtmlEmail, setModalHtmlEmail] = useState<{
        title: string;
        html: string;
    } | null>(null);

    const loadProgramData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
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
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadProgramData(false);
    }, [loadProgramData]);

    useEffect(() => {
        if (!autoRefresh) return;
        const timer = setInterval(() => {
            loadProgramData(true);
        }, 20000);
        return () => clearInterval(timer);
    }, [autoRefresh, loadProgramData]);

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
        if (
            htmlCache[activeTemplate.id] ||
            (activeTemplate.htmlShort30s && activeTemplate.htmlFull1m)
        ) {
            return;
        }
        let cancelled = false;
        setLoadingHtml(true);
        fetch(
            `/api/admin/ai-sales/email-program?onlyHtmlId=${encodeURIComponent(
                activeTemplate.id
            )}`
        )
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

    const handleExportHotCompaniesCsv = () => {
        const hot: any[] = data?.hotCompanies || [];
        if (hot.length === 0) {
            alert("Aucune entreprise cliqueuse enregistrée pour le moment.");
            return;
        }
        const headers = [
            "Entreprise",
            "Email",
            "Telephone",
            "Ville",
            "Pays",
            "Secteur",
            "Nombre_Clics",
            "Dernier_Clic",
        ];
        const rows = hot.map((c) => [
            `"${String(c.name || "").replace(/"/g, '""')}"`,
            `"${String(c.email || "")}"`,
            `"${String(c.phone || "")}"`,
            `"${String(c.city || "")}"`,
            `"${String(c.countryCode || "")}"`,
            `"${String(c.sector || "")}"`,
            String(c.videoClickCount || 0),
            `"${c.videoClickedAt ? new Date(c.videoClickedAt).toLocaleString("fr-FR") : ""}"`,
        ]);
        const csv = "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `prospects_chauds_cliqueurs_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const analytics = data?.analytics || {
        totalClicks: 0,
        uniqueClickVisitors: 0,
        clicksToday: 0,
        inscriptionClicks: 0,
        demoClicks: 0,
        botClicksFiltered: 0,
        mobileClicks: 0,
        desktopClicks: 0,
        tabletClicks: 0,
        hotCompaniesCount: 0,
        sentEmailsCount: 0,
        mCampaignScheduledTotal: 36815,
        deliveredCount: 0,
        bouncedCount: 0,
        complainedCount: 0,
        unsubscribedCount: 0,
        deliveryRatePercent: 100,
        draftsPreparedCount: 0,
        ctrPercent: 0,
    };

    const diag100Promo = data?.diag100Promo || {
        code: "DIAG100",
        maxUses: 100,
        usedCount: 0,
        remaining: 100,
        subscribers: [],
    };

    const cloudAutopilot = data?.cloudAutopilot || {
        enabled: true,
        verifiedDomains: [],
        warmupPhase: "Chauffage progressif anti-spam",
        perDomainDailyCap: 560,
        dailyTotalCap: 2800,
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

    const totalDeviceSample =
        (analytics.mobileClicks || 0) +
        (analytics.desktopClicks || 0) +
        (analytics.tabletClicks || 0);
    const mobilePct =
        totalDeviceSample > 0
            ? Math.round(((analytics.mobileClicks + analytics.tabletClicks) / totalDeviceSample) * 100)
            : 0;

    return (
        <div className="bg-slate-950 text-slate-100 rounded-2xl p-5 md:p-6 border border-slate-800 shadow-2xl space-y-6">
            {/* HEADER + CLOUD AUTOPILOT CONTROL */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
                <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">
                            📧 Centre de Tracking Complet &amp; Campagnes Emails HTML
                        </h2>
                        <Badge
                            className={
                                cloudAutopilot.enabled
                                    ? "bg-emerald-500 text-slate-950 font-extrabold"
                                    : "bg-amber-500 text-slate-950 font-extrabold"
                            }
                        >
                            {cloudAutopilot.enabled
                                ? "☁️ Pilote Cloud 24h/24 ACTIF (PC Éteint)"
                                : "⏸️ Pilote Cloud en Pause"}
                        </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                        Suivi unifié en temps réel : <strong>mCampaign (BET + CVC)</strong> •{" "}
                        <strong>Diagnostiqueurs Immo (Code DIAG100)</strong> •{" "}
                        <strong>Programme Cloud 10 Pays (220 envois)</strong> •{" "}
                        <strong>5 domaines Resend rotatifs</strong> ({(cloudAutopilot.verifiedDomains || []).join(", ") || "actifs"}).
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        size="sm"
                        disabled={togglingCloud}
                        onClick={handleToggleCloudAutopilot}
                        className={
                            cloudAutopilot.enabled
                                ? "bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/40 font-bold text-xs"
                                : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
                        }
                    >
                        {cloudAutopilot.enabled ? "⏸️ Pause Pilote Cloud" : "▶️ Activer Pilote Cloud"}
                    </Button>

                    <Button
                        size="sm"
                        onClick={handleExportHotCompaniesCsv}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs"
                    >
                        <Download className="h-3.5 w-3.5 mr-1.5" />
                        Exporter Cliqueurs CSV
                    </Button>

                    <Button
                        size="sm"
                        onClick={() => setAutoRefresh((v) => !v)}
                        className={
                            autoRefresh
                                ? "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-bold text-xs"
                                : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-700 text-xs"
                        }
                    >
                        {autoRefresh ? "🟢 Suivi Live Auto (20s)" : "⚪ Suivi Auto Désactivé"}
                    </Button>

                    <Button
                        size="sm"
                        onClick={() => loadProgramData(false)}
                        className="bg-slate-800 hover:bg-slate-700 text-white text-xs"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
                        Actualiser
                    </Button>
                </div>
            </div>

            {/* 6 FULL-FUNNEL KPI CARDS */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-sky-400" />
                        Envois Resend Cloud
                    </div>
                    <div className="text-2xl font-extrabold text-white mt-1">
                        {Number(analytics.sentEmailsCount).toLocaleString("fr-FR")}
                    </div>
                    <div className="text-[10.5px] text-sky-300 mt-1">
                        +{Number(analytics.mCampaignScheduledTotal).toLocaleString("fr-FR")} programmés mCampaign
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        Délivrés &amp; Santé
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                        {analytics.deliveryRatePercent}%
                    </div>
                    <div className="text-[10.5px] text-slate-400 mt-1">
                        {analytics.deliveredCount} confirmés • {analytics.bouncedCount} rebond(s)
                    </div>
                </div>

                <div className="bg-slate-900 border border-emerald-500/30 rounded-xl p-3.5">
                    <div className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                        <MousePointerClick className="h-3.5 w-3.5 text-emerald-400" />
                        Clics Humains Réels
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                        {Number(analytics.totalClicks).toLocaleString("fr-FR")}
                    </div>
                    <div className="text-[10.5px] text-slate-300 mt-1">
                        {analytics.uniqueClickVisitors} uniques • +{analytics.clicksToday} auj. ({analytics.botClicksFiltered} bots filtrés)
                    </div>
                </div>

                <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-3.5">
                    <div className="text-[11px] text-amber-300 flex items-center gap-1.5">
                        <Activity className="h-3.5 w-3.5 text-amber-400" />
                        Clics à Forte Intention
                    </div>
                    <div className="text-2xl font-extrabold text-amber-300 mt-1">
                        {(analytics.inscriptionClicks || 0) + (analytics.demoClicks || 0)}
                    </div>
                    <div className="text-[10.5px] text-slate-300 mt-1">
                        {analytics.inscriptionClicks} Inscription • {analytics.demoClicks} Démo ({mobilePct}% mobile)
                    </div>
                </div>

                <div className="bg-slate-900 border border-purple-500/30 rounded-xl p-3.5">
                    <div className="text-[11px] text-purple-300 flex items-center gap-1.5">
                        <Gift className="h-3.5 w-3.5 text-purple-400" />
                        Code Promo DIAG100
                    </div>
                    <div className="text-2xl font-extrabold text-purple-300 mt-1">
                        {diag100Promo.usedCount} / 100
                    </div>
                    <div className="text-[10.5px] text-slate-300 mt-1">
                        {diag100Promo.remaining} places gratuites sans CB restantes
                    </div>
                </div>

                <div className="bg-slate-900 border border-orange-500/30 rounded-xl p-3.5">
                    <div className="text-[11px] text-orange-300 flex items-center gap-1.5">
                        <Flame className="h-3.5 w-3.5 text-orange-400" />
                        Prospects Chauds
                    </div>
                    <div className="text-2xl font-extrabold text-orange-400 mt-1">
                        {analytics.hotCompaniesCount}
                    </div>
                    <div className="text-[10.5px] text-slate-300 mt-1">
                        Entreprises identifiées • {analytics.unsubscribedCount} désinscrit(s)
                    </div>
                </div>
            </div>

            {/* PERMANENT LIVE SEND PROGRESS STRIP (TODAY'S QUOTA + 6 CRON SLOTS) */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/30 border border-emerald-500/30 rounded-xl p-4 space-y-3.5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-white flex items-center gap-1.5">
                                <Send className="h-4 w-4 text-emerald-400" />
                                Avancement des Envois Automatisés Aujourd&apos;hui
                            </span>
                            {data?.serverParisTime && (
                                <Badge className="bg-slate-800 text-sky-300 border border-sky-500/30 text-[10.5px]">
                                    🕒 Heure Paris : {data.serverParisTime}
                                </Badge>
                            )}
                            <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10.5px]">
                                ⚡ Prochain lot Cloud : {cloudAutopilot.nextSlotLabel || "08h15"} (
                                {formatCountdownFr(cloudAutopilot.minutesUntilNextSlot || 0)})
                            </Badge>
                        </div>
                        <p className="text-[11.5px] text-slate-300 mt-1">
                            Quota anti-spam du jour sur vos <strong>{(cloudAutopilot.verifiedDomains || []).length || 5} domaines vérifiés</strong> :{" "}
                            <strong className="text-emerald-400">
                                {Number(cloudAutopilot.sentToday || 0).toLocaleString("fr-FR")} envoyés
                            </strong>{" "}
                            sur{" "}
                            <strong>
                                {Number(cloudAutopilot.dailyTotalCap || 2800).toLocaleString("fr-FR")} max/jour
                            </strong>{" "}
                            • Restants possibles aujourd&apos;hui :{" "}
                            <strong className="text-sky-300">
                                {Number(
                                    cloudAutopilot.remainingTodayCap ??
                                        Math.max(
                                            0,
                                            (cloudAutopilot.dailyTotalCap || 2800) -
                                                (cloudAutopilot.sentToday || 0)
                                        )
                                ).toLocaleString("fr-FR")}
                            </strong>
                            {cloudAutopilot.lastDispatchedAt && (
                                <>
                                    {" "}
                                    • Dernier email parti :{" "}
                                    <strong className="text-amber-300">
                                        {new Date(cloudAutopilot.lastDispatchedAt).toLocaleString(
                                            "fr-FR",
                                            {
                                                day: "2-digit",
                                                month: "2-digit",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            }
                                        )}
                                    </strong>
                                </>
                            )}
                        </p>
                    </div>

                    <div className="min-w-[220px] text-right">
                        <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span className="text-slate-300">Progression Quota Jour</span>
                            <span className="text-emerald-400">
                                {cloudAutopilot.todayProgressPercent || 0}%
                            </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                            <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500"
                                style={{
                                    width: `${Math.max(
                                        cloudAutopilot.sentToday > 0 ? 4 : 0,
                                        cloudAutopilot.todayProgressPercent || 0
                                    )}%`,
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* 6 DAILY CRON SLOTS TIMELINE */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
                    {(
                        cloudAutopilot.todayCronSlots || [
                            { slotLabel: "08h15", sentCount: 0, status: "NEXT" },
                            { slotLabel: "10h15", sentCount: 0, status: "UPCOMING" },
                            { slotLabel: "12h15", sentCount: 0, status: "UPCOMING" },
                            { slotLabel: "14h15", sentCount: 0, status: "UPCOMING" },
                            { slotLabel: "16h15", sentCount: 0, status: "UPCOMING" },
                            { slotLabel: "18h15", sentCount: 0, status: "UPCOMING" },
                        ]
                    ).map((slot: any) => (
                        <div
                            key={slot.slotLabel}
                            className={`rounded-lg px-3 py-2 border text-xs flex items-center justify-between ${
                                slot.status === "DONE" && slot.sentCount > 0
                                    ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-200"
                                    : slot.status === "NEXT"
                                      ? "bg-amber-950/40 border-amber-500/50 text-amber-200"
                                      : "bg-slate-950/70 border-slate-800 text-slate-400"
                            }`}
                        >
                            <div className="flex items-center gap-1.5 font-bold">
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                <span>{slot.slotLabel}</span>
                            </div>
                            <span className="text-[11px] font-extrabold">
                                {slot.sentCount > 0
                                    ? `✅ ${slot.sentCount}`
                                    : slot.status === "NEXT"
                                      ? "⚡ Prochain"
                                      : slot.status === "DONE"
                                        ? "☑️ Passé"
                                        : "À venir"}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* 5 SUB-TABS INSIDE THE TRACKING COMMAND CENTER */}
            <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
                {[
                    {
                        id: "send_progress" as const,
                        label: "🚀 Avancement des Envois en Direct",
                    },
                    {
                        id: "funnel" as const,
                        label: "📊 Performance & Clics par Campagne",
                    },
                    {
                        id: "html_library" as const,
                        label: `🎨 Tous les Emails HTML & Dates (${templates.length || 232})`,
                    },
                    {
                        id: "live_clicks" as const,
                        label: `🔥 Prospects Chauds & Clics Live (${(data?.recentClicks || []).length})`,
                    },
                    {
                        id: "deliverability" as const,
                        label: `🛡️ Domaines Resend, Inscrits DIAG100 & Désinscrits`,
                    },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setViewTab(tab.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                            viewTab === tab.id
                                ? "bg-amber-500 text-slate-950 shadow-md"
                                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* =====================================================================
                VIEW 0 (DEFAULT): LIVE SEND PROGRESS & REAL-TIME DISPATCH FEED
               ===================================================================== */}
            {viewTab === "send_progress" && (
                <div className="space-y-6">
                    {/* PRIORITY QUEUE: THIS WEEK'S CAMPAIGNS (DIAG100 + mCAMPAIGN + ACTIVE WAVES) */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-extrabold text-white">
                                    🚀 File d&apos;Envoi Active &amp; Campagnes de la Semaine (Envoyés vs Restants)
                                </h3>
                                <p className="text-xs text-slate-400">
                                    Suivez l&apos;avancement exact de chaque vague d&apos;envoi (Cloud Resend &amp; mCampaign) : nombre d&apos;emails partis, restants à expédier et pourcentage d&apos;avancement.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                            {(data?.sendProgressOverview?.priorityTemplates || templates.slice(0, 12)).map(
                                (tpl: any) => {
                                    const pct = Number(tpl.progressPercent || 0);
                                    const isSending = tpl.sendStatus === "SENDING";
                                    const isCompleted = tpl.sendStatus === "COMPLETED";
                                    const isToday = tpl.sendStatus === "TODAY_WAITING";

                                    return (
                                        <div
                                            key={tpl.id}
                                            className={`rounded-xl p-4 border space-y-2.5 ${
                                                isSending
                                                    ? "bg-emerald-950/25 border-emerald-500/50"
                                                    : isToday
                                                      ? "bg-amber-950/20 border-amber-500/40"
                                                      : isCompleted
                                                        ? "bg-slate-950/80 border-emerald-500/30"
                                                        : "bg-slate-950/70 border-slate-800"
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="text-xs font-extrabold text-white">
                                                        {tpl.flag} {tpl.countryLabelFr}
                                                    </div>
                                                    <div className="text-[11px] text-amber-300 font-semibold">
                                                        {tpl.scheduledDate}
                                                    </div>
                                                </div>
                                                <Badge
                                                    className={
                                                        isCompleted
                                                            ? "bg-emerald-500 text-slate-950 font-bold text-[10px]"
                                                            : isSending
                                                              ? "bg-sky-400 text-slate-950 font-bold text-[10px]"
                                                              : isToday
                                                                ? "bg-amber-400 text-slate-950 font-bold text-[10px]"
                                                                : "bg-slate-800 text-slate-300 text-[10px]"
                                                    }
                                                >
                                                    {tpl.sendStatusLabelFr || "Programmé"}
                                                </Badge>
                                            </div>

                                            <div className="text-xs text-slate-300 line-clamp-1 font-medium">
                                                {tpl.subject}
                                            </div>

                                            {/* PROGRESS BAR */}
                                            <div className="space-y-1">
                                                <div className="flex items-center justify-between text-[11px]">
                                                    <span className="font-bold text-emerald-400">
                                                        ✉️{" "}
                                                        {Number(tpl.sentCount || 0).toLocaleString(
                                                            "fr-FR"
                                                        )}{" "}
                                                        envoyés
                                                    </span>
                                                    <span className="text-slate-300 font-semibold">
                                                        sur{" "}
                                                        {Number(
                                                            tpl.recipientPoolCount || 0
                                                        ).toLocaleString("fr-FR")}{" "}
                                                        ({pct}%)
                                                    </span>
                                                </div>
                                                <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                                                    <div
                                                        className={`h-full transition-all duration-500 ${
                                                            isCompleted
                                                                ? "bg-emerald-500"
                                                                : isSending
                                                                  ? "bg-gradient-to-r from-sky-400 to-emerald-400"
                                                                  : "bg-amber-500"
                                                        }`}
                                                        style={{
                                                            width: `${Math.max(
                                                                tpl.sentCount > 0 ? 4 : 0,
                                                                pct
                                                            )}%`,
                                                        }}
                                                    />
                                                </div>
                                                <div className="flex items-center justify-between text-[10.5px] text-slate-400 pt-0.5">
                                                    <span>
                                                        Restants :{" "}
                                                        <strong className="text-slate-200">
                                                            {Number(
                                                                tpl.remainingCount ??
                                                                    tpl.recipientPoolCount ??
                                                                    0
                                                            ).toLocaleString("fr-FR")}
                                                        </strong>
                                                    </span>
                                                    <span>
                                                        🖱️{" "}
                                                        <strong className="text-emerald-400">
                                                            {tpl.clicksCount || 0} clic(s)
                                                        </strong>
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                                                <span className="text-[10px] text-slate-400">
                                                    Canal :{" "}
                                                    <strong className="text-slate-200">
                                                        {tpl.channelSource === "MCAMPAIGN"
                                                            ? "mCampaign"
                                                            : "Cloud Resend"}
                                                    </strong>
                                                </span>
                                                <button
                                                    onClick={() => {
                                                        setCountryFilter("ALL");
                                                        setWaveFilter("ALL");
                                                        setSelectedTemplateId(tpl.id);
                                                        setVideoMode(tpl.defaultVideo || "short");
                                                        setViewTab("html_library");
                                                    }}
                                                    className="text-[11px] font-bold text-amber-300 hover:underline flex items-center gap-1"
                                                >
                                                    <Eye className="h-3 w-3" /> Aperçu HTML
                                                </button>
                                            </div>
                                        </div>
                                    );
                                }
                            )}
                        </div>
                    </div>

                    {/* TWO COLUMNS: PROGRESS BY COUNTRY/SEGMENT + REAL-TIME DISPATCHED EMAILS LOG */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* LEFT: PROGRESS BY SEGMENT / COUNTRY (13 SEGMENTS) */}
                        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                            <h3 className="text-sm font-extrabold text-amber-300">
                                🌍 Avancement Global par Métier &amp; Pays (16 Segments)
                            </h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead className="text-slate-400 border-b border-slate-800">
                                        <tr>
                                            <th className="py-2 pr-2">Segment / Pays</th>
                                            <th className="py-2 pr-2 text-center">Vagues</th>
                                            <th className="py-2 pr-2">Avancement Vague Active</th>
                                            <th className="py-2 pr-2 text-right">Total Envoyés</th>
                                            <th className="py-2 text-right">Clics</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                        {(data?.sendProgressOverview?.bySegmentProgress || []).map(
                                            (seg: any) => (
                                                <tr key={seg.code} className="hover:bg-slate-800/40">
                                                    <td className="py-2.5 pr-2">
                                                        <div className="font-bold text-white">
                                                            {seg.flag} {seg.label}
                                                        </div>
                                                        <div className="text-[10.5px] text-slate-400">
                                                            Base :{" "}
                                                            {Number(seg.poolPerWave || 0).toLocaleString(
                                                                "fr-FR"
                                                            )}{" "}
                                                            pros • {seg.nextOrActiveStatus}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 pr-2 text-center font-bold text-sky-300 whitespace-nowrap">
                                                        {seg.completedWaves} / {seg.totalWaves}
                                                    </td>
                                                    <td className="py-2.5 pr-2 min-w-[150px]">
                                                        <div className="flex items-center justify-between text-[10.5px] mb-1">
                                                            <span className="text-slate-300">
                                                                {Number(
                                                                    seg.activeWaveSent || 0
                                                                ).toLocaleString("fr-FR")}{" "}
                                                                /{" "}
                                                                {Number(
                                                                    seg.poolPerWave || 0
                                                                ).toLocaleString("fr-FR")}
                                                            </span>
                                                            <span className="font-bold text-emerald-400">
                                                                {seg.activeWaveProgressPct || 0}%
                                                            </span>
                                                        </div>
                                                        <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                                                            <div
                                                                className="h-full bg-emerald-500"
                                                                style={{
                                                                    width: `${Math.max(
                                                                        seg.activeWaveSent > 0 ? 4 : 0,
                                                                        seg.activeWaveProgressPct || 0
                                                                    )}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 pr-2 text-right font-bold text-white">
                                                        {Number(seg.totalSent || 0).toLocaleString(
                                                            "fr-FR"
                                                        )}
                                                    </td>
                                                    <td className="py-2.5 text-right font-extrabold text-emerald-400">
                                                        {seg.totalClicks || 0}
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* RIGHT: LIVE LOG OF LAST 120 DISPATCHED EMAILS */}
                        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-extrabold text-emerald-400 flex items-center gap-1.5">
                                    <Send className="h-4 w-4" />
                                    Journal d&apos;Expédition Cloud en Direct
                                </h3>
                                <Badge className="bg-slate-800 text-slate-300 text-[10px]">
                                    {(data?.recentDispatchedEmails || []).length} derniers envois
                                </Badge>
                            </div>

                            {(data?.recentDispatchedEmails || []).length === 0 ? (
                                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-1.5">
                                    <div className="font-bold text-amber-300">
                                        ⏳ Prêt pour le premier lot automatique à 08h15
                                    </div>
                                    <p className="text-slate-400 leading-relaxed">
                                        Dès <strong>08h15</strong> (campagne Diagnostiqueurs Immo{" "}
                                        <strong>DIAG100</strong> sur vos 1 622 emails vérifiés, hors Ekihom), chaque email expédié par Resend s&apos;affichera ici en direct avec l&apos;heure exacte, l&apos;entreprise destinataire et la confirmation de délivrance.
                                    </p>
                                </div>
                            ) : (
                                <div className="overflow-y-auto max-h-[520px] divide-y divide-slate-800/70">
                                    {(data?.recentDispatchedEmails || []).map((item: any) => (
                                        <div
                                            key={item.id}
                                            className="py-2.5 flex items-start justify-between gap-2 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <div className="font-bold text-white truncate">
                                                    {item.companyName}
                                                    {item.city ? (
                                                        <span className="text-slate-400 font-normal">
                                                            {" "}
                                                            • {item.city}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                <div className="text-[11px] text-slate-400 truncate">
                                                    {item.recipientEmail}
                                                </div>
                                                <div className="text-[10.5px] text-sky-300 mt-0.5">
                                                    {item.campaignId} •{" "}
                                                    {new Date(item.sentAt).toLocaleString("fr-FR", {
                                                        day: "2-digit",
                                                        month: "2-digit",
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                        second: "2-digit",
                                                    })}
                                                </div>
                                            </div>
                                            <div className="shrink-0">
                                                {item.deliveryState === "CLICKED" ? (
                                                    <Badge className="bg-orange-500 text-slate-950 font-extrabold text-[10px]">
                                                        🔥 A cliqué
                                                    </Badge>
                                                ) : item.deliveryState === "DELIVERED" ? (
                                                    <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px]">
                                                        ✅ Délivré
                                                    </Badge>
                                                ) : item.deliveryState === "BOUNCED" ? (
                                                    <Badge className="bg-red-500/20 text-red-300 border border-red-500/40 text-[10px]">
                                                        ⚠️ Rebond
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px]">
                                                        📤 Expédié
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* =====================================================================
                VIEW 1: FUNNEL & CAMPAIGN PERFORMANCE TABLE
               ===================================================================== */}
            {viewTab === "funnel" && (
                <div className="space-y-6">
                    {/* CAMPAIGN PERFORMANCE TABLE */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-bold text-white">
                                    📈 Performance en Direct par Campagne (mCampaign + DIAG100 + Cloud 13 Pays)
                                </h3>
                                <p className="text-xs text-slate-400">
                                    Cliquez sur « Voir HTML » sur n&apos;importe quelle ligne pour inspecter le rendu exact de l&apos;email.
                                </p>
                            </div>
                        </div>

                        <div className="overflow-x-auto max-h-[440px]">
                            <table className="w-full text-xs text-left">
                                <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                                    <tr>
                                        <th className="py-2.5 pr-3">Campagne / Pays</th>
                                        <th className="py-2.5 pr-3">Date Programmée</th>
                                        <th className="py-2.5 pr-3">Canal</th>
                                        <th className="py-2.5 pr-3 text-right">Cible / Envoyés</th>
                                        <th className="py-2.5 pr-3 text-right">Clics Humains</th>
                                        <th className="py-2.5 pr-3 text-right">Visiteurs Uniques</th>
                                        <th className="py-2.5 pr-3 text-right">Clics Inscription</th>
                                        <th className="py-2.5 pr-3 text-right">Clics Démo</th>
                                        <th className="py-2.5 text-right">Aperçu</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60">
                                    {templates.slice(0, 45).map((tpl) => (
                                        <tr key={tpl.id} className="hover:bg-slate-800/40">
                                            <td className="py-2.5 pr-3">
                                                <div className="font-bold text-white">
                                                    {tpl.flag} {tpl.countryLabelFr} —{" "}
                                                    <span className="text-amber-300">{tpl.id}</span>
                                                </div>
                                                <div className="text-[11px] text-slate-400 truncate max-w-[320px]">
                                                    {tpl.subject}
                                                </div>
                                            </td>
                                            <td className="py-2.5 pr-3 text-sky-300 whitespace-nowrap">
                                                {tpl.scheduledDate}
                                            </td>
                                            <td className="py-2.5 pr-3">
                                                <Badge
                                                    className={
                                                        tpl.channelSource === "MCAMPAIGN"
                                                            ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px]"
                                                            : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]"
                                                    }
                                                >
                                                    {tpl.channelSource === "MCAMPAIGN"
                                                        ? "mCampaign"
                                                        : "Cloud Resend"}
                                                </Badge>
                                            </td>
                                            <td className="py-2.5 pr-3 text-right font-semibold text-slate-200 min-w-[160px]">
                                                <div className="text-[11px] font-bold text-sky-300">
                                                    {Number(tpl.sentCount || 0).toLocaleString("fr-FR")} /{" "}
                                                    {Number(tpl.recipientPoolCount || 0).toLocaleString("fr-FR")}{" "}
                                                    <span className="text-emerald-400">
                                                        ({tpl.progressPercent || 0}%)
                                                    </span>
                                                </div>
                                                <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden mt-1 border border-slate-800">
                                                    <div
                                                        className="h-full bg-emerald-500"
                                                        style={{
                                                            width: `${Math.max(
                                                                tpl.sentCount > 0 ? 4 : 0,
                                                                tpl.progressPercent || 0
                                                            )}%`,
                                                        }}
                                                    />
                                                </div>
                                                <div className="text-[10px] text-slate-400 mt-0.5">
                                                    {tpl.sendStatusLabelFr || "Programmé"}
                                                </div>
                                            </td>
                                            <td className="py-2.5 pr-3 text-right font-extrabold text-emerald-400">
                                                {tpl.clicksCount || 0}
                                            </td>
                                            <td className="py-2.5 pr-3 text-right text-slate-200">
                                                {tpl.uniqueClicks || 0}
                                            </td>
                                            <td className="py-2.5 pr-3 text-right font-bold text-amber-300">
                                                {tpl.inscriptionClicks || 0}
                                            </td>
                                            <td className="py-2.5 pr-3 text-right text-purple-300">
                                                {tpl.demoClicks || 0}
                                            </td>
                                            <td className="py-2.5 text-right">
                                                <Button
                                                    size="sm"
                                                    onClick={() => {
                                                        setCountryFilter("ALL");
                                                        setWaveFilter("ALL");
                                                        setSelectedTemplateId(tpl.id);
                                                        setVideoMode(tpl.defaultVideo || "short");
                                                        setViewTab("html_library");
                                                    }}
                                                    className="h-7 px-2.5 text-[11px] bg-slate-800 hover:bg-slate-700 text-white"
                                                >
                                                    <Eye className="h-3 w-3 mr-1" /> Voir HTML
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* TWO COLUMNS: TOP CLICKED BUTTONS + RECENT SITE REGISTRATIONS */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                            <h3 className="text-sm font-bold text-amber-300">
                                🎯 Détail des Boutons les Plus Cliqués dans vos Emails
                            </h3>
                            {(data?.byButton || []).length === 0 ? (
                                <p className="text-xs text-slate-500">
                                    Les statistiques par bouton (Hero Vidéo, Bouton Inscription Haut/Bas, Bouton Démo, Logo) s&apos;afficheront dès les premiers clics.
                                </p>
                            ) : (
                                <div className="overflow-x-auto max-h-64">
                                    <table className="w-full text-xs text-left">
                                        <thead className="text-slate-400 border-b border-slate-800">
                                            <tr>
                                                <th className="py-2 pr-2">Campagne</th>
                                                <th className="py-2 pr-2">Bouton HTML</th>
                                                <th className="py-2 pr-2">Destination</th>
                                                <th className="py-2 text-right">Clics (Uniques)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800/60">
                                            {(data?.byButton || []).map((b: any, idx: number) => (
                                                <tr key={idx}>
                                                    <td className="py-2 pr-2 font-semibold text-white">
                                                        {b.campaign}
                                                    </td>
                                                    <td className="py-2 pr-2 text-amber-300 font-mono text-[11px]">
                                                        {b.button}
                                                    </td>
                                                    <td className="py-2 pr-2 text-sky-300">
                                                        {b.targetKey}
                                                    </td>
                                                    <td className="py-2 text-right font-bold text-emerald-400">
                                                        {b.humanClicks}{" "}
                                                        <span className="text-slate-400 font-normal">
                                                            ({b.uniqueVisitors})
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                            <h3 className="text-sm font-bold text-emerald-300">
                                🏆 Dernières Inscriptions Réelles sur Gainable.fr (CVC, BET &amp; Diag Immo)
                            </h3>
                            <div className="overflow-x-auto max-h-64">
                                <table className="w-full text-xs text-left">
                                    <thead className="text-slate-400 border-b border-slate-800">
                                        <tr>
                                            <th className="py-2 pr-2">Date</th>
                                            <th className="py-2 pr-2">Entreprise</th>
                                            <th className="py-2 pr-2">Métier</th>
                                            <th className="py-2 text-right">Ville</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                        {(data?.recentRegistrations || []).map((reg: any) => (
                                            <tr key={reg.id}>
                                                <td className="py-2 pr-2 text-slate-400 whitespace-nowrap">
                                                    {new Date(reg.createdAt).toLocaleDateString("fr-FR", {
                                                        day: "2-digit",
                                                        month: "2-digit",
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </td>
                                                <td className="py-2 pr-2 font-bold text-white">
                                                    {reg.companyName}
                                                    <div className="text-[10.5px] text-slate-400 font-normal">
                                                        {reg.email}
                                                    </div>
                                                </td>
                                                <td className="py-2 pr-2">
                                                    <Badge className="bg-slate-800 text-amber-300 text-[10px]">
                                                        {reg.expertType === "diagnostics_dpe"
                                                            ? "🏠 Diag Immo"
                                                            : reg.expertType === "bureau_detude"
                                                              ? "📐 Bureau d'étude"
                                                              : "❄️ CVC"}
                                                    </Badge>
                                                </td>
                                                <td className="py-2 text-right text-slate-300">
                                                    {reg.city}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* =====================================================================
                VIEW 2: ALL 232 HTML EMAILS & SEND DATES LIBRARY
               ===================================================================== */}
            {viewTab === "html_library" && (
                <div className="space-y-5">
                    {/* FILTER BAR (COUNTRY + PERIOD) */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-300 mr-1">
                                Pays / Campagne :
                            </span>
                            {[
                                { code: "ALL", label: `🌍 Tous (${templates.length || 298})` },
                                { code: "DIAG_FR", label: "🏠 Diag Immo — DIAG100 (2)" },
                                { code: "MCAMPAIGN_FR", label: "📨 mCampaign BET & CVC (10)" },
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
                                { code: "AE", label: "🇦🇪 Émirats — Arabe (22)" },
                                { code: "SA", label: "🇸🇦 Arabie Saoudite — Arabe (22)" },
                                { code: "QA", label: "🇶🇦 Qatar — Arabe (22)" },
                            ].map((f) => (
                                <button
                                    key={f.code}
                                    onClick={() => {
                                        setCountryFilter(f.code);
                                        setWaveFilter("ALL");
                                        const first = templates.find(
                                            (t) => f.code === "ALL" || t.countryCode === f.code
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

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                            <span className="text-xs font-bold text-slate-300 mr-1">
                                Période d&apos;envoi :
                            </span>
                            {[
                                { key: "ALL", label: "📅 Toutes les dates" },
                                { key: "diag_launch", label: "🏠 Diag Immo Lun 07 & Ven 11 Déc. (2)" },
                                { key: "mcampaign_dec", label: "📨 mCampaign Sem. 07–11 Déc. (10)" },
                                { key: "dec_mid", label: "❄️ Sem. 15–17 Décembre (26)" },
                                { key: "dec_w3", label: "🎄 Sem. 22–23 Décembre (26)" },
                                { key: "dec_w4", label: "✨ Sem. 29–30 Décembre (26)" },
                                { key: "jan", label: "🥂 Janvier — 8 envois/pays (104)" },
                                { key: "feb", label: "🚀 Février — 8 envois/pays (104)" },
                            ].map((w) => (
                                <button
                                    key={w.key}
                                    onClick={() => {
                                        setWaveFilter(w.key);
                                        const first = templates.find(
                                            (t) =>
                                                (countryFilter === "ALL" ||
                                                    t.countryCode === countryFilter) &&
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

                    {/* SPLIT PANE: SCHEDULED EMAILS (LEFT) + LIVE HTML IFRAME (RIGHT) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        <div className="lg:col-span-5 space-y-2.5 max-h-[880px] overflow-y-auto pr-1">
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
                                            <span>{tpl.sendStatusLabelFr || tpl.phaseBadge}</span>
                                            {tpl.recipientPoolCount ? (
                                                <span className="text-amber-300/90 font-semibold">
                                                    {Number(tpl.sentCount || 0).toLocaleString("fr-FR")} /{" "}
                                                    {Number(tpl.recipientPoolCount).toLocaleString("fr-FR")} (
                                                    {tpl.progressPercent || 0}%)
                                                </span>
                                            ) : null}
                                        </div>

                                        <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                                            <div
                                                className="h-full bg-emerald-500 transition-all"
                                                style={{
                                                    width: `${Math.max(
                                                        tpl.sentCount > 0 ? 4 : 0,
                                                        tpl.progressPercent || 0
                                                    )}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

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

                                        {activeTemplate.countryCode !== "DIAG_FR" &&
                                            activeTemplate.countryCode !== "MCAMPAIGN_FR" && (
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
                                            )}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs">
                                        <a
                                            href={activeLandingUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-emerald-400 hover:underline font-semibold flex items-center gap-1.5 truncate"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                            <span>Destination : {activeLandingUrl}</span>
                                        </a>

                                        <div className="flex items-center gap-2">
                                            <Button
                                                size="sm"
                                                onClick={() => {
                                                    const blob = new Blob([activeHtml], {
                                                        type: "text/html;charset=utf-8",
                                                    });
                                                    const url = URL.createObjectURL(blob);
                                                    const a = document.createElement("a");
                                                    a.href = url;
                                                    a.download = `${activeTemplate.id}_${videoMode}.html`;
                                                    a.click();
                                                    URL.revokeObjectURL(url);
                                                }}
                                                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs h-7"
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

                                    {activeTemplate.frenchMirror && (
                                        <div className="bg-amber-950/30 border border-amber-500/30 rounded-lg p-3 text-xs text-amber-100">
                                            <strong className="text-amber-300">
                                                🇫🇷 Traduction Miroir Français :{" "}
                                            </strong>
                                            {activeTemplate.frenchMirror}
                                        </div>
                                    )}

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
                            ) : null}
                        </div>
                    </div>
                </div>
            )}

            {/* =====================================================================
                VIEW 3: LIVE CLICKS STREAM & HOT COMPANIES (WITH PHONE + CSV EXPORT)
               ===================================================================== */}
            {viewTab === "live_clicks" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-orange-400 flex items-center gap-2">
                                <Flame className="h-4 w-4" />
                                Entreprises Chaudes Identifiées (Ont cliqué dans vos emails)
                            </h3>
                            <Button
                                size="sm"
                                onClick={handleExportHotCompaniesCsv}
                                className="h-7 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                            >
                                <Download className="h-3 w-3 mr-1" /> CSV
                            </Button>
                        </div>

                        {(data?.hotCompanies || []).length === 0 ? (
                            <p className="text-xs text-slate-500">
                                Les entreprises identifiées qui cliquent sur vos emails apparaîtront ici avec leur téléphone direct et leur ville.
                            </p>
                        ) : (
                            <div className="overflow-x-auto max-h-[540px]">
                                <table className="w-full text-xs text-left">
                                    <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                                        <tr>
                                            <th className="py-2 pr-2">Entreprise</th>
                                            <th className="py-2 pr-2">Téléphone / Email</th>
                                            <th className="py-2 pr-2">Ville</th>
                                            <th className="py-2 pr-2 text-center">Clics</th>
                                            <th className="py-2 text-right">Dernier Clic</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                        {(data?.hotCompanies || []).map((c: any) => (
                                            <tr key={c.id} className="hover:bg-slate-800/40">
                                                <td className="py-2.5 pr-2 font-bold text-white">
                                                    {c.name}
                                                    <div className="text-[10.5px] text-slate-400 font-normal">
                                                        {c.sector}
                                                    </div>
                                                </td>
                                                <td className="py-2.5 pr-2">
                                                    {c.phone && (
                                                        <a
                                                            href={`tel:${c.phone}`}
                                                            className="text-amber-300 font-bold hover:underline block"
                                                        >
                                                            📞 {c.phone}
                                                        </a>
                                                    )}
                                                    <div className="text-[11px] text-slate-300">
                                                        {c.email || "—"}
                                                    </div>
                                                </td>
                                                <td className="py-2.5 pr-2 text-slate-300">
                                                    {c.city || "—"} ({c.countryCode})
                                                </td>
                                                <td className="py-2.5 pr-2 text-center font-extrabold text-orange-400">
                                                    {c.videoClickCount}
                                                </td>
                                                <td className="py-2.5 text-right text-slate-400 whitespace-nowrap">
                                                    {c.videoClickedAt
                                                        ? new Date(c.videoClickedAt).toLocaleString(
                                                              "fr-FR",
                                                              {
                                                                  day: "2-digit",
                                                                  month: "2-digit",
                                                                  hour: "2-digit",
                                                                  minute: "2-digit",
                                                              }
                                                          )
                                                        : "—"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                            <MousePointerClick className="h-4 w-4" />
                            Journal Chronologique de Tous les Clics (mCampaign + DIAG100 + Cloud)
                        </h3>

                        {(data?.recentClicks || []).length === 0 ? (
                            <p className="text-xs text-slate-500">
                                Aucun clic enregistré pour l&apos;instant — dès 08h15 (DIAG100) et 09h00 (mCampaign), chaque clic apparaîtra ici à la seconde près.
                            </p>
                        ) : (
                            <div className="overflow-x-auto max-h-[540px]">
                                <table className="w-full text-xs text-left">
                                    <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                                        <tr>
                                            <th className="py-2 pr-2">Heure</th>
                                            <th className="py-2 pr-2">Campagne &amp; Bouton</th>
                                            <th className="py-2 pr-2">Visiteur / Email</th>
                                            <th className="py-2 text-right">Appareil</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                        {(data?.recentClicks || []).map((cl: any) => (
                                            <tr
                                                key={cl.id}
                                                className={
                                                    cl.isBot
                                                        ? "opacity-50"
                                                        : "hover:bg-slate-800/40"
                                                }
                                            >
                                                <td className="py-2 pr-2 text-slate-400 whitespace-nowrap">
                                                    {new Date(cl.createdAt).toLocaleString("fr-FR", {
                                                        day: "2-digit",
                                                        month: "2-digit",
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </td>
                                                <td className="py-2 pr-2">
                                                    <div className="font-bold text-sky-300">
                                                        {cl.source}
                                                    </div>
                                                    <div className="text-[10.5px] text-amber-300 font-mono">
                                                        {cl.button} → {cl.targetKey}
                                                    </div>
                                                </td>
                                                <td className="py-2 pr-2 text-white">
                                                    {cl.who}
                                                    {cl.isBot && (
                                                        <Badge className="ml-1.5 bg-slate-800 text-slate-400 text-[9px]">
                                                            Bot filtré
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="py-2 text-right whitespace-nowrap">
                                                    {cl.device === "MOBILE" ? (
                                                        <span className="inline-flex items-center gap-1 text-emerald-300">
                                                            <Smartphone className="h-3 w-3" /> Mobile
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-slate-300">
                                                            <Monitor className="h-3 w-3" /> PC
                                                        </span>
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
            )}

            {/* =====================================================================
                VIEW 4: DELIVERABILITY, 5 RESEND DOMAINS & DIAG100 SUBSCRIBERS
               ===================================================================== */}
            {viewTab === "deliverability" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                        <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4" />
                            Santé de vos 5 Domaines Resend &amp; Retours Webhook
                        </h3>

                        <div className="flex flex-wrap gap-2">
                            {(cloudAutopilot.verifiedDomains || []).map((dom: string) => (
                                <div
                                    key={dom}
                                    className="px-3 py-2 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-xs"
                                >
                                    <div className="font-bold text-emerald-300">✅ {dom}</div>
                                    <div className="text-[10.5px] text-slate-400">
                                        SPF + DKIM + DMARC Vérifiés
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-3 gap-3 pt-2">
                            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
                                <div className="text-lg font-extrabold text-emerald-400">
                                    {analytics.deliveredCount}
                                </div>
                                <div className="text-[11px] text-slate-400">Emails Délivrés</div>
                            </div>
                            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
                                <div className="text-lg font-extrabold text-amber-400">
                                    {analytics.bouncedCount}
                                </div>
                                <div className="text-[11px] text-slate-400">Rebonds bloqués</div>
                            </div>
                            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
                                <div className="text-lg font-extrabold text-slate-300">
                                    {analytics.unsubscribedCount}
                                </div>
                                <div className="text-[11px] text-slate-400">Désinscrits RGPD</div>
                            </div>
                        </div>

                        {(data?.byDomain || []).length > 0 && (
                            <div className="overflow-x-auto pt-2">
                                <table className="w-full text-xs text-left">
                                    <thead className="text-slate-400 border-b border-slate-800">
                                        <tr>
                                            <th className="py-2 pr-2">Domaine Expéditeur</th>
                                            <th className="py-2 pr-2 text-right">Délivrés</th>
                                            <th className="py-2 pr-2 text-right">Rebonds</th>
                                            <th className="py-2 text-right">Plaintes</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                        {(data?.byDomain || []).map((d: any) => (
                                            <tr key={d.domain}>
                                                <td className="py-2 pr-2 font-bold text-white">
                                                    @{d.domain}
                                                </td>
                                                <td className="py-2 pr-2 text-right text-emerald-400 font-bold">
                                                    {d.delivered}
                                                </td>
                                                <td className="py-2 pr-2 text-right text-amber-300">
                                                    {d.bounced}
                                                </td>
                                                <td className="py-2 text-right text-red-400">
                                                    {d.complained}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-purple-300 flex items-center gap-2">
                                <Gift className="h-4 w-4" />
                                Entreprises Inscrites avec le Code Promo DIAG100 ({diag100Promo.usedCount} / 100)
                            </h3>
                        </div>

                        {(diag100Promo.subscribers || []).length === 0 ? (
                            <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-400">
                                Les 100 codes gratuits <strong>DIAG100</strong> sont prêts. Chaque diagnostiqueur immobilier qui active son Abonnement Premium offert sans CB dès l&apos;envoi de 08h15 s&apos;affichera automatiquement ici.
                            </div>
                        ) : (
                            <div className="overflow-x-auto max-h-80">
                                <table className="w-full text-xs text-left">
                                    <thead className="text-slate-400 border-b border-slate-800">
                                        <tr>
                                            <th className="py-2 pr-2">Date</th>
                                            <th className="py-2 pr-2">Entreprise</th>
                                            <th className="py-2 pr-2">Ville</th>
                                            <th className="py-2 text-right">Contact</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                        {(diag100Promo.subscribers || []).map((s: any) => (
                                            <tr key={s.id}>
                                                <td className="py-2 pr-2 text-slate-400">
                                                    {new Date(s.createdAt).toLocaleDateString("fr-FR")}
                                                </td>
                                                <td className="py-2 pr-2 font-bold text-white">
                                                    {s.companyName}
                                                </td>
                                                <td className="py-2 pr-2 text-slate-300">
                                                    {s.city} ({s.postalCode})
                                                </td>
                                                <td className="py-2 text-right text-amber-300">
                                                    {s.phone || s.email}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* MODAL PREVIEW FOR INDIVIDUAL SENT HTML EMAIL */}
            {modalHtmlEmail && (
                <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
                            <div className="text-sm font-bold text-white truncate pr-4">
                                {modalHtmlEmail.title}
                            </div>
                            <button
                                onClick={() => setModalHtmlEmail(null)}
                                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="bg-white">
                            <iframe
                                title="Email HTML Envoyé"
                                srcDoc={modalHtmlEmail.html}
                                className="w-full h-[540px] border-0 bg-white"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
