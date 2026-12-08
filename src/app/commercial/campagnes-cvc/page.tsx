"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    Flame,
    Mail,
    Phone,
    MousePointerClick,
    ExternalLink,
    RefreshCw,
    Eye,
    Search,
    CheckCircle2,
    Lock,
    ArrowUpRight,
    FileText,
    Globe,
    Star,
    PlayCircle,
    Calendar,
    X,
    Upload,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface HotCvcCompany {
    key: string;
    companyId: string | null;
    name: string;
    managerName: string | null;
    sector: string | null;
    email: string | null;
    phone: string | null;
    city: string | null;
    postalCode: string | null;
    countryCode: string;
    websiteUrl: string | null;
    googleRating: number | null;
    googleReviewsCount: number;
    installedBrands: string[];
    clicksCount: number;
    lastClickedAt: string | null;
    lastCampaign: string;
    lastButton: string;
    lastTargetKey: string;
    crmStatus: "MY_PROSPECT" | "LOCKED_OTHER" | "AVAILABLE";
    prospectId: string | null;
    prospectStage: string | null;
    lockedByName: string | null;
}

interface CvcCampaignItem {
    id: string;
    mCampaignId: string;
    title: string;
    subject: string;
    scheduledLabelFr: string;
    status: "SENT" | "SCHEDULED";
    statusLabelFr: string;
    recipientCount: number;
    sentCount: number;
    humanClicks: number;
    uniqueClickers: number;
    ctrPercent: number;
    videoClicks: number;
    demoClicks: number;
    inscriptionClicks: number;
    labelClicks: number;
}

const COUNTRY_FLAGS: Record<string, string> = {
    FR: "🇫🇷",
    CH: "🇨🇭",
    BE: "🇧🇪",
    CA: "🇨🇦",
};

