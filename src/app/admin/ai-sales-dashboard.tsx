"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Bot,
    ShieldAlert,
    RefreshCw,
    Play,
    Pause,
    CheckCircle2,
    XCircle,
    Send,
    Sparkles,
    Globe,
    Laptop,
    Cloud,
    Video,
    Facebook,
    UserPlus,
    Download,
    Ban,
    Settings2,
    MessageSquare,
    ExternalLink,
    Plus,
    Loader2,
    Check,
    AlertTriangle,
    Flame,
} from "lucide-react";
import { AiSalesEmailProgramPanel } from "./ai-sales-email-program-panel";

type SubTab = "dashboard" | "email_program" | "orgchart" | "logs" | "validation" | "crm" | "comms";

const DEFAULT_CITIES_BY_COUNTRY: Record<string, string> = {
    FR: "Marseille, Aix-en-Provence, Lyon, Bordeaux",
    MA: "Casablanca, Rabat, Marrakech, Tanger, Agadir",
    BE: "Bruxelles, Liège, Namur, Charleroi",
    CH: "Genève, Lausanne, Fribourg, Sion",
    ES: "Madrid, Barcelona, Valencia, Málaga",
    IT: "Milano, Roma, Torino, Bologna",
    FI: "Helsinki, Espoo, Tampere, Turku",
    DE: "München, Frankfurt, Berlin, Hamburg",
    GB: "London, Manchester, Birmingham, Leeds",
    US: "Miami, Houston, Phoenix, Dallas",
    CA_QC: "Montréal, Québec, Laval, Gatineau",
    AE_QA: "Dubai, Abu Dhabi, Doha",
};

const POLE_LABELS: Record<string, { title: string; color: string }> = {
    POLE_1_SOURCING: { title: "🔎 Pôle 1 : Chasseurs, Facebook Clim & Enrichissement", color: "text-sky-400" },
    POLE_2_AUDIT: { title: "🔬 Pôle 2 : Audit Web, SEO Local & Scoring ICP", color: "text-violet-400" },
    POLE_3_CONTENT: { title: "✍️ Pôle 3 : Stratégie Pays, Vidéo, Miroir FR & QA", color: "text-amber-400" },
    POLE_4_CLOSING: { title: "🤝 Pôle 4 : Réponses, Relances, RDV & Transfert Humain", color: "text-emerald-400" },
};

async function safeJson(res: Response): Promise<any> {
    const text = await res.text();
    try {
        return text ? JSON.parse(text) : {};
    } catch {
        return { message: `Réponse serveur inattendue (HTTP ${res.status})` };
    }
}

class AiSalesErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean; errorMsg: string }
> {
    constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { hasError: false, errorMsg: "" };
    }
    static getDerivedStateFromError(error: any) {
        return { hasError: true, errorMsg: error?.message || "Erreur d'affichage" };
    }
    render() {
        if (this.state.hasError) {
            return (
                <div className="rounded-2xl bg-slate-950 text-slate-100 border border-red-800 p-6 space-y-3">
                    <div className="text-sm font-bold text-red-400 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" />
                        Une erreur d&apos;interface a été interceptée sans couper l&apos;administration
                    </div>
                    <p className="text-xs text-slate-300 font-mono">{this.state.errorMsg}</p>
                    <Button
                        size="sm"
                        onClick={() => this.setState({ hasError: false, errorMsg: "" })}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-xs"
                    >
                        Réinitialiser la vue
                    </Button>
                </div>
            );
        }
        return this.props.children;
    }
}

export default function AiSalesDashboard() {
    return (
        <AiSalesErrorBoundary>
            <AiSalesDashboardInner />
        </AiSalesErrorBoundary>
    );
}