const TARGET_LABELS: Record<string, { label: string; color: string }> = {
    demo: { label: "Demande Démo / RDV", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    inscription: { label: "Page Inscription", color: "bg-amber-50 text-amber-800 border-amber-200" },
    pourquoi: { label: "Vidéo Pourquoi Gainable", color: "bg-sky-50 text-sky-700 border-sky-200" },
    labels: { label: "Label Expert Vérifié", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
    accueil: { label: "Accueil Gainable.fr", color: "bg-slate-100 text-slate-700 border-slate-200" },
};

export default function CommercialCvcCampaignsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [deniedMessage, setDeniedMessage] = useState<string | null>(null);
    const [isAdmin, setIsAdmin] = useState(false);

    const [summary, setSummary] = useState<any>(null);
    const [campaigns, setCampaigns] = useState<CvcCampaignItem[]>([]);
    const [hotCompanies, setHotCompanies] = useState<HotCvcCompany[]>([]);

    const [activeTab, setActiveTab] = useState<"hot_clickers" | "campaigns">("hot_clickers");
    const [searchQuery, setSearchQuery] = useState("");
    const [countryFilter, setCountryFilter] = useState("ALL");
    const [onlyAvailable, setOnlyAvailable] = useState(false);

    // Email HTML Preview Modal
    const [previewModal, setPreviewModal] = useState<{
        title: string;
        subject: string;
        html: string;
    } | null>(null);
    const [loadingPreview, setLoadingPreview] = useState(false);

    // 2-Step Prospection -> Attribution Modal (opening NEVER attributes the fiche!)
    const [claimingCompany, setClaimingCompany] = useState<HotCvcCompany | null>(null);
    const [claimContactName, setClaimContactName] = useState("");
    const [claimPhone, setClaimPhone] = useState("");
    const [callOutcome, setCallOutcome] = useState<
        "" | "NO_ANSWER" | "REFUSED" | "VOICEMAIL" | "RDV_BOOKED" | "READY_CLOSING"
    >("");
    const [claimDateRdv, setClaimDateRdv] = useState("");
    const [claimHeureRdv, setClaimHeureRdv] = useState("");
    const [claimNotes, setClaimNotes] = useState("");
    const [confirmedRealCall, setConfirmedRealCall] = useState(false);
    const [submittingClaim, setSubmittingClaim] = useState(false);
    const [claimError, setClaimError] = useState("");

    // Admin CSV/Paste Sync Modal (for pasting clicker emails from mCampaign if needed)
    const [showSyncModal, setShowSyncModal] = useState(false);
    const [syncCampaignCode, setSyncCampaignCode] = useState("cvc_1_video_pourquoi");
    const [syncRawText, setSyncRawText] = useState("");
    const [syncing, setSyncing] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/commercial/cvc-campaigns");
            if (res.status === 403) {
                const d = await res.json().catch(() => ({}));
                setDeniedMessage(
                    d.message ||
                        "Accès restreint : l'administrateur doit activer cette option sur votre profil commercial."
                );
                return;
            }
            if (res.ok) {
                const data = await res.json();
                setDeniedMessage(null);
                setIsAdmin(Boolean(data.isAdmin));
                setSummary(data.summary);
                setCampaigns(data.campaigns || []);
                setHotCompanies(data.hotCvcCompanies || []);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const timer = setInterval(fetchData, 25000);
        return () => clearInterval(timer);
    }, []);

    const handleOpenPreview = async (campaignId: string) => {
        setLoadingPreview(true);
        try {
            const res = await fetch(
                `/api/commercial/cvc-campaigns?previewId=${encodeURIComponent(campaignId)}`
            );
            if (res.ok) {
                const d = await res.json();
                setPreviewModal({
                    title: d.title,
                    subject: d.subject,
                    html: d.html,
                });
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingPreview(false);
        }
    };

    const openClaimModal = (c: HotCvcCompany) => {
        if (c.crmStatus === "MY_PROSPECT" && c.prospectId) {
            router.push(`/commercial/prospects/${c.prospectId}`);
            return;
        }
        // Step 1: Open in pure read-only Prospection mode (does NOT lock or attribute the fiche!)
        setClaimingCompany(c);
        setClaimContactName(c.managerName || "");
        setClaimPhone(c.phone || "");
        setCallOutcome("");
        setClaimDateRdv("");
        setClaimHeureRdv("");
        setClaimNotes("");
        setConfirmedRealCall(false);
        setClaimError("");
    };

    const handleCreateAndOpenFiche = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!claimingCompany) return;
        setClaimError("");

        if (!callOutcome || callOutcome === "NO_ANSWER" || callOutcome === "REFUSED") {
            setClaimError(
                "Étape de prospection obligatoire : une fiche ne peut être attribuée que si vous avez réellement eu un contact téléphonique (message vocal laissé, RDV fixé ou accord verbal). Sans contact ou en cas de refus, fermez simplement la fenêtre pour laisser la fiche libre."
            );
            return;
        }

        if (!confirmedRealCall) {
            setClaimError(
                "Veuillez cocher la case confirmant que vous avez bien appelé l'entreprise par téléphone avant de vous attribuer la fiche."
            );
            return;
        }

        if (claimNotes.trim().length < 8) {
            setClaimError(
                "Veuillez saisir un court compte-rendu réel de votre appel (minimum 8 caractères) avant l'attribution."
            );
            return;
        }

        if (callOutcome === "RDV_BOOKED" && (!claimDateRdv || !claimHeureRdv)) {
            setClaimError("Veuillez renseigner la date et l'heure du RDV / rappel convenu avec le prospect.");
            return;
        }

        const computedStatus: "INTERESSE" | "CONTACTE" =
            callOutcome === "VOICEMAIL" ? "CONTACTE" : "INTERESSE";
        const outcomeLabel =
            callOutcome === "VOICEMAIL"
                ? "[🎙️ Message vocal personnalisé laissé]"
                : callOutcome === "RDV_BOOKED"
                  ? "[📅 Échange dirigeant — RDV Démo / Rappel fixé]"
                  : "[🔥 Échange dirigeant — Prêt pour closing / lien Stripe]";

        const fullComment = `${outcomeLabel} Campagne ${claimingCompany.lastCampaign} (clic: ${claimingCompany.lastTargetKey}) — Notes : ${claimNotes.trim()}`;

        setSubmittingClaim(true);

        try {
            const res = await fetch("/api/commercial/prospects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nomEntreprise: claimingCompany.name,
                    nomContact: claimContactName.trim() || claimingCompany.managerName || "Direction",
                    prenomContact: "",
                    email: claimingCompany.email || "",
                    telephone: claimPhone.trim() || claimingCompany.phone || "",
                    adresse: [claimingCompany.postalCode, claimingCompany.city, claimingCompany.countryCode]
                        .filter(Boolean)
                        .join(" "),
                    siteWeb: claimingCompany.websiteUrl || "",
                    status: computedStatus,
                    commentaire: fullComment,
                    dateRdv: claimDateRdv || null,
                    heureRdv: claimHeureRdv || null,
                    noteRdv: claimNotes.trim(),
                }),
            });
            const data = await res.json();
            if (res.ok && data.prospect?.id) {
                router.push(`/commercial/prospects/${data.prospect.id}`);
            } else {
                setClaimError(data.message || "Impossible d'attribuer la fiche prospect.");
            }
        } catch {
            setClaimError("Erreur réseau lors de l'attribution de la fiche.");
        } finally {
            setSubmittingClaim(false);
        }
    };

    const handleAdminSyncEmails = async () => {
        const matches = syncRawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,12}/g) || [];
        const unique = Array.from(new Set(matches.map((m) => m.toLowerCase())));
        if (unique.length === 0) {
            alert("Aucune adresse email détectée dans le texte collé.");
            return;
        }
        setSyncing(true);
        try {
            const res = await fetch("/api/commercial/cvc-campaigns", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    campaign: syncCampaignCode,
                    clickers: unique.map((email) => ({ email })),
                }),
            });
            const d = await res.json();
            if (res.ok) {
                setShowSyncModal(false);
                setSyncRawText("");
                await fetchData();
                alert(
                    `Synchronisation réussie : ${unique.length} cliqueurs traités (${d.matchedCompanies} fiches entreprises CVC reliées avec téléphone).`
                );
            } else {
                alert(d.message || "Erreur synchronisation");
            }
        } finally {
            setSyncing(false);
        }
    };

    if (deniedMessage) {
        return (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-xl mx-auto mt-12 shadow-sm">
                <Lock className="h-12 w-12 text-amber-500 mx-auto mb-4" />
                <h1 className="text-xl font-bold text-slate-900 mb-2">
                    Accès Campagnes &amp; Clics CVC verrouillé
                </h1>
                <p className="text-sm text-slate-600 mb-6">{deniedMessage}</p>
                <Button asChild variant="outline">
                    <Link href="/commercial">Retour au Dashboard Commercial</Link>
                </Button>
            </div>
        );
    }

    const filteredHot = hotCompanies.filter((c) => {
        if (countryFilter !== "ALL" && c.countryCode !== countryFilter) return false;
        if (onlyAvailable && c.crmStatus === "LOCKED_OTHER") return false;
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const hay = `${c.name} ${c.city || ""} ${c.postalCode || ""} ${c.email || ""} ${c.phone || ""}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    return (
        <div className="space-y-6">
            {/* HEADER */}
            <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-1">
                        Prospection à chaud • Entreprises CVC (FR / CH / BE)
                    </p>
                    <h1 className="text-2xl font-bold text-[#1F2D3D] tracking-tight">
                        Campagnes Emails CVC &amp; Entreprises Cliqueuses
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl">
                        Consultez les emails envoyés aux installateurs CVC, le taux de clic en direct, et appelez en priorité les sociétés qui ont cliqué pour ouvrir leur fiche et clôturer la vente.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {isAdmin && (
                        <Button
                            size="sm"
                            onClick={() => setShowSyncModal(true)}
                            className="bg-[#1F2D3D] hover:bg-[#162230] text-white font-semibold text-xs"
                        >
                            <Upload className="h-3.5 w-3.5 mr-1.5" />
                            Importer cliqueurs mCampaign
                        </Button>
                    )}
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={fetchData}
                        className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
                        Actualiser
                    </Button>
                </div>
            </div>

            {/* KPI CARDS (CVC UNIQUEMENT) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200/80 border-l-4 border-l-[#D59B2B] rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                        <span>Sociétés CVC Identifiées</span>
                        <Flame className="h-4 w-4 text-[#D59B2B]" />
                    </div>
                    <div className="text-3xl font-bold text-[#1F2D3D] mt-2 font-mono">
                        {summary?.identifiedHotCompaniesCount || 0}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        Prêtes à appeler à chaud avec fiche directe
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                        <span>Taux de Clic CVC (CTR)</span>
                        <MousePointerClick className="h-4 w-4 text-slate-400" />
                    </div>
                    <div className="text-3xl font-bold text-[#1F2D3D] mt-2 font-mono">
                        {summary?.globalCtrPercent ?? 0}%
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        <strong>{summary?.totalUniqueClickers || 0}</strong> cliqueurs uniques (
                        {summary?.totalHumanClicks || 0} clics humains)
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                        <span>Vidéo &amp; RDV Démo</span>
                        <PlayCircle className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="text-3xl font-bold text-emerald-700 mt-2 font-mono">
                        {(summary?.totalVideoClicks || 0) + (summary?.totalDemoClicks || 0)}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        {summary?.totalVideoClicks || 0} Vidéo •{" "}
                        <strong>{summary?.totalDemoClicks || 0} Démo</strong> •{" "}
                        {summary?.totalInscriptionClicks || 0} Inscription
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                        <span>Emails CVC Envoyés</span>
                        <Mail className="h-4 w-4 text-slate-400" />
                    </div>
                    <div className="text-3xl font-bold text-[#1F2D3D] mt-2 font-mono">
                        {(summary?.totalSentSoFar || 0).toLocaleString("fr-FR")}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        sur {(summary?.totalScheduledEmails || 35695).toLocaleString("fr-FR")} programmés cette semaine
                    </div>
                </div>
            </div>

            {/* TABS */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                <button
                    type="button"
                    onClick={() => setActiveTab("hot_clickers")}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                        activeTab === "hot_clickers"
                            ? "bg-[#1F2D3D] text-white shadow-xs"
                            : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#1F2D3D]"
                    }`}
                >
                    <Flame className={`h-4 w-4 ${activeTab === "hot_clickers" ? "text-[#D59B2B]" : "text-slate-400"}`} />
                    1. Sociétés CVC qui ont cliqué ({hotCompanies.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("campaigns")}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                        activeTab === "campaigns"
                            ? "bg-[#1F2D3D] text-white shadow-xs"
                            : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#1F2D3D]"
                    }`}
                >
                    <Mail className={`h-4 w-4 ${activeTab === "campaigns" ? "text-[#D59B2B]" : "text-slate-400"}`} />
                    2. Emails des Campagnes CVC &amp; Taux de Clic ({campaigns.length})
                </button>
            </div>

            {/* TAB 1: HOT CVC COMPANIES TO CALL & CLOSE */}
            {activeTab === "hot_clickers" && (
                <div className="bg-white text-slate-900 border border-slate-200/80 rounded-xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                        <div>
                            <h2 className="text-base sm:text-lg font-bold text-[#1F2D3D] flex items-center gap-2">
                                <Flame className="h-4 w-4 text-[#D59B2B]" />
                                Entreprises CVC ayant cliqué (Appels prioritaires à chaud)
                            </h2>
                            <p className="text-xs text-slate-500 mt-1">
                                <strong className="text-slate-700">Étape 1 :</strong> Cliquez sur <strong className="text-slate-700">« Prospecter la société »</strong> pour voir ses infos et l&apos;appeler <em>(l&apos;ouverture n&apos;attribue pas la fiche)</em> • <strong className="text-slate-700">Étape 2 :</strong> Validez le compte-rendu de votre appel pour vous attribuer la fiche (40j).
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <div className="relative">
                                <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
                                <Input
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Société, ville, tél, email..."
                                    className="pl-8 h-9 w-52 bg-white border-slate-300 text-slate-900 text-xs"
                                />
                            </div>
                            <select
                                value={countryFilter}
                                onChange={(e) => setCountryFilter(e.target.value)}
                                className="h-9 px-3 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700"
                            >
                                <option value="ALL">FR + CH + BE</option>
                                <option value="FR">France</option>
                                <option value="CH">Suisse</option>
                                <option value="BE">Belgique</option>
                            </select>
                            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer bg-slate-50 border border-slate-200 rounded-md px-3 h-9 hover:bg-slate-100/70 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={onlyAvailable}
                                    onChange={(e) => setOnlyAvailable(e.target.checked)}
                                    className="accent-[#1F2D3D]"
                                />
                                <span>Libres uniquement</span>
                            </label>
                        </div>
                    </div>

                    {filteredHot.length === 0 ? (
                        <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-8 text-center text-xs sm:text-sm text-slate-500">
                            Aucune société CVC ne correspond au filtre actuel.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50/80 text-slate-500 border-y border-slate-200/80 uppercase text-[11px] font-semibold">
                                    <tr>
                                        <th className="py-3 px-3">Entreprise CVC</th>
                                        <th className="py-3 px-3">Téléphone Direct &amp; Email</th>
                                        <th className="py-3 px-3">Ville / Pays</th>
                                        <th className="py-3 px-3">Intérêt / Lien Cliqué</th>
                                        <th className="py-3 px-3 text-center">Clics</th>
                                        <th className="py-3 px-3 text-right">Action Fiche &amp; Closing</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredHot.map((c) => {
                                        const tInfo = TARGET_LABELS[c.lastTargetKey] || {
                                            label: c.lastButton.replace(/_/g, " "),
                                            color: "bg-slate-100 text-slate-700 border-slate-200",
                                        };
                                        return (
                                            <tr key={c.key} className="hover:bg-slate-50/80 transition-colors">
                                                <td className="py-3.5 px-3">
                                                    <div className="font-semibold text-[#1F2D3D] text-sm flex items-center gap-1.5">
                                                        <span>{c.name}</span>
                                                        {c.websiteUrl && (
                                                            <a
                                                                href={
                                                                    c.websiteUrl.startsWith("http")
                                                                        ? c.websiteUrl
                                                                        : `https://${c.websiteUrl}`
                                                                }
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-slate-400 hover:text-[#D59B2B] transition-colors"
                                                                title="Ouvrir le site web de l'entreprise"
                                                            >
                                                                <Globe className="h-3.5 w-3.5" />
                                                            </a>
                                                        )}
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                                                        {c.managerName && (
                                                            <span className="text-slate-700 font-medium">
                                                                {c.managerName}
                                                            </span>
                                                        )}
                                                        {c.googleRating && (
                                                            <span className="inline-flex items-center gap-0.5 text-amber-600 font-medium">
                                                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />{" "}
                                                                {c.googleRating} ({c.googleReviewsCount})
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-3">
                                                    {c.phone ? (
                                                        <a
                                                            href={`tel:${c.phone}`}
                                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200/80 text-[#1F2D3D] font-semibold text-xs hover:border-[#D59B2B] hover:bg-amber-50/60 transition-colors"
                                                        >
                                                            <Phone className="h-3 w-3 text-[#D59B2B]" />
                                                            {c.phone}
                                                        </a>
                                                    ) : (
                                                        <span className="text-slate-400 italic">
                                                            Tél non renseigné
                                                        </span>
                                                    )}
                                                    {c.email && (
                                                        <div className="text-[11px] text-slate-500 mt-1 font-mono">
                                                            {c.email}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-3 text-slate-700">
                                                    <div className="font-medium">
                                                        <span className="text-[11px] font-semibold text-slate-400 mr-1">{c.countryCode}</span>
                                                        {c.city || "—"}
                                                    </div>
                                                    {c.postalCode && (
                                                        <div className="text-[11px] text-slate-400">
                                                            {c.postalCode}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-3">
                                                    <span
                                                        className={`inline-block px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${tInfo.color}`}
                                                    >
                                                        {tInfo.label}
                                                    </span>
                                                    <div className="text-[11px] text-slate-400 mt-1">
                                                        {c.lastClickedAt
                                                            ? new Date(c.lastClickedAt).toLocaleString(
                                                                  "fr-FR",
                                                                  {
                                                                      day: "2-digit",
                                                                      month: "2-digit",
                                                                      hour: "2-digit",
                                                                      minute: "2-digit",
                                                                  }
                                                              )
                                                            : "Aujourd'hui"}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-3 text-center">
                                                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-[#1F2D3D] font-bold text-xs border border-slate-200">
                                                        {c.clicksCount}
                                                    </span>
                                                </td>

                                                <td className="py-3.5 px-3 text-right">
                                                    {c.crmStatus === "MY_PROSPECT" && c.prospectId ? (
                                                        <Button
                                                            size="sm"
                                                            onClick={() =>
                                                                router.push(
                                                                    `/commercial/prospects/${c.prospectId}`
                                                                )
                                                            }
                                                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs"
                                                        >
                                                            <FileText className="h-3.5 w-3.5 mr-1.5" />
                                                            Ouvrir la fiche
                                                            <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                                                        </Button>
                                                    ) : c.crmStatus === "LOCKED_OTHER" ? (
                                                        <Badge className="bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-medium">
                                                            Suivi par {c.lockedByName}
                                                        </Badge>
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            onClick={() => openClaimModal(c)}
                                                            className="bg-[#1F2D3D] hover:bg-[#162230] text-white font-semibold text-xs shadow-xs"
                                                        >
                                                            <Eye className="h-3.5 w-3.5 mr-1.5 text-[#D59B2B]" />
                                                            Prospecter la société
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: CVC CAMPAIGNS & EMAIL HTML PREVIEW + CTR */}
            {activeTab === "campaigns" && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                    <div>
                        <h2 className="text-lg font-extrabold text-slate-900">
                            Programme des 5 Campagnes d&apos;Acquisition CVC (France, Suisse, Belgique)
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Cliquez sur <strong>« Voir le mail HTML »</strong> pour visualiser exactement l&apos;email et la vidéo reçus par les dirigeants CVC que vous appelez.
                        </p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                                <tr>
                                    <th className="p-3">Campagne CVC</th>
                                    <th className="p-3">Créneau d&apos;envoi</th>
                                    <th className="p-3 text-center">Statut</th>
                                    <th className="p-3 text-right">Cible / Envoyés</th>
                                    <th className="p-3 text-right">Cliqueurs Uniques</th>
                                    <th className="p-3 text-right">Taux de Clic</th>
                                    <th className="p-3 text-right">Vidéo / Démo / Inscr.</th>
                                    <th className="p-3 text-right">Email HTML</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {campaigns.map((camp) => (
                                    <tr key={camp.id} className="hover:bg-slate-50">
                                        <td className="p-3">
                                            <div className="font-bold text-slate-900 text-sm">
                                                {camp.title}
                                            </div>
                                            <div className="text-xs text-slate-500 mt-0.5">
                                                Objet : <em>{camp.subject}</em>
                                            </div>
                                        </td>
                                        <td className="p-3 whitespace-nowrap font-semibold text-slate-700">
                                            <Calendar className="h-3.5 w-3.5 inline mr-1 text-blue-600" />
                                            {camp.scheduledLabelFr}
                                        </td>
                                        <td className="p-3 text-center">
                                            {camp.status === "SENT" ? (
                                                <Badge className="bg-emerald-600 text-white text-[10px]">
                                                    ✅ Envoyé
                                                </Badge>
                                            ) : (
                                                <Badge
                                                    variant="outline"
                                                    className="border-blue-300 bg-blue-50 text-blue-700 text-[10px]"
                                                >
                                                    ⏳ Programmé
                                                </Badge>
                                            )}
                                        </td>
                                        <td className="p-3 text-right font-mono font-bold text-slate-800">
                                            {camp.recipientCount.toLocaleString("fr-FR")}
                                        </td>
                                        <td className="p-3 text-right font-mono font-extrabold text-blue-700">
                                            {camp.uniqueClickers}
                                            <span className="text-[10.5px] text-slate-400 font-normal">
                                                {" "}
                                                ({camp.humanClicks} clics)
                                            </span>
                                        </td>
                                        <td className="p-3 text-right">
                                            <Badge className="bg-amber-100 text-amber-900 border border-amber-300 font-mono font-bold">
                                                {camp.ctrPercent}%
                                            </Badge>
                                        </td>
                                        <td className="p-3 text-right text-slate-600 whitespace-nowrap">
                                            ▶ {camp.videoClicks} • 📅 <strong>{camp.demoClicks}</strong> • 🎯{" "}
                                            {camp.inscriptionClicks}
                                        </td>
                                        <td className="p-3 text-right">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={loadingPreview}
                                                onClick={() => handleOpenPreview(camp.id)}
                                                className="text-xs font-bold border-slate-300"
                                            >
                                                <Eye className="h-3.5 w-3.5 mr-1" />
                                                Voir le mail HTML
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* MODAL 1 : ÉTAPE 1 PROSPECTION LIBRE (SANS ATTRIBUTION) -> ÉTAPE 2 QUALIFICATION D'APPEL OBLIGATOIRE AVANT ATTRIBUTION */}
            {claimingCompany && (
                <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-6">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-extrabold text-blue-700">
                                    🟢 ÉTAPE 1 : MODE PROSPECTION LIBRE (Fiche non attribuée tant que l&apos;appel n&apos;est pas validé)
                                </div>
                                <h3 className="text-lg font-extrabold text-slate-900 mt-1.5">
                                    {claimingCompany.name}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    {claimingCompany.postalCode || ""} {claimingCompany.city || ""} (
                                    {claimingCompany.countryCode})
                                    {claimingCompany.email ? ` • ${claimingCompany.email}` : ""}
                                    {claimingCompany.googleRating
                                        ? ` • ⭐ ${claimingCompany.googleRating}/5 (${claimingCompany.googleReviewsCount} avis)`
                                        : ""}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setClaimingCompany(null)}
                                className="text-slate-400 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* BLOC ÉTAPE 1 : CONSULTER LE SITE / GOOGLE & APPELER À CHAUD */}
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                                    1. Préparer &amp; Appeler le dirigeant à chaud
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {claimingCompany.websiteUrl && (
                                        <a
                                            href={claimingCompany.websiteUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
                                        >
                                            <Globe className="h-3.5 w-3.5 text-blue-600" />
                                            Voir son site web
                                        </a>
                                    )}
                                    <a
                                        href={`https://www.google.com/search?q=${encodeURIComponent(
                                            `${claimingCompany.name} ${claimingCompany.city || ""}`
                                        )}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
                                    >
                                        <Search className="h-3.5 w-3.5 text-amber-600" />
                                        Vérifier sur Google
                                    </a>
                                </div>
                            </div>

                            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="text-xs text-amber-950">
                                    <div className="font-bold">
                                        Intérêt détecté :{" "}
                                        {TARGET_LABELS[claimingCompany.lastTargetKey]?.label ||
                                            "Clic email CVC"}
                                    </div>
                                    <div className="text-[11px] text-amber-800 mt-0.5">
                                        Accroche conseillée :{" "}
                                        <em>
                                            « Bonjour, je vous appelle suite à notre présentation
                                            Gainable.fr pour les spécialistes du gainable et du VRV sur{" "}
                                            {claimingCompany.city || "votre secteur"}... »
                                        </em>
                                    </div>
                                </div>
                                {claimingCompany.phone && (
                                    <a
                                        href={`tel:${claimingCompany.phone}`}
                                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D59B2B] hover:bg-[#b88622] text-white font-extrabold text-sm shadow shrink-0"
                                    >
                                        <Phone className="h-4 w-4" />
                                        {claimingCompany.phone}
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* BLOC ÉTAPE 2 : QUALIFICATION OBLIGATOIRE DE L'APPEL AVANT ATTRIBUTION */}
                        <form onSubmit={handleCreateAndOpenFiche} className="space-y-3 pt-1">
                            <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                                2. Résultat réel de votre appel (obligatoire pour attribuer la fiche)
                            </div>

                            <div>
                                <select
                                    value={callOutcome}
                                    onChange={(e) =>
                                        setCallOutcome(
                                            e.target.value as
                                                | ""
                                                | "NO_ANSWER"
                                                | "REFUSED"
                                                | "VOICEMAIL"
                                                | "RDV_BOOKED"
                                                | "READY_CLOSING"
                                        )
                                    }
                                    className="w-full h-10 rounded-md border border-slate-300 px-3 text-xs font-bold text-slate-900 bg-white"
                                >
                                    <option value="">
                                        — Choisissez le résultat de votre appel téléphonique —
                                    </option>
                                    <option value="NO_ANSWER">
                                        📵 Pas de réponse / Messagerie pleine (Ne pas attribuer — laisser libre)
                                    </option>
                                    <option value="REFUSED">
                                        ❌ Refus / Pas intéressé (Ne pas attribuer à mon portefeuille)
                                    </option>
                                    <option value="VOICEMAIL">
                                        🎙️ Message vocal personnalisé laissé (Attribuer en « Contacté »)
                                    </option>
                                    <option value="RDV_BOOKED">
                                        📅 Échange avec le responsable — RDV Démo / Rappel fixé (Attribuer)
                                    </option>
                                    <option value="READY_CLOSING">
                                        🔥 Accord verbal du dirigeant — Prêt pour lien Stripe (Attribuer &amp; Clôturer)
                                    </option>
                                </select>
                            </div>

                            {(callOutcome === "NO_ANSWER" || callOutcome === "REFUSED") && (
                                <div className="p-3 rounded-lg bg-slate-100 border border-slate-300 text-xs text-slate-700">
                                    ℹ️ Sans échange utile ou en cas de refus, cette fiche{" "}
                                    <strong>ne vous est pas attribuée</strong> afin de ne pas bloquer la
                                    base commune pendant 40 jours. Cliquez sur{" "}
                                    <strong>« Fermer sans attribuer »</strong> ci-dessous.
                                </div>
                            )}

                            {(callOutcome === "VOICEMAIL" ||
                                callOutcome === "RDV_BOOKED" ||
                                callOutcome === "READY_CLOSING") && (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                                Nom de votre interlocuteur *
                                            </label>
                                            <Input
                                                value={claimContactName}
                                                onChange={(e) => setClaimContactName(e.target.value)}
                                                placeholder="Ex: M. Martin (Gérant)"
                                                required
                                                className="text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                                Téléphone direct vérifié
                                            </label>
                                            <Input
                                                value={claimPhone}
                                                onChange={(e) => setClaimPhone(e.target.value)}
                                                placeholder="06..."
                                                className="text-sm"
                                            />
                                        </div>
                                    </div>

                                    {callOutcome === "RDV_BOOKED" && (
                                        <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                                            <div>
                                                <label className="block text-xs font-bold text-emerald-900 mb-1">
                                                    Date du RDV / Rappel *
                                                </label>
                                                <Input
                                                    type="date"
                                                    value={claimDateRdv}
                                                    onChange={(e) => setClaimDateRdv(e.target.value)}
                                                    required
                                                    className="text-xs bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-emerald-900 mb-1">
                                                    Heure du RDV *
                                                </label>
                                                <Input
                                                    type="time"
                                                    value={claimHeureRdv}
                                                    onChange={(e) => setClaimHeureRdv(e.target.value)}
                                                    required
                                                    className="text-xs bg-white"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Compte-rendu réel de votre appel *
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={claimNotes}
                                            onChange={(e) => setClaimNotes(e.target.value)}
                                            placeholder="Ex: Échange avec le gérant, pose du Daikin/Airzone, intéressé par le zéro commission..."
                                            required
                                            className="w-full rounded-md border border-slate-300 p-2 text-xs text-slate-800"
                                        />
                                    </div>

                                    <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer bg-amber-50/70 border border-amber-200 rounded-lg p-2.5">
                                        <input
                                            type="checkbox"
                                            checked={confirmedRealCall}
                                            onChange={(e) => setConfirmedRealCall(e.target.checked)}
                                            className="mt-0.5 accent-emerald-600"
                                        />
                                        <span>
                                            <strong>Confirmation de prospection réelle :</strong> je
                                            confirme avoir personnellement appelé cette entreprise par
                                            téléphone avant de demander son attribution exclusive (40j).
                                        </span>
                                    </label>
                                </>
                            )}

                            {claimError && (
                                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                                    {claimError}
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setClaimingCompany(null)}
                                >
                                    Fermer sans attribuer
                                </Button>
                                {(callOutcome === "VOICEMAIL" ||
                                    callOutcome === "RDV_BOOKED" ||
                                    callOutcome === "READY_CLOSING") && (
                                    <Button
                                        type="submit"
                                        disabled={submittingClaim}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                                    >
                                        {submittingClaim ? (
                                            <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                                        ) : (
                                            <CheckCircle2 className="h-4 w-4 mr-1.5" />
                                        )}
                                        Valider ma prospection &amp; M&apos;attribuer la fiche →
                                    </Button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2 : APERÇU HTML DE L'EMAIL CVC */}
            {previewModal && (
                <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl">
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
                            <div className="min-w-0 pr-4">
                                <div className="text-sm font-extrabold text-amber-300 truncate">
                                    {previewModal.title}
                                </div>
                                <div className="text-xs text-slate-300 truncate">
                                    Objet : {previewModal.subject}
                                </div>
                            </div>
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setPreviewModal(null)}
                                className="text-slate-300 hover:text-white"
                            >
                                <X className="h-4 w-4 mr-1" /> Fermer
                            </Button>
                        </div>
                        <iframe
                            title={previewModal.title}
                            srcDoc={previewModal.html}
                            className="w-full h-[78vh] bg-[#E2E8F0] border-0"
                        />
                    </div>
                </div>
            )}

            {/* MODAL 3 (ADMIN UNIQUEMENT) : SYNCHRONISER DES CLIQUEURS MCAMPAIGN */}
            {showSyncModal && isAdmin && (
                <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-extrabold text-slate-900">
                                Synchroniser des emails cliqueurs mCampaign
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowSyncModal(false)}
                                className="text-slate-400 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <p className="text-xs text-slate-600">
                            Collez ici une liste ou un export CSV d&apos;emails ayant cliqué dans Manageo mCampaign : chaque adresse sera automatiquement reliée à sa fiche entreprise Apify (nom, téléphone direct, ville, note Google) pour les commerciaux.
                        </p>
                        <select
                            value={syncCampaignCode}
                            onChange={(e) => setSyncCampaignCode(e.target.value)}
                            className="w-full h-9 rounded-md border border-slate-300 px-3 text-xs font-bold text-slate-900"
                        >
                            {campaigns.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.title}
                                </option>
                            ))}
                        </select>
                        <textarea
                            rows={6}
                            value={syncRawText}
                            onChange={(e) => setSyncRawText(e.target.value)}
                            placeholder="contact@entreprise-cvc.fr&#10;info@clim-service.ch..."
                            className="w-full rounded-md border border-slate-300 p-3 text-xs font-mono"
                        />
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setShowSyncModal(false)}>
                                Annuler
                            </Button>
                            <Button
                                onClick={handleAdminSyncEmails}
                                disabled={syncing}
                                className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold"
                            >
                                {syncing ? "Synchronisation..." : "Relier aux fiches entreprises"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