function AiSalesDashboardInner() {
    const [subTab, setSubTab] = useState<SubTab>("dashboard");
    const [loading, setLoading] = useState<boolean>(true);
    const [busyAction, setBusyAction] = useState<string | null>(null);
    const [bannerMsg, setBannerMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

    // Overview state
    const [overview, setOverview] = useState<any>(null);
    const [selectedBrandFilter, setSelectedBrandFilter] = useState<string>("ALL");

    // Agents state
    const [agents, setAgents] = useState<any[]>([]);
    const [selectedAgent, setSelectedAgent] = useState<any | null>(null);
    const [agentEditForm, setAgentEditForm] = useState<{
        status: string;
        llmProvider: string;
        llmModel: string;
        dailyBudgetEur: number;
        systemPrompt: string;
    } | null>(null);

    // Drafts Validation state
    const [drafts, setDrafts] = useState<any[]>([]);
    const [draftStatusFilter, setDraftStatusFilter] = useState<string>("PENDING");
    const [editingDrafts, setEditingDrafts] = useState<Record<string, { subject: string; body: string; instruction: string }>>({});

    // CRM & Suppressions state
    const [crmProspects, setCrmProspects] = useState<any[]>([]);
    const [suppressions, setSuppressions] = useState<any[]>([]);
    const [crmFilter, setCrmFilter] = useState<string>("ALL");
    const [crmCountry, setCrmCountry] = useState<string>("ALL");
    const [transferRepMap, setTransferRepMap] = useState<Record<string, string>>({});
    const [newSuppression, setNewSuppression] = useState({ email: "", domain: "", siren: "", reason: "" });

    // Live Real-Time Agent Stream Console state
    const [liveStreamLogs, setLiveStreamLogs] = useState<
        Array<{
            ts: string;
            agentCode: string;
            agentLabel: string;
            step: string;
            message: string;
            url?: string | null;
            costEur?: number;
        }>
    >([]);
    const [activeStreamingAgent, setActiveStreamingAgent] = useState<string | null>(null);
    const [lastWaveDraftsCount, setLastWaveDraftsCount] = useState<number>(0);
    const [waveTargetSize, setWaveTargetSize] = useState<number>(10);
    const stopWaveRef = useRef<boolean>(false);

    // Campaign creation modal state
    const [showNewCampaign, setShowNewCampaign] = useState(false);
    const [newCamp, setNewCamp] = useState({
        brandId: "",
        name: "Chasse Climatisation Maps, Facebook & LinkedIn — France",
        countryCode: "FR",
        targetCities: "Marseille, Aix-en-Provence, Lyon, Bordeaux",
        autonomyMode: "MODE_2",
        sources: ["APIFY_GOOGLE_MAPS", "GOOGLE_MAPS", "FACEBOOK_PAGES", "LINKEDIN"],
        includeNoWebsite: true,
        minQualificationScore: 60,
        dailyLeadCap: 20,
        budgetLimitEur: 5,
    });

    const notify = (type: "ok" | "err", text: string) => {
        setBannerMsg({ type, text });
        setTimeout(() => setBannerMsg(null), 6500);
    };

    const loadOverview = useCallback(async () => {
        try {
            const res = await fetch("/api/admin/ai-sales/overview");
            const data = await safeJson(res);
            if (res.ok && data) {
                setOverview(data);
                if (Array.isArray(data.brands) && data.brands.length && !newCamp.brandId) {
                    const frBrand = data.brands.find((b: any) => b.slug === "gainable-fr") || data.brands[0];
                    setNewCamp((prev) => ({ ...prev, brandId: frBrand.id }));
                }
            }
        } catch (e) {
            console.error(e);
        }
    }, [newCamp.brandId]);

    const loadAgents = useCallback(async () => {
        try {
            const res = await fetch("/api/admin/ai-sales/agents");
            const data = await safeJson(res);
            if (res.ok && data) {
                setAgents(Array.isArray(data.agents) ? data.agents : []);
            }
        } catch (e) {
            console.error(e);
        }
    }, []);

    const loadDrafts = useCallback(async () => {
        try {
            const res = await fetch(
                `/api/admin/ai-sales/drafts?status=${encodeURIComponent(draftStatusFilter)}&brandSlug=${encodeURIComponent(selectedBrandFilter)}`
            );
            const data = await safeJson(res);
            if (res.ok && data) {
                setDrafts(Array.isArray(data.drafts) ? data.drafts : []);
            }
        } catch (e) {
            console.error(e);
        }
    }, [draftStatusFilter, selectedBrandFilter]);

    const loadCrm = useCallback(async () => {
        try {
            const res = await fetch(
                `/api/admin/ai-sales/crm?filter=${encodeURIComponent(crmFilter)}&country=${encodeURIComponent(crmCountry)}`
            );
            const data = await safeJson(res);
            if (res.ok && data) {
                setCrmProspects(Array.isArray(data.prospects) ? data.prospects : []);
                setSuppressions(Array.isArray(data.suppressions) ? data.suppressions : []);
            }
        } catch (e) {
            console.error(e);
        }
    }, [crmFilter, crmCountry]);

    const refreshAll = useCallback(async () => {
        setLoading(true);
        await Promise.all([loadOverview(), loadAgents(), loadDrafts(), loadCrm()]);
        setLoading(false);
    }, [loadOverview, loadAgents, loadDrafts, loadCrm]);

    useEffect(() => {
        refreshAll();
    }, []);

    useEffect(() => {
        loadDrafts();
    }, [draftStatusFilter, selectedBrandFilter, loadDrafts]);

    useEffect(() => {
        loadCrm();
    }, [crmFilter, crmCountry, loadCrm]);

    // Global Governance Actions
    const handleToggleKillSwitch = async () => {
        if (!overview?.globalControl) return;
        const nextState = !overview.globalControl.emergencyKillSwitch;
        if (
            nextState &&
            !confirm(
                "Activer l'ARRÊT GÉNÉRAL D'URGENCE ? Tous les agents IA et tous les envois d'emails seront immédiatement coupés."
            )
        ) {
            return;
        }
        setBusyAction("killswitch");
        try {
            const res = await fetch("/api/admin/ai-sales/overview", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "update_global",
                    emergencyKillSwitch: nextState,
                }),
            });
            if (res.ok) {
                await loadOverview();
                notify(
                    nextState ? "err" : "ok",
                    nextState
                        ? "🛑 Arrêt Général d'Urgence ACTIVÉ : aucun agent ni envoi ne peut s'exécuter."
                        : "✅ Arrêt d'Urgence désactivé : l'Agence Commerciale IA est prête (Mode supervisé)."
                );
            } else {
                const errData = await safeJson(res);
                notify("err", errData.message || "Erreur lors du basculement de l'arrêt d'urgence");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau");
        } finally {
            setBusyAction(null);
        }
    };

    const handleUpdateGlobalSetting = async (patch: Record<string, any>) => {
        setBusyAction("global_setting");
        try {
            const res = await fetch("/api/admin/ai-sales/overview", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "update_global", ...patch }),
            });
            if (res.ok) {
                await loadOverview();
                notify("ok", "Paramètres de gouvernance et budget mis à jour.");
            } else {
                const errData = await safeJson(res);
                notify("err", errData.message || "Erreur mise à jour");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau");
        } finally {
            setBusyAction(null);
        }
    };

    // Campaign Actions — Multi-Wave Live Streaming Execution (5, 10, 20, 30, 50 prospects without timeout!)
    const handleRunBatch = async (campaignId: string, customTarget?: number) => {
        const targetTotal = customTarget || waveTargetSize || 10;
        stopWaveRef.current = false;
        setBusyAction(`batch_${campaignId}`);
        setLastWaveDraftsCount(0);
        setLiveStreamLogs([
            {
                ts: new Date().toLocaleTimeString("fr-FR"),
                agentCode: "dir_cso",
                agentLabel: "⚡ Connexion Directe Multi-Agents",
                step: "START",
                message: `Démarrage chasse en direct (Maps + Facebook + LinkedIn) — Objectif : ${targetTotal} prospects...`,
            },
        ]);

        let totalDiscovered = 0;
        let totalQualified = 0;
        let totalDrafts = 0;
        let totalCost = 0;
        let remaining = targetTotal;
        let subWaveNum = 0;

        try {
            while (remaining > 0 && !stopWaveRef.current) {
                subWaveNum++;
                const chunk = Math.min(remaining, 5);
                if (subWaveNum > 1) {
                    setLiveStreamLogs((prev) => [
                        ...prev,
                        {
                            ts: new Date().toLocaleTimeString("fr-FR"),
                            agentCode: "dir_cso",
                            agentLabel: `🔄 Vague enchaînée #${subWaveNum}`,
                            step: "START",
                            message: `Poursuite automatique de la chasse (${targetTotal - remaining}/${targetTotal} traités)...`,
                        },
                    ]);
                }

                const res = await fetch("/api/admin/ai-sales/stream-wave", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ campaignId, batchSize: chunk }),
                });

                if (!res.ok || !res.body) {
                    const errData = await safeJson(res);
                    notify("err", errData.message || "Erreur lors du démarrage du flux temps réel");
                    break;
                }

                const reader = res.body.getReader();
                const decoder = new TextDecoder();
                let buffer = "";
                let waveSummary: any = null;
                let waveErrored = false;

                while (true) {
                    const { value, done } = await reader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split("\n");
                    buffer = lines.pop() || "";

                    for (const rawLine of lines) {
                        const trimmed = rawLine.trim();
                        if (!trimmed) continue;
                        try {
                            const ev = JSON.parse(trimmed);
                            if (ev.step === "ERROR") waveErrored = true;
                            if (ev.agentCode && ev.agentCode !== "system") {
                                setActiveStreamingAgent(ev.agentCode);
                            }
                            if (ev.summary) {
                                waveSummary = ev.summary;
                            }
                            if (ev.step !== "FINAL_SUMMARY") {
                                setLiveStreamLogs((prev) => [...prev, ev]);
                            }
                        } catch {}
                    }
                }

                await Promise.all([loadOverview(), loadDrafts(), loadCrm()]);

                if (waveErrored || !waveSummary || (waveSummary.discovered || 0) === 0) {
                    break;
                }

                totalDiscovered += waveSummary.discovered || 0;
                totalQualified += waveSummary.qualified || 0;
                totalDrafts += waveSummary.draftsCreated || 0;
                totalCost += Number(waveSummary.totalCostEur || 0);
                setLastWaveDraftsCount(totalDrafts);
                remaining -= chunk;
            }

            if (totalDiscovered === 0) {
                notify(
                    "err",
                    "Aucun nouveau prospect trouvé sur cette requête : ajoutez d'autres villes ou réessayez."
                );
            } else {
                notify(
                    "ok",
                    `✅ Chasse terminée : ${totalDiscovered} entreprises analysées • ${totalQualified} qualifiées • ${totalDrafts} messages d'acquisition prêts à valider (${totalCost.toFixed(4)} €).`
                );
            }
        } catch (err: any) {
            notify("err", err?.message || "Interruption réseau pendant la chasse en direct");
        } finally {
            setActiveStreamingAgent(null);
            setBusyAction(null);
        }
    };

    const handleCreateCampaign = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusyAction("create_campaign");
        try {
            const res = await fetch("/api/admin/ai-sales/campaigns", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "create",
                    ...newCamp,
                }),
            });
            const data = await safeJson(res);
            if (res.ok && data?.campaign?.id) {
                setShowNewCampaign(false);
                await loadOverview();
                notify(
                    "ok",
                    `Campagne « ${data.campaign.name} » créée — lancement immédiat de la 1ère vague de chasse en direct !`
                );
                setBusyAction(null);
                await handleRunBatch(data.campaign.id);
                return;
            } else {
                notify("err", data.message || "Erreur création campagne");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau lors de la création");
        } finally {
            setBusyAction(null);
        }
    };

    const handleToggleCampaignStatus = async (campaignId: string, currentStatus: string) => {
        const nextStatus = currentStatus === "RUNNING" ? "PAUSED" : "RUNNING";
        setBusyAction(`camp_status_${campaignId}`);
        try {
            const res = await fetch("/api/admin/ai-sales/campaigns", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "toggle_status", campaignId, status: nextStatus }),
            });
            if (res.ok) {
                await loadOverview();
                if (nextStatus === "RUNNING") {
                    notify("ok", "Campagne démarrée — exécution immédiate d'une vague en direct !");
                    setBusyAction(null);
                    await handleRunBatch(campaignId);
                    return;
                } else {
                    notify("ok", "Campagne mise en pause.");
                }
            } else {
                const errData = await safeJson(res);
                notify("err", errData.message || "Erreur changement de statut");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau");
        } finally {
            setBusyAction(null);
        }
    };

    // Agent Configuration Save
    const selectAgentForEdit = (agent: any) => {
        setSelectedAgent(agent);
        setAgentEditForm({
            status: agent.status,
            llmProvider: agent.llmProvider,
            llmModel: agent.llmModel,
            dailyBudgetEur: agent.dailyBudgetEur,
            systemPrompt: agent.systemPrompt,
        });
    };

    const handleSaveAgent = async () => {
        if (!selectedAgent || !agentEditForm) return;
        setBusyAction("save_agent");
        try {
            const res = await fetch("/api/admin/ai-sales/agents", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    agentId: selectedAgent.id,
                    ...agentEditForm,
                }),
            });
            const data = await safeJson(res);
            if (res.ok) {
                await loadAgents();
                setSelectedAgent(data.agent);
                notify("ok", `Agent ${data.agent?.name || ""} mis à jour.`);
            } else {
                notify("err", data.message || "Erreur sauvegarde agent");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau");
        } finally {
            setBusyAction(null);
        }
    };

    // Draft Approval / Rejection / Regeneration
    const handleDraftAction = async (
        draft: any,
        action: "approve_and_send" | "reject" | "pause" | "regenerate"
    ) => {
        const editState = editingDrafts[draft.id];
        if (action === "approve_and_send" && draft.channel === "EMAIL") {
            const recipient = draft.prospect?.company?.email || "prospect";
            if (!confirm(`Confirmer l'envoi réel de cet email à ${recipient} via ${draft.prospect?.campaign?.brand?.fromEmail || "contact@gainable.fr"} ?`)) {
                return;
            }
        }

        setBusyAction(`draft_${action}_${draft.id}`);
        try {
            const res = await fetch("/api/admin/ai-sales/drafts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action,
                    draftId: draft.id,
                    editedSubject: editState?.subject ?? draft.subjectOriginal,
                    editedBody: editState?.body ?? draft.bodyOriginal,
                    customInstruction: editState?.instruction,
                }),
            });
            const data = await safeJson(res);
            if (res.ok) {
                await Promise.all([loadDrafts(), loadOverview(), loadCrm()]);
                if (action === "approve_and_send") {
                    notify(
                        "ok",
                        data.sent
                            ? "✅ Email envoyé avec succès via votre domaine vérifié (avec lien vidéo tracké) !"
                            : "✅ Script validé pour approche directe / téléphone !"
                    );
                } else if (action === "regenerate") {
                    setEditingDrafts((prev) => {
                        const copy = { ...prev };
                        delete copy[draft.id];
                        return copy;
                    });
                    notify("ok", "✨ Brouillon régénéré avec votre consigne et traduit en miroir FR.");
                } else {
                    notify("ok", `Statut du brouillon mis à jour (${action}).`);
                }
            } else {
                notify("err", data.message || "Erreur action brouillon");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau");
        } finally {
            setBusyAction(null);
        }
    };

    // CRM Transfer to Human Commercial
    const handleTransferToCommercial = async (prospectId: string) => {
        const commercialId = transferRepMap[prospectId] || overview?.commercials?.[0]?.id;
        if (!commercialId) {
            notify("err", "Sélectionnez d'abord un commercial destinataire.");
            return;
        }
        setBusyAction(`transfer_${prospectId}`);
        try {
            const res = await fetch("/api/admin/ai-sales/crm", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "transfer_to_commercial",
                    prospectId,
                    commercialId,
                }),
            });
            const data = await safeJson(res);
            if (res.ok) {
                await Promise.all([loadCrm(), loadOverview()]);
                notify("ok", "🤝 Prospect transféré dans l'espace CRM du commercial avec tout son dossier d'audit IA !");
            } else {
                notify("err", data.message || "Erreur transfert commercial");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau");
        } finally {
            setBusyAction(null);
        }
    };

    const handleToggleTakeover = async (prospectId: string, nextVal: boolean) => {
        setBusyAction(`takeover_${prospectId}`);
        try {
            const res = await fetch("/api/admin/ai-sales/crm", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "toggle_takeover", prospectId, humanTakeover: nextVal }),
            });
            if (res.ok) {
                await loadCrm();
                notify(
                    "ok",
                    nextVal
                        ? "🙋‍♂️ Vous avez repris la main manuellement : l'IA ne relancera plus ce prospect."
                        : "🤖 Pilotage IA réactivé pour ce prospect."
                );
            } else {
                const errData = await safeJson(res);
                notify("err", errData.message || "Erreur reprise en main");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau");
        } finally {
            setBusyAction(null);
        }
    };

    const handleAddSuppression = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusyAction("add_suppression");
        try {
            const res = await fetch("/api/admin/ai-sales/crm", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "add_suppression", ...newSuppression }),
            });
            const data = await safeJson(res);
            if (res.ok) {
                setNewSuppression({ email: "", domain: "", siren: "", reason: "" });
                await loadCrm();
                notify("ok", "Entrée ajoutée à la liste noire globale inter-marques.");
            } else {
                notify("err", data.message || "Erreur liste noire");
            }
        } catch (err: any) {
            notify("err", err?.message || "Erreur réseau");
        } finally {
            setBusyAction(null);
        }
    };

    const exportProspectsCsv = () => {
        const headers = [
            "Entreprise",
            "Dirigeant",
            "Ville",
            "Pays",
            "Email",
            "Telephone",
            "SiteWeb",
            "PageFacebook",
            "FacebookSeul",
            "ScoreICP",
            "Statut",
            "ClicsVideo",
        ];
        const rows = crmProspects.map((p) => {
            const c = p.company || {};
            return [
                c.name || "",
                c.managerName || "",
                c.city || "",
                c.countryCode || "",
                c.email || "",
                c.phone || "",
                c.websiteUrl || "",
                c.facebookPageUrl || "",
                c.hasFacebookOnly ? "OUI" : "NON",
                String(p.icpScore || 0),
                p.stage || "",
                String(c.videoClickCount || 0),
            ]
                .map((v) => `"${String(v).replace(/"/g, '""')}"`)
                .join(";");
        });
        const csv = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `agence-ia-prospects-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const gc = overview?.globalControl;
    const kpis = overview?.kpis || {
        totalDiscovered: 0,
        discoveredToday: 0,
        totalQualified: 0,
        pendingHumanCount: 0,
        sentTotal: 0,
        sentTodayCount: 0,
        videoWatchedCount: 0,
        repliedPositiveCount: 0,
        meetingsBookedCount: 0,
        facebookOnlyCount: 0,
        todayCostEur: 0,
        monthCostEur: 0,
    };

    const directorAgents = agents.filter((a) => a.roleTier === "DIRECTOR");
    const supervisorAgents = agents.filter((a) => a.roleTier === "SUPERVISOR");
    const specialistAgents = agents.filter((a) => a.roleTier === "SPECIALIST");

    return (
        <div className="rounded-2xl bg-slate-950 text-slate-100 border border-slate-800 shadow-2xl overflow-hidden">
            {/* TOP PERMANENT GOVERNANCE BAR */}
            <div className="bg-slate-900/95 border-b border-slate-800 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                        <Bot className="h-5 w-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-white">
                                Agence Commerciale IA — Gainable.fr &amp; DuctedExpert.com
                            </h2>
                            <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]">
                                Anti-Collision CRM Actif
                            </Badge>
                        </div>
                        <p className="text-xs text-slate-400">
                            Hiérarchie 25 agents • 12 marchés natifs • Chasse installateurs clim &amp; pages Facebook Pro • Domaine FR vérifié
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Isolated Resend Outreach Multi-Domain Rotation Badge */}
                    {overview?.outreachStatus?.isolatedAccount && (
                        <div
                            className="px-3 py-1.5 rounded-lg border bg-sky-950/50 border-sky-500/40 text-sky-300 text-xs flex items-center gap-1.5"
                            title={`Compte Resend Outreach isolé actif • Domaines en rotation : ${(overview.outreachStatus.verifiedDomains || []).join(", ") || "aucun"}`}
                        >
                            <span>📨 Resend Outreach :</span>
                            <strong>
                                {(overview.outreachStatus.verifiedDomains || []).length} domaines vérifiés
                            </strong>
                            {(overview.outreachStatus.verifiedDomains || []).length > 0 && (
                                <span className="text-slate-400">
                                    ({overview.outreachStatus.verifiedDomains.join(", ")})
                                </span>
                            )}
                        </div>
                    )}

                    {/* Apify Google Maps Live Status Badge */}
                    {overview?.apifyStatus?.configured && (
                        <div
                            className="px-3 py-1.5 rounded-lg border bg-emerald-950/50 border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-1.5"
                            title="Acteur Apify compass/crawler-google-places (nwua9Gu5YrADL7ZDj) connecté"
                        >
                            <span>📍 Apify Maps :</span>
                            <strong>
                                {overview.apifyStatus.cachedLeadsCount > 0
                                    ? `${overview.apifyStatus.cachedLeadsCount} fiches en stock`
                                    : "Connecté"}
                            </strong>
                            <span className="text-slate-400">
                                ({overview.apifyStatus.remainingUsd.toFixed(2)}$ libre)
                            </span>
                        </div>
                    )}

                    {/* Local PC Worker Status Badge */}
                    <div
                        className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                            gc?.localWorkerOnline
                                ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                                : "bg-slate-800/80 border-slate-700 text-slate-400"
                        }`}
                        title="Statut du Worker Local sur votre PC (LANCER_AGENT_LOCAL.bat)"
                    >
                        <Laptop className="h-3.5 w-3.5" />
                        <span>
                            PC Local :{" "}
                            <strong className={gc?.localWorkerOnline ? "text-emerald-300" : "text-slate-300"}>
                                {gc?.localWorkerOnline ? `Connecté (${gc.localWorkerHost || "PC"})` : "Veille (Cloud actif)"}
                            </strong>
                        </span>
                    </div>

                    {/* Autonomy Mode Selector */}
                    <select
                        value={gc?.defaultAutonomyMode || "MODE_2"}
                        onChange={(e) => handleUpdateGlobalSetting({ defaultAutonomyMode: e.target.value })}
                        className="bg-slate-800 border border-slate-700 text-slate-100 text-xs rounded-lg px-3 py-1.5 font-medium"
                    >
                        <option value="MODE_1">Mode 1 — Recherche &amp; Audit seul (0 brouillon)</option>
                        <option value="MODE_2">Mode 2 — Validation Humaine obligatoire (Défaut)</option>
                        <option value="MODE_3">Mode 3 — Semi-autonome supervisé</option>
                    </select>

                    {/* Daily EUR Budget Circuit-Breaker */}
                    <div className="bg-slate-800/90 border border-slate-700 rounded-lg px-3 py-1.5 text-xs flex items-center gap-2">
                        <span className="text-slate-400">Budget jour :</span>
                        <span className="font-mono font-bold text-emerald-400">
                            {kpis.todayCostEur.toFixed(2)} €
                        </span>
                        <span className="text-slate-500">/</span>
                        <button
                            onClick={() => {
                                const val = prompt(
                                    "Plafond coupe-circuit journalier IA (en Euros €) :",
                                    String(gc?.globalDailyBudgetEur ?? 2)
                                );
                                if (val !== null && !isNaN(Number(val))) {
                                    handleUpdateGlobalSetting({ globalDailyBudgetEur: Number(val) });
                                }
                            }}
                            className="font-mono font-semibold text-amber-300 hover:underline"
                            title="Cliquer pour modifier le plafond journalier en Euros"
                        >
                            {(gc?.globalDailyBudgetEur ?? 2).toFixed(2)} € ✎
                        </button>
                    </div>

                    {/* Daily Email Anti-Spam Quota */}
                    <div className="bg-slate-800/90 border border-slate-700 rounded-lg px-3 py-1.5 text-xs flex items-center gap-1.5">
                        <span className="text-slate-400">Quota mail :</span>
                        <button
                            onClick={() => {
                                const val = prompt(
                                    "Quota maximum d'emails envoyés par jour (palier anti-spam conseillé : 25 à 40 au début) :",
                                    String(gc?.dailyEmailCap ?? 30)
                                );
                                if (val !== null && !isNaN(Number(val))) {
                                    handleUpdateGlobalSetting({ dailyEmailCap: Number(val) });
                                }
                            }}
                            className="font-mono font-semibold text-sky-300 hover:underline"
                        >
                            {kpis.sentTodayCount}/{gc?.dailyEmailCap ?? 30} /j ✎
                        </button>
                    </div>

                    {/* Global Emergency Kill Switch */}
                    <button
                        onClick={handleToggleKillSwitch}
                        disabled={busyAction === "killswitch"}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition flex items-center gap-1.5 ${
                            gc?.emergencyKillSwitch
                                ? "bg-red-600 text-white border-red-400 animate-pulse"
                                : "bg-red-950/60 hover:bg-red-900/70 text-red-300 border-red-800/70"
                        }`}
                    >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {gc?.emergencyKillSwitch ? "ARRÊT D'URGENCE ACTIF (Cliquer pour réactiver)" : "Arrêt Général d'Urgence"}
                    </button>

                    <button
                        onClick={refreshAll}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300"
                        title="Actualiser"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                    </button>
                </div>
            </div>

            {/* NOTIFICATION BANNER */}
            {bannerMsg && (
                <div
                    className={`px-5 py-2.5 text-xs font-medium flex items-center justify-between ${
                        bannerMsg.type === "ok"
                            ? "bg-emerald-950/90 text-emerald-200 border-b border-emerald-800"
                            : "bg-red-950/90 text-red-200 border-b border-red-800"
                    }`}
                >
                    <span>{bannerMsg.text}</span>
                    <button onClick={() => setBannerMsg(null)} className="text-slate-400 hover:text-white">
                        ✕
                    </button>
                </div>
            )}

            {/* SUB-NAVIGATION TABS */}
            <div className="px-5 pt-3 pb-2 bg-slate-900/50 border-b border-slate-800 flex flex-wrap gap-2">
                {[
                    { id: "dashboard", label: "1. Dashboard Général & Campagnes" },
                    { id: "email_program", label: "📅 Emails HTML, Dates d'Envoi & Clics" },
                    { id: "orgchart", label: `2. Organigramme Interactif (${agents.length || 25} Agents)` },
                    { id: "logs", label: "3. Centre de Contrôle & Logs" },
                    {
                        id: "validation",
                        label: `4. Validation Bilingue (${kpis.pendingHumanCount} à valider)`,
                        highlight: kpis.pendingHumanCount > 0,
                    },
                    { id: "crm", label: `5. CRM Unifié, Facebook Clim & Marques` },
                    { id: "comms", label: "6. Réponses & Reprise en main" },
                ].map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setSubTab(t.id as SubTab)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                            subTab === t.id
                                ? "bg-blue-600 text-white shadow-sm"
                                : "bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800"
                        }`}
                    >
                        {t.label}
                        {t.highlight && (
                            <span className="bg-amber-400 text-slate-950 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
                                {kpis.pendingHumanCount}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* MAIN CONTENT BODY */}
            <div className="p-5 space-y-6">
                {subTab === "email_program" && <AiSalesEmailProgramPanel />}

                {/* =========================================================
                    1. DASHBOARD GÉNÉRAL & CAMPAGNES
                ========================================================= */}
                {subTab === "dashboard" && (
                    <div className="space-y-6">
                        {/* Filter & New Campaign Action */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-400">Marque :</span>
                                <select
                                    value={selectedBrandFilter}
                                    onChange={(e) => setSelectedBrandFilter(e.target.value)}
                                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-100"
                                >
                                    <option value="ALL">🌐 Toutes les marques ({overview?.brands?.length || 4})</option>
                                    {(overview?.brands || []).map((b: any) => (
                                        <option key={b.id} value={b.slug}>
                                            {b.name} ({b.supportedCountries?.join(", ")})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <Button
                                onClick={() => setShowNewCampaign((v) => !v)}
                                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs h-9"
                            >
                                <Plus className="h-4 w-4 mr-1.5" />
                                Nouvelle Campagne de Chasse IA
                            </Button>
                        </div>

                        {/* New Campaign Form Drawer */}
                        {showNewCampaign && (
                            <form
                                onSubmit={handleCreateCampaign}
                                className="bg-slate-900 border border-amber-500/40 rounded-xl p-5 space-y-4"
                            >
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                                        <Sparkles className="h-4 w-4" />
                                        Configurer une nouvelle campagne multi-agents (Mode supervisé)
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => setShowNewCampaign(false)}
                                        className="text-xs text-slate-400 hover:text-white"
                                    >
                                        Fermer ✕
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                    <div>
                                        <label className="block text-slate-400 mb-1">Marque commerciale</label>
                                        <select
                                            value={newCamp.brandId}
                                            onChange={(e) => {
                                                const nextBrandId = e.target.value;
                                                const b = (overview?.brands || []).find((x: any) => x.id === nextBrandId);
                                                const cc = b?.defaultCountry || newCamp.countryCode;
                                                const pb = overview?.playbooks?.[cc];
                                                setNewCamp({
                                                    ...newCamp,
                                                    brandId: nextBrandId,
                                                    countryCode: cc,
                                                    name: `Chasse Climatisation & Pages Facebook — ${pb?.countryLabelFr || cc}`,
                                                    targetCities: DEFAULT_CITIES_BY_COUNTRY[cc] || newCamp.targetCities,
                                                    sources:
                                                        cc === "FR"
                                                            ? ["GOOGLE_MAPS", "FACEBOOK_PAGES", "LINKEDIN", "INSEE_4322B"]
                                                            : ["GOOGLE_MAPS", "FACEBOOK_PAGES", "LINKEDIN"],
                                                });
                                            }}
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                                        >
                                            {(overview?.brands || []).map((b: any) => (
                                                <option key={b.id} value={b.id}>
                                                    {b.name} — envoi via {b.fromEmail}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-slate-400 mb-1">Marché &amp; Playbook Culturel Natif</label>
                                        <select
                                            value={newCamp.countryCode}
                                            onChange={(e) => {
                                                const cc = e.target.value;
                                                const pb = overview?.playbooks?.[cc];
                                                setNewCamp({
                                                    ...newCamp,
                                                    countryCode: cc,
                                                    name: `Chasse Climatisation & Pages Facebook — ${pb?.countryLabelFr || cc}`,
                                                    targetCities: DEFAULT_CITIES_BY_COUNTRY[cc] || newCamp.targetCities,
                                                    sources:
                                                        cc === "FR"
                                                            ? ["GOOGLE_MAPS", "FACEBOOK_PAGES", "LINKEDIN", "INSEE_4322B"]
                                                            : ["GOOGLE_MAPS", "FACEBOOK_PAGES", "LINKEDIN"],
                                                });
                                            }}
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                                        >
                                            {Object.values(overview?.playbooks || {}).map((pb: any) => {
                                                const langs = Array.isArray(pb?.languages)
                                                    ? pb.languages.join("/").toUpperCase()
                                                    : String(pb?.defaultLanguage || "FR").toUpperCase();
                                                return (
                                                    <option key={pb.countryCode} value={pb.countryCode}>
                                                        {pb.flag} {pb.countryLabelFr} ({langs})
                                                    </option>
                                                );
                                            })}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-slate-400 mb-1">Nom de la campagne</label>
                                        <input
                                            type="text"
                                            value={newCamp.name}
                                            onChange={(e) => setNewCamp({ ...newCamp, name: e.target.value })}
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                                            required
                                        />
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-slate-400 mb-1">
                                            Villes ou départements ciblés (séparés par une virgule)
                                        </label>
                                        <input
                                            type="text"
                                            value={newCamp.targetCities}
                                            onChange={(e) => setNewCamp({ ...newCamp, targetCities: e.target.value })}
                                            placeholder="Ex: Marseille, Lyon, Toulouse, Nice..."
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-slate-400 mb-1">Mode d&apos;autonomie</label>
                                        <select
                                            value={newCamp.autonomyMode}
                                            onChange={(e) => setNewCamp({ ...newCamp, autonomyMode: e.target.value })}
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                                        >
                                            <option value="MODE_2">Mode 2 — Préparer les messages pour ma validation</option>
                                            <option value="MODE_1">Mode 1 — Recherche &amp; Audit seul (aucun message)</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Sources Checkboxes — 100% Apify Google Maps + Facebook + LinkedIn (Zero INSEE) */}
                                <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 flex flex-wrap items-center gap-4 text-xs">
                                    <span className="font-semibold text-emerald-300">Sources Chasseurs (Zéro INSEE) :</span>
                                    {[
                                        { id: "APIFY_GOOGLE_MAPS", label: "🗺️ Vivier Apify Google Maps (9 Pays — 0,00 €)" },
                                        { id: "GOOGLE_MAPS", label: "📍 Google Maps Live (Complément)" },
                                        { id: "FACEBOOK_PAGES", label: "📱 Facebook Pages Pro Climatisation" },
                                        { id: "LINKEDIN", label: "💼 LinkedIn Dirigeants & Sociétés CVC" },
                                    ].map((src) => {
                                        const checked = newCamp.sources.includes(src.id);
                                        return (
                                            <label key={src.id} className="flex items-center gap-1.5 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={(e) => {
                                                        const next = e.target.checked
                                                            ? [...newCamp.sources, src.id]
                                                            : newCamp.sources.filter((s) => s !== src.id);
                                                        setNewCamp({ ...newCamp, sources: next });
                                                    }}
                                                />
                                                <span className="text-slate-200">{src.label}</span>
                                            </label>
                                        );
                                    })}
                                </div>

                                <div className="flex justify-end gap-2">
                                    <Button
                                        type="submit"
                                        disabled={busyAction === "create_campaign"}
                                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                                    >
                                        {busyAction === "create_campaign" ? (
                                            <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                                        ) : (
                                            <Check className="h-4 w-4 mr-1.5" />
                                        )}
                                        Créer la campagne (Mode Sécurisé)
                                    </Button>
                                </div>
                            </form>
                        )}

                        {/* 8 KPI CARDS IN EUROS */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                                <div className="text-xs text-slate-400">Prospects trouvés</div>
                                <div className="text-2xl font-extrabold text-white mt-1">
                                    {kpis.totalDiscovered}
                                </div>
                                <div className="text-[11px] text-emerald-400 mt-1">
                                    +{kpis.discoveredToday} aujourd&apos;hui • {kpis.facebookOnlyCount} Pages Facebook Clim
                                </div>
                            </div>

                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                                <div className="text-xs text-slate-400">Prospects qualifiés (ICP)</div>
                                <div className="text-2xl font-extrabold text-white mt-1">
                                    {kpis.totalQualified}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-1">
                                    Score &gt;= 60/100 • 0 collision abonnés/commerciaux
                                </div>
                            </div>

                            <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-4">
                                <div className="text-xs text-amber-300">Messages préparés à valider</div>
                                <div className="text-2xl font-extrabold text-amber-400 mt-1">
                                    {kpis.pendingHumanCount}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-1">
                                    En attente validation humaine (Mode 2)
                                </div>
                            </div>

                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                                <div className="text-xs text-slate-400">Emails envoyés</div>
                                <div className="text-2xl font-extrabold text-white mt-1">{kpis.sentTotal}</div>
                                <div className="text-[11px] text-sky-400 mt-1">
                                    {kpis.sentTodayCount} aujourd&apos;hui via domaine vérifié
                                </div>
                            </div>

                            <div className="bg-slate-900 border border-orange-500/30 rounded-xl p-4">
                                <div className="text-xs text-orange-300 flex items-center gap-1">
                                    <Flame className="h-3.5 w-3.5 text-orange-400" /> Vidéos cliquées (Chauds)
                                </div>
                                <div className="text-2xl font-extrabold text-orange-400 mt-1">
                                    {kpis.videoWatchedCount}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-1">
                                    Ont cliqué la vidéo de présentation dans le mail
                                </div>
                            </div>

                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                                <div className="text-xs text-slate-400">Réponses positives</div>
                                <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                                    {kpis.repliedPositiveCount}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-1">
                                    Intérêt confirmé ou demande d&apos;infos
                                </div>
                            </div>

                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                                <div className="text-xs text-slate-400">RDV &amp; Transferts Commerciaux</div>
                                <div className="text-2xl font-extrabold text-white mt-1">
                                    {kpis.meetingsBookedCount}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-1">
                                    Transmis à l&apos;équipe commerciale humaine
                                </div>
                            </div>

                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                                <div className="text-xs text-slate-400">Coût total IA &amp; API (Mois)</div>
                                <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                                    {kpis.monthCostEur.toFixed(2)} €
                                </div>
                                <div className="text-[11px] text-slate-400 mt-1">
                                    Sur {(gc?.globalMonthlyBudgetEur ?? 35).toFixed(2)} € de plafond mensuel
                                </div>
                            </div>
                        </div>

                        {/* LIVE REAL-TIME MULTI-AGENT CONSOLE */}
                        {(liveStreamLogs.length > 0 || activeStreamingAgent) && (
                            <div className="bg-slate-950 border-2 border-emerald-500/50 rounded-xl overflow-hidden shadow-xl">
                                <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <span
                                            className={`h-2.5 w-2.5 rounded-full ${
                                                activeStreamingAgent
                                                    ? "bg-emerald-400 animate-ping"
                                                    : "bg-emerald-500"
                                            }`}
                                        />
                                        <span className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider">
                                            {activeStreamingAgent
                                                ? `⚡ EXÉCUTION EN DIRECT — Agent actif : ${activeStreamingAgent}`
                                                : "✅ DERNIÈRE MISSION EXÉCUTÉE EN DIRECT"}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {lastWaveDraftsCount > 0 && !activeStreamingAgent && (
                                            <Button
                                                size="sm"
                                                onClick={() => {
                                                    setDraftStatusFilter("PENDING");
                                                    setSubTab("validation");
                                                }}
                                                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs h-7"
                                            >
                                                📬 Voir les {lastWaveDraftsCount} brouillons prêts à valider ➜
                                            </Button>
                                        )}
                                        {!activeStreamingAgent && (
                                            <button
                                                onClick={() => setLiveStreamLogs([])}
                                                className="text-[11px] text-slate-400 hover:text-white px-2"
                                            >
                                                Effacer ✕
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="p-4 max-h-80 overflow-y-auto font-mono text-xs space-y-2 bg-[#070B14]">
                                    {liveStreamLogs.map((log, idx) => (
                                        <div
                                            key={idx}
                                            className="flex flex-wrap items-baseline gap-2 border-l-2 border-slate-800 pl-3 py-0.5"
                                        >
                                            <span className="text-[10px] text-slate-500 shrink-0">
                                                [{log.ts}]
                                            </span>
                                            <span
                                                className={`font-bold shrink-0 ${
                                                    log.step === "ERROR"
                                                        ? "text-red-400"
                                                        : log.step === "DRAFT" || log.step === "DONE"
                                                          ? "text-emerald-400"
                                                          : log.step === "DISCOVERY"
                                                            ? "text-sky-400"
                                                            : log.step === "AUDIT"
                                                              ? "text-violet-400"
                                                              : "text-amber-300"
                                                }`}
                                            >
                                                {log.agentLabel} :
                                            </span>
                                            <span className="text-slate-200">{log.message}</span>
                                            {log.url && (
                                                <a
                                                    href={log.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-sky-400 underline text-[11px] inline-flex items-center gap-0.5"
                                                >
                                                    {log.url} ↗
                                                </a>
                                            )}
                                            {typeof log.costEur === "number" && log.costEur > 0 && (
                                                <span className="text-[10px] text-emerald-400/80">
                                                    ({log.costEur.toFixed(4)} €)
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                    {activeStreamingAgent && (
                                        <div className="flex items-center gap-2 text-amber-300 pt-1 pl-3">
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            <span>Les agents travaillent en temps réel (audit des sites, vérification serveurs mail MX, rédaction)...</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* CAMPAIGNS LIST & BATCH RUNNER */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                                <h3 className="text-sm font-bold text-white">
                                    Campagnes Commerciales par Marque, Pays &amp; Langue
                                </h3>
                                <span className="text-xs text-slate-400">
                                    Chaque vague cherche, vérifie les doublons, audite et prépare les brouillons sans rien envoyer sans votre accord.
                                </span>
                            </div>

                            {(overview?.campaigns || []).length === 0 ? (
                                <div className="p-8 text-center text-xs text-slate-400">
                                    Aucune campagne lancée pour le moment (0,00 € dépensé). Cliquez sur{" "}
                                    <strong className="text-amber-300">« Nouvelle Campagne de Chasse IA »</strong> ci-dessus pour démarrer par la France (`Gainable.fr`).
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800">
                                    {(overview?.campaigns || [])
                                        .filter(
                                            (c: any) =>
                                                selectedBrandFilter === "ALL" || c.brand?.slug === selectedBrandFilter
                                        )
                                        .map((c: any) => {
                                            const pb = overview?.playbooks?.[c.countryCode];
                                            const isRunningBatch = busyAction === `batch_${c.id}`;
                                            return (
                                                <div
                                                    key={c.id}
                                                    className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-900/60"
                                                >
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-base">{pb?.flag || "🌍"}</span>
                                                            <span className="font-bold text-sm text-white">
                                                                {c.name}
                                                            </span>
                                                            <Badge className="bg-slate-800 text-slate-200 text-[10px]">
                                                                {c.brand?.name}
                                                            </Badge>
                                                            <Badge
                                                                className={`text-[10px] ${
                                                                    c.status === "RUNNING"
                                                                        ? "bg-emerald-500/20 text-emerald-300"
                                                                        : "bg-slate-800 text-slate-400"
                                                                }`}
                                                            >
                                                                {c.status === "RUNNING" ? "Active (Worker PC)" : c.status}
                                                            </Badge>
                                                            <Badge className="bg-amber-500/15 text-amber-300 text-[10px]">
                                                                {c.autonomyMode}
                                                            </Badge>
                                                        </div>
                                                        <div className="text-xs text-slate-400">
                                                            Pays : <strong>{c.countryCode}</strong> ({String(c.language || "fr").toUpperCase()}) • Villes :{" "}
                                                            <strong className="text-amber-300">
                                                                {Array.isArray(c.targetCities) && c.targetCities.length ? c.targetCities.join(", ") : "National"}
                                                            </strong>{" "}
                                                            <button
                                                                type="button"
                                                                onClick={async () => {
                                                                    const nextCities = prompt(
                                                                        "Cibler une ou plusieurs villes précises (séparées par une virgule) :",
                                                                        Array.isArray(c.targetCities) ? c.targetCities.join(", ") : ""
                                                                    );
                                                                    if (nextCities !== null) {
                                                                        const r = await fetch("/api/admin/ai-sales/campaigns", {
                                                                            method: "POST",
                                                                            headers: { "Content-Type": "application/json" },
                                                                            body: JSON.stringify({
                                                                                action: "update_cities",
                                                                                campaignId: c.id,
                                                                                targetCities: nextCities,
                                                                            }),
                                                                        });
                                                                        if (r.ok) {
                                                                            await loadOverview();
                                                                            notify("ok", `📍 Villes ciblées mises à jour : ${nextCities}`);
                                                                        }
                                                                    }
                                                                }}
                                                                className="text-sky-400 hover:underline font-semibold mr-1"
                                                                title="Modifier la ville ciblée en 1 clic"
                                                            >
                                                                ✎ Changer ville
                                                            </button>
                                                            • Sources : {Array.isArray(c.sources) ? c.sources.join(", ") : ""} • Prospects :{" "}
                                                            <strong className="text-white">{c._count?.prospects || 0}</strong> • Dépensé :{" "}
                                                            <strong className="text-emerald-400">{Number(c.spentEur || 0).toFixed(3)} €</strong>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <select
                                                            value={waveTargetSize}
                                                            onChange={(e) => setWaveTargetSize(Number(e.target.value))}
                                                            disabled={isRunningBatch}
                                                            className="bg-slate-950 border border-slate-700 text-slate-100 text-xs rounded-lg px-2.5 py-1.5 font-semibold"
                                                            title="Nombre de prospects à chasser"
                                                        >
                                                            <option value={5}>5 prospects</option>
                                                            <option value={10}>10 prospects</option>
                                                            <option value={20}>20 prospects</option>
                                                            <option value={30}>30 prospects</option>
                                                            <option value={50}>50 prospects</option>
                                                        </select>

                                                        {isRunningBatch ? (
                                                            <Button
                                                                size="sm"
                                                                onClick={() => {
                                                                    stopWaveRef.current = true;
                                                                }}
                                                                className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
                                                            >
                                                                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                                                                Stopper après cette vague
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                size="sm"
                                                                onClick={() => handleRunBatch(c.id, waveTargetSize)}
                                                                disabled={gc?.emergencyKillSwitch}
                                                                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                                                            >
                                                                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                                                                Lancer la chasse ({waveTargetSize} prospects)
                                                            </Button>
                                                        )}

                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => handleToggleCampaignStatus(c.id, c.status)}
                                                            className="bg-slate-950 border-slate-700 text-slate-200 hover:bg-slate-800 text-xs"
                                                            title="Activer pour traitement continu par le Worker PC Local"
                                                        >
                                                            {c.status === "RUNNING" ? (
                                                                <>
                                                                    <Pause className="h-3.5 w-3.5 mr-1" /> Pause PC
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Play className="h-3.5 w-3.5 mr-1" /> Activer pour PC Local
                                                                </>
                                                            )}
                                                        </Button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* =========================================================
                    2. ORGANIGRAMME INTERACTIF (25 AGENTS : CSO + 3 SUP + 21 AGENTS)
                ========================================================= */}
                {subTab === "orgchart" && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        <div className="lg:col-span-2 space-y-5">
                            {/* Director CSO */}
                            {directorAgents.map((dir) => (
                                <div
                                    key={dir.id}
                                    onClick={() => selectAgentForEdit(dir)}
                                    className={`cursor-pointer rounded-xl p-4 border transition ${
                                        selectedAgent?.id === dir.id
                                            ? "bg-amber-950/30 border-amber-400"
                                            : "bg-slate-900 border-amber-500/40 hover:border-amber-400"
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">
                                                👑 Direction Commerciale IA
                                            </div>
                                            <div className="text-sm font-bold text-white mt-0.5">{dir.name}</div>
                                            <div className="text-xs text-slate-400 mt-1">{dir.descriptionFr}</div>
                                        </div>
                                        <Badge className="bg-slate-800 text-amber-300 font-mono text-xs">
                                            {dir.llmProvider}/{dir.llmModel}
                                        </Badge>
                                    </div>
                                </div>
                            ))}

                            <div className="text-center text-[11px] text-slate-500 font-medium">
                                ▼ Délègue &amp; contrôle les Superviseurs de Marques ▼
                            </div>

                            {/* Supervisors */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {supervisorAgents.map((sup) => (
                                    <div
                                        key={sup.id}
                                        onClick={() => selectAgentForEdit(sup)}
                                        className={`cursor-pointer rounded-xl p-3.5 border transition ${
                                            selectedAgent?.id === sup.id
                                                ? "bg-blue-950/40 border-blue-400"
                                                : "bg-slate-900 border-slate-800 hover:border-slate-600"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-bold text-sky-300">🛡️ {sup.name}</span>
                                            <span
                                                className={`h-2 w-2 rounded-full ${
                                                    sup.status === "ACTIVE" ? "bg-emerald-400" : "bg-amber-400"
                                                }`}
                                            />
                                        </div>
                                        <p className="text-[11px] text-slate-400 line-clamp-2">{sup.descriptionFr}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="text-center text-[11px] text-slate-500 font-medium">
                                ▼ Orchestrent les 21 Agents Opérationnels Spécialisés (Pool Réutilisable) ▼
                            </div>

                            {/* 4 Operational Poles */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {Object.entries(POLE_LABELS).map(([poleKey, meta]) => {
                                    const poleAgents = specialistAgents.filter((a) => a.pole === poleKey);
                                    return (
                                        <div
                                            key={poleKey}
                                            className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5"
                                        >
                                            <div className={`text-xs font-bold ${meta.color}`}>{meta.title}</div>
                                            <div className="space-y-1.5">
                                                {poleAgents.map((ag) => (
                                                    <div
                                                        key={ag.id}
                                                        onClick={() => selectAgentForEdit(ag)}
                                                        className={`cursor-pointer px-3 py-2 rounded-lg border text-xs flex items-center justify-between transition ${
                                                            selectedAgent?.id === ag.id
                                                                ? "bg-blue-950/50 border-blue-500 text-white"
                                                                : "bg-slate-950/70 border-slate-800/80 hover:border-slate-700 text-slate-200"
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2 truncate pr-2">
                                                            <span
                                                                className={`h-2 w-2 rounded-full shrink-0 ${
                                                                    ag.status === "ACTIVE"
                                                                        ? "bg-emerald-400"
                                                                        : "bg-amber-400"
                                                                }`}
                                                            />
                                                            <span className="truncate font-medium">{ag.name}</span>
                                                        </div>
                                                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                                                            {ag.llmProvider === "ollama" ? "PC 0€" : ag.llmProvider}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Right Inspector Drawer for Selected Agent */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 h-fit sticky top-4">
                            {!selectedAgent || !agentEditForm ? (
                                <div className="text-center py-12 text-xs text-slate-400">
                                    <Settings2 className="h-8 w-8 mx-auto mb-2 text-slate-600" />
                                    Cliquez sur n&apos;importe quel agent de l&apos;organigramme pour consulter ses missions, modifier son modèle IA (Cloud ou Ollama PC Local 0 €), son budget ou son prompt.
                                </div>
                            ) : (
                                <div className="space-y-4 text-xs">
                                    <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                                        <div>
                                            <div className="font-mono text-[10px] text-amber-400">
                                                {selectedAgent.code}
                                            </div>
                                            <h4 className="text-sm font-bold text-white">{selectedAgent.name}</h4>
                                            <p className="text-[11px] text-slate-400 mt-1">
                                                {selectedAgent.descriptionFr}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                                        <div>
                                            <span className="text-slate-500">Missions exécutées :</span>{" "}
                                            <strong className="text-white">{selectedAgent.missionsCount}</strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">Coût jour :</span>{" "}
                                            <strong className="text-emerald-400">
                                                {(selectedAgent.spentTodayEur || 0).toFixed(4)} €
                                            </strong>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-slate-400 mb-1">Statut de l&apos;agent</label>
                                        <select
                                            value={agentEditForm.status}
                                            onChange={(e) =>
                                                setAgentEditForm({ ...agentEditForm, status: e.target.value })
                                            }
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
                                        >
                                            <option value="ACTIVE">🟢 ACTIF</option>
                                            <option value="PAUSED">⏸️ SUSPENDU / PAUSE</option>
                                            <option value="STOPPED">🛑 ARRÊTÉ</option>
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="block text-slate-400 mb-1">Fournisseur IA</label>
                                            <select
                                                value={agentEditForm.llmProvider}
                                                onChange={(e) =>
                                                    setAgentEditForm({
                                                        ...agentEditForm,
                                                        llmProvider: e.target.value,
                                                    })
                                                }
                                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
                                            >
                                                <option value="openai">OpenAI</option>
                                                <option value="google">Google Gemini</option>
                                                <option value="anthropic">Anthropic Claude</option>
                                                <option value="openrouter">OpenRouter</option>
                                                <option value="ollama">💻 Ollama PC Local (0 €)</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-slate-400 mb-1">Modèle</label>
                                            <input
                                                type="text"
                                                value={agentEditForm.llmModel}
                                                onChange={(e) =>
                                                    setAgentEditForm({ ...agentEditForm, llmModel: e.target.value })
                                                }
                                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-slate-400 mb-1">
                                            Plafond budget journalier agent (€)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            value={agentEditForm.dailyBudgetEur}
                                            onChange={(e) =>
                                                setAgentEditForm({
                                                    ...agentEditForm,
                                                    dailyBudgetEur: Number(e.target.value),
                                                })
                                            }
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-slate-400 mb-1">
                                            Prompt système &amp; consignes métier
                                        </label>
                                        <textarea
                                            rows={5}
                                            value={agentEditForm.systemPrompt}
                                            onChange={(e) =>
                                                setAgentEditForm({
                                                    ...agentEditForm,
                                                    systemPrompt: e.target.value,
                                                })
                                            }
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-slate-200 text-[11px]"
                                        />
                                    </div>

                                    <Button
                                        onClick={handleSaveAgent}
                                        disabled={busyAction === "save_agent"}
                                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
                                    >
                                        Enregistrer la configuration de l&apos;agent
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* =========================================================
                    3. CENTRE DE CONTRÔLE & LOGS D'EXÉCUTION
                ========================================================= */}
                {subTab === "logs" && (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white">
                                Journaux d&apos;Exécution, Preuves &amp; Coûts par Mission
                            </h3>
                            <span className="text-xs text-slate-400">
                                Traçabilité complète Cloud Vercel + Worker PC Local
                            </span>
                        </div>

                        {(overview?.recentRuns || []).length === 0 ? (
                            <div className="p-8 text-center text-xs text-slate-400">
                                Aucune exécution enregistrée pour le moment.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-800">
                                {(overview?.recentRuns || []).map((r: any) => (
                                    <div
                                        key={r.id}
                                        className="p-3.5 text-xs flex flex-wrap items-center justify-between gap-3"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <Badge
                                                    className={`text-[10px] ${
                                                        r.status === "SUCCEEDED"
                                                            ? "bg-emerald-500/20 text-emerald-300"
                                                            : "bg-red-500/20 text-red-300"
                                                    }`}
                                                >
                                                    {r.status}
                                                </Badge>
                                                <span className="font-bold text-white">{r.agent?.name}</span>
                                                <span className="text-slate-400">• {r.missionSummary}</span>
                                            </div>
                                            {r.justificationFr && (
                                                <div className="text-[11px] text-slate-400">
                                                    Justification : {r.justificationFr}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-3 font-mono text-[11px] text-slate-300">
                                            <span className="flex items-center gap-1 text-slate-400">
                                                {r.executedOn === "LOCAL_PC" ? (
                                                    <>
                                                        <Laptop className="h-3.5 w-3.5 text-emerald-400" /> PC Local
                                                    </>
                                                ) : (
                                                    <>
                                                        <Cloud className="h-3.5 w-3.5 text-sky-400" /> Cloud
                                                    </>
                                                )}
                                            </span>
                                            <span>{r.durationMs} ms</span>
                                            <span className="text-emerald-400 font-bold">
                                                {(r.costEur || 0).toFixed(4)} €
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* =========================================================
                    4. CENTRE DE VALIDATION BILINGUE (ORIGINAL + MIROIR FR)
                ========================================================= */}
                {subTab === "validation" && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                {["PENDING", "SENT", "APPROVED", "REJECTED", "ALL"].map((st) => (
                                    <button
                                        key={st}
                                        onClick={() => setDraftStatusFilter(st)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                            draftStatusFilter === st
                                                ? "bg-amber-500 text-slate-950"
                                                : "bg-slate-900 text-slate-400 border border-slate-800"
                                        }`}
                                    >
                                        {st === "PENDING"
                                            ? "⏳ En attente de validation"
                                            : st === "SENT"
                                              ? "✅ Emails Envoyés"
                                              : st === "APPROVED"
                                                ? "📞 Scripts Validés"
                                                : st === "REJECTED"
                                                  ? "❌ Refusés"
                                                  : "Tous"}
                                    </button>
                                ))}
                            </div>
                            <span className="text-xs text-slate-400">
                                Aucun email ne part sans votre clic explicite sur « Approuver &amp; Envoyer ».
                            </span>
                        </div>

                        {drafts.length === 0 ? (
                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center text-xs text-slate-400">
                                Aucun brouillon dans cet état. Lancez une vague depuis l&apos;onglet 1 pour voir apparaître les propositions côte à côte avec leurs preuves vérifiées.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {drafts.map((d) => {
                                    const comp = d.prospect?.company || {};
                                    const edit = editingDrafts[d.id] || {
                                        subject: d.subjectOriginal || "",
                                        body: d.bodyOriginal || "",
                                        instruction: "",
                                    };
                                    const evidences = Array.isArray(d.evidencesCited) ? d.evidencesCited : [];

                                    return (
                                        <div
                                            key={d.id}
                                            className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
                                        >
                                            {/* Header Prospect + Supervisor Score */}
                                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="font-bold text-sm text-white">
                                                            {comp.name}
                                                        </span>
                                                        {comp.city && (
                                                            <span className="text-xs text-slate-400">
                                                                ({comp.city}, {d.countryCode})
                                                            </span>
                                                        )}
                                                        <Badge className="bg-blue-500/20 text-blue-300 text-[10px]">
                                                            {d.channel} • {d.targetLanguage?.toUpperCase()}
                                                        </Badge>
                                                        {comp.hasFacebookOnly && (
                                                            <Badge className="bg-sky-500/20 text-sky-300 text-[10px]">
                                                                📱 Page Facebook Clim (Sans site web)
                                                            </Badge>
                                                        )}
                                                        <Badge className="bg-emerald-500/15 text-emerald-300 text-[10px]">
                                                            Score Superviseur : {d.supervisorScore}/100
                                                        </Badge>
                                                    </div>
                                                    <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                                                        <span>
                                                            Destinataire :{" "}
                                                            <strong className="text-slate-200">
                                                                {comp.email || comp.phone || "Approche Réseaux / Téléphone"}
                                                            </strong>
                                                        </span>
                                                        <span>• Dirigeant : {comp.managerName || "Non renseigné"}</span>
                                                        {comp.websiteUrl && (
                                                            <a
                                                                href={comp.websiteUrl}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-sky-400 hover:underline"
                                                            >
                                                                🌐 Site Web ↗
                                                            </a>
                                                        )}
                                                        {comp.facebookPageUrl && (
                                                            <a
                                                                href={comp.facebookPageUrl}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-blue-400 hover:underline"
                                                            >
                                                                📱 Facebook Pro ↗
                                                            </a>
                                                        )}
                                                        {comp.linkedinUrl && (
                                                            <a
                                                                href={comp.linkedinUrl}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-indigo-400 hover:underline"
                                                            >
                                                                💼 LinkedIn ↗
                                                            </a>
                                                        )}
                                                        {d.videoUrlIncluded && (
                                                            <a
                                                                href={d.videoUrlIncluded}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-amber-400 hover:underline inline-flex items-center gap-1"
                                                            >
                                                                <Video className="h-3 w-3" /> Aperçu vidéo
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>

                                                <Badge className="bg-slate-800 text-slate-300 text-xs">
                                                    {d.humanStatus}
                                                </Badge>
                                            </div>

                                            {/* Verified Evidences Pills */}
                                            {evidences.length > 0 && (
                                                <div className="flex flex-wrap gap-2">
                                                    {evidences.map((ev: any, idx: number) => (
                                                        <a
                                                            key={idx}
                                                            href={ev.sourceUrl || "#"}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-[11px] bg-slate-950 border border-slate-800 hover:border-slate-600 rounded-lg px-2.5 py-1 text-slate-300 inline-flex items-center gap-1.5"
                                                        >
                                                            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                                                            <strong>{ev.label} :</strong> {ev.value}
                                                            <ExternalLink className="h-2.5 w-2.5 text-slate-500" />
                                                        </a>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Side-by-Side Original + French Mirror */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2">
                                                    <div className="text-[11px] font-bold text-sky-400 uppercase">
                                                        ✉️ Message Original ({d.targetLanguage?.toUpperCase()}) — Modifiable avant envoi
                                                    </div>
                                                    <input
                                                        type="text"
                                                        value={edit.subject}
                                                        onChange={(e) =>
                                                            setEditingDrafts({
                                                                ...editingDrafts,
                                                                [d.id]: { ...edit, subject: e.target.value },
                                                            })
                                                        }
                                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white"
                                                        placeholder="Objet de l'email"
                                                    />
                                                    <textarea
                                                        rows={6}
                                                        value={edit.body}
                                                        onChange={(e) =>
                                                            setEditingDrafts({
                                                                ...editingDrafts,
                                                                [d.id]: { ...edit, body: e.target.value },
                                                            })
                                                        }
                                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 leading-relaxed"
                                                    />
                                                </div>

                                                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-2">
                                                    <div className="text-[11px] font-bold text-amber-400 uppercase">
                                                        🇫🇷 Traduction Française Miroir &amp; Avis du Superviseur
                                                    </div>
                                                    <div className="text-xs font-semibold text-slate-200 bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-slate-800">
                                                        {d.subjectFrenchMirror || d.subjectOriginal}
                                                    </div>
                                                    <div className="text-xs text-slate-300 whitespace-pre-wrap bg-slate-900/70 p-2.5 rounded-lg border border-slate-800 leading-relaxed">
                                                        {d.bodyFrenchMirror}
                                                    </div>
                                                    {d.supervisorFeedbackFr && (
                                                        <div className="text-[11px] text-emerald-300/90 bg-emerald-950/30 border border-emerald-900/50 rounded-lg p-2">
                                                            🛡️ Superviseur : {d.supervisorFeedbackFr}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Action Bar */}
                                            {d.humanStatus === "PENDING" && (
                                                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                                                    <div className="flex items-center gap-2 flex-1 min-w-[260px]">
                                                        <input
                                                            type="text"
                                                            value={edit.instruction}
                                                            onChange={(e) =>
                                                                setEditingDrafts({
                                                                    ...editingDrafts,
                                                                    [d.id]: { ...edit, instruction: e.target.value },
                                                                })
                                                            }
                                                            placeholder="Consigne IA (ex: Insiste sur 0% commission et le gainable Daikin)..."
                                                            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200"
                                                        />
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={busyAction === `draft_regenerate_${d.id}`}
                                                            onClick={() => handleDraftAction(d, "regenerate")}
                                                            className="bg-slate-900 border-slate-700 text-amber-300 hover:bg-slate-800 text-xs"
                                                        >
                                                            <Sparkles className="h-3.5 w-3.5 mr-1" />
                                                            Régénérer
                                                        </Button>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => handleDraftAction(d, "reject")}
                                                            className="bg-red-950/40 border-red-900 text-red-300 hover:bg-red-900/60 text-xs"
                                                        >
                                                            <XCircle className="h-3.5 w-3.5 mr-1" /> Refuser
                                                        </Button>

                                                        <Button
                                                            size="sm"
                                                            disabled={
                                                                busyAction === `draft_approve_and_send_${d.id}` ||
                                                                gc?.emergencyKillSwitch
                                                            }
                                                            onClick={() => handleDraftAction(d, "approve_and_send")}
                                                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                                                        >
                                                            <Send className="h-3.5 w-3.5 mr-1.5" />
                                                            {d.channel === "EMAIL" && comp.email
                                                                ? "Approuver & Envoyer l'Email"
                                                                : "Valider le Script Commercial"}
                                                        </Button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* =========================================================
                    5. CRM UNIFIÉ, PAGES FACEBOOK CLIM, MARQUES & LISTE NOIRE
                ========================================================= */}
                {subTab === "crm" && (
                    <div className="space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                                {[
                                    { id: "ALL", label: "Tous les prospects IA" },
                                    { id: "FACEBOOK_ONLY", label: "📱 Pages Facebook Clim" },
                                    { id: "LINKEDIN", label: "💼 Dirigeants & Pages LinkedIn" },
                                    { id: "VIDEO_WATCHED", label: "🔥 Vidéo cliquée / Chauds" },
                                ].map((f) => (
                                    <button
                                        key={f.id}
                                        onClick={() => setCrmFilter(f.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                            crmFilter === f.id
                                                ? "bg-blue-600 text-white"
                                                : "bg-slate-900 text-slate-400 border border-slate-800"
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>

                            <Button
                                size="sm"
                                variant="outline"
                                onClick={exportProspectsCsv}
                                className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800 text-xs"
                            >
                                <Download className="h-3.5 w-3.5 mr-1.5" /> Exporter CSV
                            </Button>
                        </div>

                        {/* Prospects Table */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                                    <tr>
                                        <th className="p-3">Entreprise &amp; Dirigeant</th>
                                        <th className="p-3">Ville / Pays</th>
                                        <th className="p-3">Coordonnées &amp; Web / FB</th>
                                        <th className="p-3">Score &amp; Signaux</th>
                                        <th className="p-3">Transfert Commercial Humain</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {crmProspects.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="p-8 text-center text-slate-400">
                                                Aucun prospect dans ce filtre.
                                            </td>
                                        </tr>
                                    ) : (
                                        crmProspects.map((p) => {
                                            const c = p.company || {};
                                            return (
                                                <tr key={p.id} className="hover:bg-slate-950/40">
                                                    <td className="p-3">
                                                        <div className="font-bold text-white">{c.name}</div>
                                                        <div className="text-[11px] text-slate-400">
                                                            {c.managerName || "Dirigeant non détecté"}{" "}
                                                            {c.sirenOrRegNum ? `• SIREN ${c.sirenOrRegNum}` : ""}
                                                        </div>
                                                    </td>
                                                    <td className="p-3 text-slate-300">
                                                        {c.city || "—"} ({c.countryCode})
                                                    </td>
                                                    <td className="p-3 space-y-0.5">
                                                        {c.email && <div className="text-slate-200">{c.email}</div>}
                                                        {c.phone && <div className="text-slate-400">{c.phone}</div>}
                                                        <div className="flex flex-wrap gap-2 mt-1">
                                                            {c.websiteUrl && (
                                                                <a
                                                                    href={c.websiteUrl}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="text-sky-400 hover:underline"
                                                                >
                                                                    🌐 Site ↗
                                                                </a>
                                                            )}
                                                            {c.facebookPageUrl && (
                                                                <a
                                                                    href={c.facebookPageUrl}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="text-blue-400 hover:underline"
                                                                >
                                                                    📱 Facebook ↗
                                                                </a>
                                                            )}
                                                            {c.linkedinUrl && (
                                                                <a
                                                                    href={c.linkedinUrl}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="text-indigo-400 hover:underline"
                                                                >
                                                                    💼 LinkedIn ↗
                                                                </a>
                                                            )}
                                                            <a
                                                                href={`https://www.google.com/maps/search/${encodeURIComponent(
                                                                    `${c.name || ""} ${c.city || ""}`
                                                                )}`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-emerald-400 hover:underline"
                                                            >
                                                                📍 Maps ↗
                                                            </a>
                                                        </div>
                                                    </td>
                                                    <td className="p-3">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <Badge className="bg-slate-800 text-white">
                                                                {p.icpScore}/100
                                                            </Badge>
                                                            <Badge className="bg-blue-500/20 text-blue-300">
                                                                {p.stage}
                                                            </Badge>
                                                            {c.videoClickCount > 0 && (
                                                                <Badge className="bg-orange-500/20 text-orange-300">
                                                                    🔥 Vidéo vue ({c.videoClickCount}x)
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="p-3">
                                                        {p.stage === "TRANSFERRED_TO_REP" ? (
                                                            <Badge className="bg-emerald-500/20 text-emerald-300">
                                                                ✅ Transféré au commercial
                                                            </Badge>
                                                        ) : (
                                                            <div className="flex items-center gap-1.5">
                                                                <select
                                                                    value={
                                                                        transferRepMap[p.id] ||
                                                                        overview?.commercials?.[0]?.id ||
                                                                        ""
                                                                    }
                                                                    onChange={(e) =>
                                                                        setTransferRepMap({
                                                                            ...transferRepMap,
                                                                            [p.id]: e.target.value,
                                                                        })
                                                                    }
                                                                    className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200"
                                                                >
                                                                    {(overview?.commercials || []).map((rep: any) => (
                                                                        <option key={rep.id} value={rep.id}>
                                                                            {rep.label}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => handleTransferToCommercial(p.id)}
                                                                    disabled={busyAction === `transfer_${p.id}`}
                                                                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] h-7 px-2.5"
                                                                >
                                                                    <UserPlus className="h-3 w-3 mr-1" /> Transférer
                                                                </Button>
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Blacklist / Suppression Manager */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                                <Ban className="h-4 w-4 text-red-400" />
                                Liste Noire Globale Inter-Marques (en plus de vos abonnés Expert &amp; prospects commerciaux déjà protégés automatiquement)
                            </h4>
                            <form onSubmit={handleAddSuppression} className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
                                <input
                                    type="text"
                                    placeholder="Email à exclure"
                                    value={newSuppression.email}
                                    onChange={(e) => setNewSuppression({ ...newSuppression, email: e.target.value })}
                                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                                />
                                <input
                                    type="text"
                                    placeholder="Domaine (ex: concurrent.fr)"
                                    value={newSuppression.domain}
                                    onChange={(e) => setNewSuppression({ ...newSuppression, domain: e.target.value })}
                                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                                />
                                <input
                                    type="text"
                                    placeholder="SIREN"
                                    value={newSuppression.siren}
                                    onChange={(e) => setNewSuppression({ ...newSuppression, siren: e.target.value })}
                                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                                />
                                <input
                                    type="text"
                                    placeholder="Motif"
                                    value={newSuppression.reason}
                                    onChange={(e) => setNewSuppression({ ...newSuppression, reason: e.target.value })}
                                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                                />
                                <Button type="submit" className="bg-red-700 hover:bg-red-600 text-white text-xs">
                                    Bloquer ce contact
                                </Button>
                            </form>
                        </div>
                    </div>
                )}

                {/* =========================================================
                    6. CENTRE DE COMMUNICATION & REPRISE EN MAIN HUMAINE
                ========================================================= */}
                {subTab === "comms" && (
                    <div className="space-y-4">
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                            <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                                <MessageSquare className="h-4 w-4 text-sky-400" />
                                Historique des Conversations &amp; Reprise en Main Humaine
                            </h3>
                            <p className="text-xs text-slate-400 mb-4">
                                Dès que vous cliquez sur « Reprendre la main », tous les agents de relance s&apos;arrêtent sur ce prospect.
                            </p>

                            {crmProspects.filter((p) => p.messages?.length > 0).length === 0 ? (
                                <div className="text-center py-8 text-xs text-slate-400">
                                    Aucun message envoyé ou reçu pour le moment.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {crmProspects
                                        .filter((p) => p.messages?.length > 0)
                                        .map((p) => (
                                            <div
                                                key={p.id}
                                                className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <span className="font-bold text-sm text-white">
                                                            {p.company?.name}
                                                        </span>{" "}
                                                        <span className="text-xs text-slate-400">
                                                            ({p.company?.email})
                                                        </span>
                                                    </div>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => handleToggleTakeover(p.id, !p.humanTakeover)}
                                                        className={`text-xs ${
                                                            p.humanTakeover
                                                                ? "bg-amber-500/20 border-amber-500 text-amber-300"
                                                                : "bg-slate-900 border-slate-700 text-slate-200"
                                                        }`}
                                                    >
                                                        {p.humanTakeover
                                                            ? "🙋‍♂️ Main reprise par l'humain (Cliquer pour rendre à l'IA)"
                                                            : "🙋‍♂️ Reprendre la main manuellement"}
                                                    </Button>
                                                </div>

                                                <div className="space-y-2">
                                                    {p.messages.map((m: any) => (
                                                        <div
                                                            key={m.id}
                                                            className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs"
                                                        >
                                                            <div className="text-[10px] text-slate-400 mb-1">
                                                                {m.direction === "OUTBOUND" ? "📤 Envoyé" : "📥 Reçu"} •{" "}
                                                                {new Date(m.createdAt).toLocaleString("fr-FR")} •{" "}
                                                                <strong>{m.subject}</strong>
                                                            </div>
                                                            <div className="text-slate-200 whitespace-pre-wrap">
                                                                {m.bodyOriginal}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
