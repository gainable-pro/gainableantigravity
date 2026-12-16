"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, Building, Trash2, Mail, ExternalLink, Loader2, Pencil, Eye, FileText, Check, X, Shield, CheckCircle, XCircle, LogIn, LogOut, UserX, Sparkles, Globe, AlertTriangle, CreditCard, Phone } from "lucide-react";
import SeoDashboard from "./seo-dashboard";
import CommercialDashboard from "./commercial-dashboard";
import AiSalesDashboard from "./ai-sales-dashboard";
import { AiSalesEmailProgramPanel } from "./ai-sales-email-program-panel";
import { TrendingUp as TrendingUpIcon, Bot } from "lucide-react";

interface User {
    id: string;
    email: string;
    role: string;
    created_at: string;
    expert: {
        id: string;
        nom_entreprise: string;
        status: string;
        is_labeled?: boolean;
        ville: string;
        pays?: string | null;
        site_web?: string | null;
        logo_url?: string | null;
        slug: string;
        representant_nom?: string;
        representant_prenom?: string;
        telephone?: string;
        expert_type?: string; // New Field
    } | null;
    commercialProfile?: {
        id: string;
        nom?: string;
        prenom?: string;
        telephone?: string;
        statutLegal?: string;
        siren?: string;
    } | null;
}

interface PaymentIssue {
    id: string;
    email: string;
    nomEntreprise: string;
    representativeName: string;
    telephone: string | null;
    siret: string | null;
    ville: string | null;
    pays: string | null;
    expertType: string;
    planId: string;
    billingInterval: string;
    promoCode: string | null;
    status: string; // PAYMENT_FAILED | CANCELED | EXPIRED
    errorMessage: string | null;
    adminResolved: boolean;
    createdAt: string;
    updatedAt: string;
}

export default function AdminDashboardClient({
    initialUsers,
    initialPaymentIssues = [],
}: {
    initialUsers: User[];
    initialPaymentIssues?: PaymentIssue[];
}) {
    const [users, setUsers] = useState<User[]>(initialUsers);
    const [paymentIssues, setPaymentIssues] = useState<PaymentIssue[]>(initialPaymentIssues);
    const [showResolvedIssues, setShowResolvedIssues] = useState<boolean>(false);
    const [loadingMap, setLoadingMap] = useState<Record<string, string | null>>({});
    const [filterType, setFilterType] = useState<string>("all");
    const [filterCountry, setFilterCountry] = useState<string>("FR_ONLY");
    const [searchQuery, setSearchQuery] = useState<string>("");
    const [activeTab, setActiveTab] = useState<"users" | "morocco" | "belgium" | "spain" | "italy" | "germany" | "finland" | "canada" | "usa" | "uae" | "saudi" | "qatar" | "payment_errors" | "commercials" | "email_tracking" | "ai_sales" | "seo">("users");
    const router = useRouter();

    const normalizeAdminCountry = (pays?: string | null): "FR" | "MA" | "BE" | "ES" | "IT" | "DE" | "FI" | "CA" | "US" | "AE" | "SA" | "QA" | "CH" | "OTHER" => {
        const raw = (pays || "").trim().toLowerCase();
        if (!raw || raw === "fr" || raw.includes("france")) return "FR";
        if (raw === "ma" || raw.includes("maroc") || raw.includes("morocco")) return "MA";
        if (raw === "be" || raw.includes("belgique") || raw.includes("belgium")) return "BE";
        if (raw === "es" || raw.includes("spain") || raw.includes("espagne") || raw.includes("españa")) return "ES";
        if (raw === "it" || raw.includes("italy") || raw.includes("italie") || raw.includes("italia")) return "IT";
        if (raw === "de" || raw.includes("germany") || raw.includes("allemagne") || raw.includes("deutschland")) return "DE";
        if (raw === "fi" || raw.includes("finland") || raw.includes("finlande") || raw.includes("suomi")) return "FI";
        if (raw === "ca" || raw.includes("canada") || raw.includes("québec") || raw.includes("quebec")) return "CA";
        if (raw === "us" || raw === "usa" || raw.includes("united states") || raw.includes("états-unis") || raw.includes("etats-unis")) return "US";
        if (raw === "ae" || raw === "uae" || raw.includes("emirates") || raw.includes("émirats") || raw.includes("emirats")) return "AE";
        if (raw === "sa" || raw === "ksa" || raw.includes("saudi") || raw.includes("arabie saoudite")) return "SA";
        if (raw === "qa" || raw.includes("qatar")) return "QA";
        if (raw === "ch" || raw.includes("suisse") || raw.includes("switzerland")) return "CH";
        return "OTHER";
    };

    const getCountryBadge = (pays?: string | null) => {
        const code = normalizeAdminCountry(pays);
        if (code === "MA") return { flag: "🇲🇦", label: "Maroc", cls: "border-emerald-200 bg-emerald-50 text-emerald-800" };
        if (code === "BE") return { flag: "🇧🇪", label: "Belgique", cls: "border-amber-200 bg-amber-50 text-amber-800" };
        if (code === "ES") return { flag: "🇪🇸", label: "Espagne", cls: "border-orange-200 bg-orange-50 text-orange-800" };
        if (code === "IT") return { flag: "🇮🇹", label: "Italie", cls: "border-green-200 bg-green-50 text-green-800" };
        if (code === "DE") return { flag: "🇩🇪", label: "Allemagne", cls: "border-amber-300 bg-amber-50 text-amber-900" };
        if (code === "FI") return { flag: "🇫🇮", label: "Finlande", cls: "border-sky-200 bg-sky-50 text-sky-800" };
        if (code === "CA") return { flag: "🇨🇦", label: (pays || "").toLowerCase().includes("québec") ? "Canada (FR)" : "Canada", cls: "border-rose-200 bg-rose-50 text-rose-800" };
        if (code === "US") return { flag: "🇺🇸", label: "USA", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" };
        if (code === "AE") return { flag: "🇦🇪", label: "Émirats (UAE)", cls: "border-teal-200 bg-teal-50 text-teal-800" };
        if (code === "SA") return { flag: "🇸🇦", label: "Arabie Saoudite", cls: "border-emerald-300 bg-emerald-50 text-emerald-900" };
        if (code === "QA") return { flag: "🇶🇦", label: "Qatar", cls: "border-purple-200 bg-purple-50 text-purple-800" };
        if (code === "CH") return { flag: "🇨🇭", label: "Suisse", cls: "border-red-200 bg-red-50 text-red-700" };
        if (code === "OTHER") return { flag: "🌍", label: pays || "International", cls: "border-slate-200 bg-slate-50 text-slate-700" };
        return { flag: "🇫🇷", label: "France", cls: "border-blue-200 bg-blue-50 text-blue-700" };
    };

    const getPublicProfileHref = (pays?: string | null, slug?: string) => {
        const code = normalizeAdminCountry(pays);
        if (code === "MA") return `https://www.gainable.ma/pro/${slug}`;
        if (code === "ES") return `https://www.ductedexpert.com/es/pro/${slug}`;
        if (code === "IT") return `https://www.ductedexpert.com/it/pro/${slug}`;
        if (code === "DE") return `https://www.ductedexpert.com/de/pro/${slug}`;
        if (code === "FI") return `https://www.ductedexpert.com/fi/pro/${slug}`;
        if (["US", "AE", "SA", "QA"].includes(code)) return `https://www.ductedexpert.com/en/pro/${slug}`;
        if (code === "CA" && (slug || "").startsWith("hvac-")) return `https://www.ductedexpert.com/en/pro/${slug}`;
        return `/pro/${slug}`;
    };

    const countryCounts = users.reduce(
        (acc, u) => {
            if (!u.expert) return acc;
            const c = normalizeAdminCountry(u.expert.pays);
            acc[c] = (acc[c] || 0) + 1;
            return acc;
        },
        { FR: 0, MA: 0, BE: 0, ES: 0, IT: 0, DE: 0, FI: 0, CA: 0, US: 0, AE: 0, SA: 0, QA: 0, CH: 0, OTHER: 0 } as Record<string, number>
    );
    const intlTabTotal = countryCounts.MA + countryCounts.BE + countryCounts.ES + countryCounts.IT + countryCounts.DE + countryCounts.FI + countryCounts.CA + countryCounts.US + countryCounts.AE + countryCounts.SA + countryCounts.QA;

    const unresolvedIssuesCount = paymentIssues.filter(i => !i.adminResolved).length;
    const displayedIssues = showResolvedIssues
        ? paymentIssues
        : paymentIssues.filter(i => !i.adminResolved);

    const handlePaymentIssueAction = async (id: string, action: "resolve" | "reopen" | "delete") => {
        if (action === "delete" && !confirm("Supprimer cette alerte de paiement ?")) return;
        setLoadingMap(prev => ({ ...prev, [id]: action }));
        try {
            const res = await fetch("/api/admin/payment-errors", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, action }),
            });
            if (res.ok) {
                if (action === "delete") {
                    setPaymentIssues(prev => prev.filter(i => i.id !== id));
                } else {
                    setPaymentIssues(prev =>
                        prev.map(i => (i.id === id ? { ...i, adminResolved: action === "resolve" } : i))
                    );
                }
            }
        } catch (err) {
            console.error(err);
            alert("Erreur lors de la mise à jour");
        }
        setLoadingMap(prev => ({ ...prev, [id]: null }));
    };

    const dedicatedCountryTabMap: Record<string, string> = {
        morocco: "MA",
        belgium: "BE",
        spain: "ES",
        italy: "IT",
        germany: "DE",
        finland: "FI",
        canada: "CA",
        usa: "US",
        uae: "AE",
        saudi: "SA",
        qatar: "QA",
    };
    const isDedicatedCountryTab = Boolean(dedicatedCountryTabMap[activeTab]);

    const filteredUsers = users.filter(user => {
        // 1. Tab & Country filter
        if (isDedicatedCountryTab) {
            if (!user.expert) return false;
            if (normalizeAdminCountry(user.expert.pays) !== dedicatedCountryTabMap[activeTab]) return false;
        } else if (filterCountry === "FR_ONLY") {
            if (user.expert && ["MA", "BE", "ES", "IT", "DE", "FI", "CA", "US", "AE", "SA", "QA"].includes(normalizeAdminCountry(user.expert.pays))) return false;
        } else if (filterCountry !== "all") {
            if (!user.expert) return false;
            const userCountry = normalizeAdminCountry(user.expert.pays);
            if (userCountry !== filterCountry) return false;
        }

        // 2. Role / Expert Type filter
        if (filterType !== "all") {
            if (filterType === "commercial") {
                if (!(user.role === "commercial" || !!user.commercialProfile)) return false;
            } else if (filterType === "no_expert") {
                if (!(!user.expert && user.role !== "commercial" && !user.commercialProfile)) return false;
            } else if (user.expert?.expert_type !== filterType) {
                return false;
            }
        }

        // 3. Text search
        if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase();
            const hay = [
                user.email,
                user.expert?.nom_entreprise,
                user.expert?.ville,
                user.expert?.pays,
                user.expert?.telephone,
                user.commercialProfile?.nom,
                user.commercialProfile?.prenom,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            if (!hay.includes(q)) return false;
        }

        return true;
    });

    const handleImpersonate = async (userId: string) => {
        setLoadingMap(prev => ({ ...prev, [userId]: 'impersonate' }));
        try {
            const res = await fetch("/api/admin/impersonate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId }),
            });
            const data = await res.json();
            if (res.ok) {
                window.location.href = data.redirectUrl || "/dashboard";
            } else {
                alert("Erreur lors de la connexion : " + (data.message || "Erreur inconnue"));
            }
        } catch (e) {
            alert("Erreur technique");
        }
        setLoadingMap(prev => ({ ...prev, [userId]: null }));
    };

    const handleAction = async (userId: string, action: 'delete' | 'validate_expert' | 'promote_admin' | 'toggle_label' | 'update_email' | 'send_label_email', value?: boolean | string) => {
        if (action === 'delete' && !confirm("Supprimer définitivement cet utilisateur ?")) return;

        setLoadingMap(prev => ({ ...prev, [userId]: action }));
        try {
            if (action === 'delete') {
                const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
                if (res.ok) {
                    setUsers(prev => prev.filter(u => u.id !== userId));
                }
            } else {
                let payload: any = { action };
                if (action === 'promote_admin') payload.role = 'admin';
                if (action === 'toggle_label') payload.value = value;
                if (action === 'update_email') payload.email = value;

                const res = await fetch(`/api/admin/users/${userId}`, {
                    method: "PATCH",
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (res.ok) {
                    router.refresh();
                    if (action === 'validate_expert') {
                        setUsers(prev => prev.map(u => u.id === userId && u.expert ? { ...u, expert: { ...u.expert, status: 'active' } } : u));
                    }
                    if (action === 'suspend_expert' as any) {
                        setUsers(prev => prev.map(u => u.id === userId && u.expert ? { ...u, expert: { ...u.expert, status: 'suspended' } } : u));
                    }
                    if (action === 'toggle_label') {
                        setUsers(prev => prev.map(u => u.id === userId && u.expert ? { ...u, expert: { ...u.expert, is_labeled: value as boolean } } : u));
                    }
                    if (action === 'update_email') {
                        setUsers(prev => prev.map(u => u.id === userId ? { ...u, email: value as string } : u));
                        alert("Email mis à jour avec succès.");
                    }
                } else {
                    const data = await res.json();
                    alert("Erreur: " + (data.message || "Impossible de mettre à jour"));
                }
            }
        } catch (e) {
            console.error(e);
            alert("Erreur technique");
        }
        setLoadingMap(prev => ({ ...prev, [userId]: null }));
    };

    const handleEditEmail = (user: User) => {
        const newEmail = prompt("Nouvel email pour cet utilisateur :", user.email);
        if (newEmail && newEmail !== user.email) {
            if (newEmail.includes('@')) {
                handleAction(user.id, 'update_email', newEmail);
            } else {
                alert("Email invalide");
            }
        }
    };

    return (
        <div className="space-y-6">
            {/* Banner Alert if unresolved payment failures exist */}
            {unresolvedIssuesCount > 0 && activeTab !== "payment_errors" && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                        <div>
                            <div className="font-bold text-red-900 text-sm">
                                {unresolvedIssuesCount} erreur{unresolvedIssuesCount > 1 ? "s" : ""} / échec{unresolvedIssuesCount > 1 ? "s" : ""} de paiement d&apos;inscription à traiter
                            </div>
                            <p className="text-xs text-red-800 mt-0.5">
                                Des professionnels ont tenté de s&apos;inscrire mais leur paiement Stripe n&apos;est pas passé (aucun compte incomplet n&apos;a été créé). Vous pouvez les recontacter.
                            </p>
                        </div>
                    </div>
                    <Button
                        size="sm"
                        className="bg-red-600 hover:bg-red-700 text-white font-bold shrink-0"
                        onClick={() => setActiveTab("payment_errors")}
                    >
                        Voir les erreurs de paiement ➜
                    </Button>
                </div>
            )}

            {/* Tab navigation */}
            <div className="flex flex-wrap border-b border-slate-200 mb-6 gap-6 select-none">
                <button
                    onClick={() => {
                        setActiveTab("users");
                        if (["MA", "BE", "ES", "IT", "DE", "FI", "CA", "US"].includes(filterCountry)) setFilterCountry("FR_ONLY");
                    }}
                    className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 ${activeTab === "users" ? "text-slate-900 border-b-2 border-slate-900 font-bold" : "text-slate-400 hover:text-slate-600"}`}
                >
                    Utilisateurs
                    <Badge className="bg-slate-700 text-white font-mono text-[10px] px-1.5 py-0">
                        {users.length - intlTabTotal}
                    </Badge>
                </button>
                <button
                    onClick={() => { setActiveTab("morocco"); setSearchQuery(""); }}
                    className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "morocco" ? "text-emerald-700 border-b-2 border-emerald-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                >
                    <span>🇲🇦 Maroc</span>
                    <Badge className="bg-emerald-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.MA}</Badge>
                </button>
                {countryCounts.BE > 0 && (
                    <button
                        onClick={() => { setActiveTab("belgium"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "belgium" ? "text-amber-700 border-b-2 border-amber-500 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇧🇪 Belgique</span>
                        <Badge className="bg-amber-500 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.BE}</Badge>
                    </button>
                )}
                {countryCounts.ES > 0 && (
                    <button
                        onClick={() => { setActiveTab("spain"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "spain" ? "text-orange-700 border-b-2 border-orange-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇪🇸 Espagne</span>
                        <Badge className="bg-orange-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.ES}</Badge>
                    </button>
                )}
                {countryCounts.IT > 0 && (
                    <button
                        onClick={() => { setActiveTab("italy"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "italy" ? "text-green-700 border-b-2 border-green-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇮🇹 Italie</span>
                        <Badge className="bg-green-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.IT}</Badge>
                    </button>
                )}
                {countryCounts.DE > 0 && (
                    <button
                        onClick={() => { setActiveTab("germany"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "germany" ? "text-amber-800 border-b-2 border-amber-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇩🇪 Allemagne</span>
                        <Badge className="bg-amber-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.DE}</Badge>
                    </button>
                )}
                {countryCounts.FI > 0 && (
                    <button
                        onClick={() => { setActiveTab("finland"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "finland" ? "text-sky-700 border-b-2 border-sky-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇫🇮 Finlande</span>
                        <Badge className="bg-sky-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.FI}</Badge>
                    </button>
                )}
                {countryCounts.CA > 0 && (
                    <button
                        onClick={() => { setActiveTab("canada"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "canada" ? "text-rose-700 border-b-2 border-rose-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇨🇦 Canada</span>
                        <Badge className="bg-rose-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.CA}</Badge>
                    </button>
                )}
                {countryCounts.US > 0 && (
                    <button
                        onClick={() => { setActiveTab("usa"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "usa" ? "text-indigo-700 border-b-2 border-indigo-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇺🇸 USA</span>
                        <Badge className="bg-indigo-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.US}</Badge>
                    </button>
                )}
                {countryCounts.AE > 0 && (
                    <button
                        onClick={() => { setActiveTab("uae"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "uae" ? "text-teal-700 border-b-2 border-teal-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇦🇪 Émirats</span>
                        <Badge className="bg-teal-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.AE}</Badge>
                    </button>
                )}
                {countryCounts.SA > 0 && (
                    <button
                        onClick={() => { setActiveTab("saudi"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "saudi" ? "text-emerald-800 border-b-2 border-emerald-700 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇸🇦 Arabie Saoudite</span>
                        <Badge className="bg-emerald-700 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.SA}</Badge>
                    </button>
                )}
                {countryCounts.QA > 0 && (
                    <button
                        onClick={() => { setActiveTab("qatar"); setSearchQuery(""); }}
                        className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-1.5 ${activeTab === "qatar" ? "text-purple-700 border-b-2 border-purple-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                    >
                        <span>🇶🇦 Qatar</span>
                        <Badge className="bg-purple-600 text-white font-mono text-[10px] px-1.5 py-0">{countryCounts.QA}</Badge>
                    </button>
                )}
                <button
                    onClick={() => setActiveTab("payment_errors")}
                    className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 ${activeTab === "payment_errors" ? "text-red-600 border-b-2 border-red-600 font-bold" : "text-slate-500 hover:text-slate-800"}`}
                >
                    <CreditCard className="h-4 w-4 text-red-600" />
                    Erreurs Paiement
                    <Badge className={`${unresolvedIssuesCount > 0 ? "bg-red-600 animate-pulse" : "bg-slate-400"} text-white font-mono text-[10px] px-1.5 py-0`}>
                        {unresolvedIssuesCount}
                    </Badge>
                </button>
                <button
                    onClick={() => setActiveTab("commercials")}
                    className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 ${activeTab === "commercials" ? "text-blue-600 border-b-2 border-blue-600 font-bold" : "text-slate-400 hover:text-slate-600"}`}
                >
                    Suivi Commerciaux & Activité
                    <Badge className="bg-blue-600 text-white font-mono text-[10px] px-1.5 py-0">
                        {users.filter(u => u.role === 'commercial' || !!u.commercialProfile).length}
                    </Badge>
                </button>
                <button
                    onClick={() => setActiveTab("email_tracking")}
                    className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 ${activeTab === "email_tracking" ? "text-emerald-700 border-b-2 border-emerald-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                >
                    <Mail className="h-4 w-4 text-emerald-600" />
                    Campagnes Emails & Tracking
                    <Badge className="bg-emerald-600 text-white font-extrabold text-[10px] px-1.5 py-0">
                        Live 298 HTML
                    </Badge>
                </button>
                <button
                    onClick={() => setActiveTab("ai_sales")}
                    className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 ${activeTab === "ai_sales" ? "text-amber-600 border-b-2 border-amber-500 font-bold" : "text-slate-500 hover:text-slate-800"}`}
                >
                    <Bot className="h-4 w-4 text-amber-500" />
                    Agence Commerciale IA
                    <Badge className="bg-amber-500 text-slate-950 font-extrabold text-[10px] px-1.5 py-0">
                        25 Agents
                    </Badge>
                </button>
                <button
                    onClick={() => setActiveTab("seo")}
                    className={`pb-3 text-sm font-semibold transition-all relative ${activeTab === "seo" ? "text-slate-900 border-b-2 border-slate-900 font-bold" : "text-slate-400 hover:text-slate-600"}`}
                >
                    Visibilité SEO & GEO
                </button>
            </div>

            {activeTab === "seo" ? (
                <SeoDashboard experts={users.filter(u => u.expert).map(u => u.expert!)} />
            ) : activeTab === "payment_errors" ? (
                <Card>
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-red-900">
                                <AlertTriangle className="w-5 h-5 text-red-600" />
                                Erreurs &amp; Échecs de Paiement d&apos;Inscription
                            </CardTitle>
                            <p className="text-sm text-slate-500 mt-1">
                                Tentatives d&apos;inscription dont le paiement Stripe a échoué, expiré ou été annulé (aucun compte utilisateur créé tant que le paiement n&apos;est pas validé).
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowResolvedIssues(prev => !prev)}
                            >
                                {showResolvedIssues ? "Masquer les traités" : "Afficher aussi les traités"}
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {displayedIssues.length === 0 ? (
                            <div className="p-10 text-center text-slate-500 border rounded-xl bg-slate-50">
                                Aucune erreur de paiement en attente de traitement.
                            </div>
                        ) : (
                            <div className="rounded-md border overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 border-b">
                                        <tr>
                                            <th className="p-4 font-medium text-slate-500">Date</th>
                                            <th className="p-4 font-medium text-slate-500">Entreprise</th>
                                            <th className="p-4 font-medium text-slate-500">Contact</th>
                                            <th className="p-4 font-medium text-slate-500">Offre / Code</th>
                                            <th className="p-4 font-medium text-slate-500">Statut &amp; Motif Stripe</th>
                                            <th className="p-4 font-medium text-slate-500 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {displayedIssues.map((issue) => (
                                            <tr key={issue.id} className={`border-b last:border-0 ${issue.adminResolved ? "bg-slate-50/70 opacity-65" : "hover:bg-red-50/20"}`}>
                                                <td className="p-4 whitespace-nowrap text-xs text-slate-600">
                                                    <div className="font-semibold text-slate-800">
                                                        {new Date(issue.updatedAt).toLocaleDateString("fr-FR")}
                                                    </div>
                                                    <div>
                                                        {new Date(issue.updatedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                                                    </div>
                                                </td>
                                                <td className="p-4">
                                                    <div className="font-bold text-slate-900">{issue.nomEntreprise}</div>
                                                    <div className="text-xs text-slate-500">
                                                        {issue.ville || "-"}{issue.pays ? ` (${issue.pays})` : ""}
                                                    </div>
                                                    {issue.siret && (
                                                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                                            SIRET/ID : {issue.siret}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    <div className="font-medium text-slate-800">{issue.representativeName}</div>
                                                    <a href={`mailto:${issue.email}`} className="text-xs text-blue-600 hover:underline block">
                                                        {issue.email}
                                                    </a>
                                                    {issue.telephone && (
                                                        <a href={`tel:${issue.telephone}`} className="text-xs font-mono text-slate-700 hover:underline inline-flex items-center gap-1 mt-0.5">
                                                            <Phone className="w-3 h-3 text-emerald-600" />
                                                            {issue.telephone}
                                                        </a>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    <Badge variant="outline" className="mb-1">
                                                        {issue.expertType === "societe"
                                                            ? "Installateur CVC"
                                                            : issue.expertType === "diagnostiqueur"
                                                              ? "Diagnostiqueur"
                                                              : issue.expertType}
                                                    </Badge>
                                                    <div className="text-xs text-slate-500">
                                                        {issue.billingInterval === "monthly" ? "Mensuel" : "Annuel"}
                                                    </div>
                                                    {issue.promoCode && (
                                                        <div className="text-[11px] font-mono text-amber-700 font-bold mt-0.5">
                                                            Code : {issue.promoCode}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-4 max-w-xs">
                                                    {issue.status === "PAYMENT_FAILED" ? (
                                                        <Badge className="bg-red-600 text-white mb-1">Échec Paiement Carte</Badge>
                                                    ) : issue.status === "CANCELED" ? (
                                                        <Badge className="bg-amber-600 text-white mb-1">Paiement Annulé</Badge>
                                                    ) : (
                                                        <Badge variant="secondary" className="mb-1">Session Expirée</Badge>
                                                    )}
                                                    <div className="text-xs text-red-800 leading-snug">
                                                        {issue.errorMessage || "Paiement non abouti sur Stripe."}
                                                    </div>
                                                </td>
                                                <td className="p-4 text-right whitespace-nowrap space-x-2">
                                                    {issue.adminResolved ? (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={!!loadingMap[issue.id]}
                                                            onClick={() => handlePaymentIssueAction(issue.id, "reopen")}
                                                        >
                                                            Rouvrir
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                                            disabled={!!loadingMap[issue.id]}
                                                            onClick={() => handlePaymentIssueAction(issue.id, "resolve")}
                                                        >
                                                            {loadingMap[issue.id] === "resolve" ? (
                                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                            ) : (
                                                                <>
                                                                    <Check className="w-4 h-4 mr-1" />
                                                                    Traité
                                                                </>
                                                            )}
                                                        </Button>
                                                    )}
                                                    <Button
                                                        size="sm"
                                                        variant="destructive"
                                                        disabled={!!loadingMap[issue.id]}
                                                        onClick={() => handlePaymentIssueAction(issue.id, "delete")}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            ) : activeTab === "commercials" ? (
                <CommercialDashboard />
            ) : activeTab === "email_tracking" ? (
                <AiSalesEmailProgramPanel />
            ) : activeTab === "ai_sales" ? (
                <AiSalesDashboard />
            ) : (
                <>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Utilisateurs</CardTitle>
                                <Shield className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{users.length}</div>
                                <p className="text-xs text-muted-foreground mt-1 font-light">
                                    {users.filter(u => u.expert?.expert_type === 'cvc_climatisation').length} CVC •{" "}
                                    {users.filter(u => u.expert?.expert_type === 'diagnostics_dpe').length} Diag •{" "}
                                    {users.filter(u => u.expert?.expert_type === 'bureau_detude').length} Étude •{" "}
                                    {users.filter(u => u.role === 'commercial' || !!u.commercialProfile).length} Commercial
                                </p>
                            </CardContent>
                        </Card>

                        <Card className="bg-emerald-950 text-white border-emerald-800 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-emerald-100">Emails & Tracking</CardTitle>
                                <Mail className="h-4 w-4 text-emerald-400" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-sm text-emerald-200 mb-4 font-light">298 HTML, dates d&apos;envoi, clics &amp; DIAG100</div>
                                <Button
                                    variant="secondary"
                                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-none font-extrabold text-xs"
                                    onClick={() => setActiveTab("email_tracking")}
                                >
                                    Ouvrir Tracking ➜
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="bg-indigo-950 text-white border-indigo-900 shadow-sm shadow-indigo-100">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-indigo-100">Suivi Commerciaux</CardTitle>
                                <TrendingUpIcon className="h-4 w-4 text-emerald-400" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-sm text-indigo-200 mb-4 font-light">Ventes, contacts et assiduité de présence</div>
                                <Button
                                    variant="secondary"
                                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white border-none font-bold text-xs"
                                    onClick={() => setActiveTab("commercials")}
                                >
                                    Suivi Activité ➜
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="bg-slate-900 text-white border-slate-800">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-slate-100">Espace Éditorial</CardTitle>
                                <FileText className="h-4 w-4 text-amber-400" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-sm text-slate-400 mb-4 font-light">Gérer les articles officiels Gainable.fr</div>
                                <Button
                                    variant="secondary"
                                    className="w-full bg-slate-800 hover:bg-slate-700 text-white border-none font-bold text-xs"
                                    onClick={() => window.open('/dashboard/articles', '_blank')}
                                >
                                    Rédiger un article ➜
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-100">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-blue-50">Community Manager</CardTitle>
                                <Sparkles className="h-4 w-4 text-amber-300 fill-amber-300" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-sm text-blue-100 mb-4 font-light">Génération automatique de posts Facebook/LinkedIn</div>
                                <Button
                                    variant="secondary"
                                    className="w-full bg-white text-blue-600 hover:bg-blue-50 border-none shadow-sm font-bold text-xs"
                                    onClick={() => window.location.href = '/admin/marketing'}
                                >
                                    Social Manager ➜
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-r from-amber-500 to-[#D59B2B] text-white border-none shadow-sm shadow-amber-100">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-amber-50">Dashboard SEO & GEO</CardTitle>
                                <Globe className="h-4 w-4 text-white" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-sm text-amber-100 mb-4 font-light">Trafic Google, citations IA et rapports d'audits</div>
                                <Button
                                    variant="secondary"
                                    className="w-full bg-white text-amber-800 hover:bg-amber-50 border-none shadow-sm font-bold text-xs"
                                    onClick={() => setActiveTab("seo")}
                                >
                                    Consulter le SEO ➜
                                </Button>
                            </CardContent>
                        </Card>
                    </div>

                    <Card>
                        <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="space-y-2 w-full">
                                <CardTitle className="flex items-center gap-2">
                                    {activeTab === "morocco" ? (
                                        <><span>🇲🇦 Entreprises Maroc — Gainable.ma</span><Badge className="bg-emerald-600 text-white text-xs">{countryCounts.MA} entreprises</Badge></>
                                    ) : activeTab === "spain" ? (
                                        <><span>🇪🇸 Entreprises Espagne — DuctedExpert.com</span><Badge className="bg-orange-600 text-white text-xs">{countryCounts.ES} entreprises</Badge></>
                                    ) : activeTab === "italy" ? (
                                        <><span>🇮🇹 Entreprises Italie — DuctedExpert.com</span><Badge className="bg-green-600 text-white text-xs">{countryCounts.IT} entreprises</Badge></>
                                    ) : activeTab === "germany" ? (
                                        <><span>🇩🇪 Entreprises Allemagne — DuctedExpert.com</span><Badge className="bg-amber-600 text-white text-xs">{countryCounts.DE} entreprises</Badge></>
                                    ) : (
                                        "Gestion des Utilisateurs"
                                    )}
                                </CardTitle>
                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                    {!isDedicatedCountryTab && (
                                        <Select value={filterCountry} onValueChange={setFilterCountry}>
                                            <SelectTrigger className="w-[245px] bg-slate-50 font-medium">
                                                <SelectValue placeholder="Filtrer par pays..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="FR_ONLY">🇫🇷 France &amp; Commerciaux ({users.length - intlTabTotal})</SelectItem>
                                                <SelectItem value="all">🌍 Tous les pays ({users.length})</SelectItem>
                                                <SelectItem value="FR">🇫🇷 France ({countryCounts.FR})</SelectItem>
                                                <SelectItem value="MA">🇲🇦 Maroc ({countryCounts.MA})</SelectItem>
                                                <SelectItem value="ES">🇪🇸 Espagne ({countryCounts.ES})</SelectItem>
                                                <SelectItem value="IT">🇮🇹 Italie ({countryCounts.IT})</SelectItem>
                                                <SelectItem value="DE">🇩🇪 Allemagne ({countryCounts.DE})</SelectItem>
                                                <SelectItem value="CH">🇨🇭 Suisse ({countryCounts.CH})</SelectItem>
                                                <SelectItem value="BE">🇧🇪 Belgique ({countryCounts.BE})</SelectItem>
                                                {countryCounts.OTHER > 0 && (
                                                    <SelectItem value="OTHER">🌐 Autres pays ({countryCounts.OTHER})</SelectItem>
                                                )}
                                            </SelectContent>
                                        </Select>
                                    )}

                                    <Select value={filterType} onValueChange={setFilterType}>
                                        <SelectTrigger className="w-[230px] bg-slate-50">
                                            <SelectValue placeholder="Filtrer par métier..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Tous les métiers</SelectItem>
                                            <SelectItem value="cvc_climatisation">Installateurs CVC</SelectItem>
                                            <SelectItem value="diagnostics_dpe">Diagnostiqueurs</SelectItem>
                                            <SelectItem value="bureau_detude">Bureaux d&apos;Études</SelectItem>
                                            <SelectItem value="commercial">Commerciaux</SelectItem>
                                            <SelectItem value="no_expert">Autres sans profil expert</SelectItem>
                                        </SelectContent>
                                    </Select>

                                    <div className="relative flex-1 min-w-[220px] max-w-sm">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Rechercher entreprise, email, ville..."
                                            className="w-full h-9 pl-9 pr-3 rounded-md border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="text-sm text-muted-foreground whitespace-nowrap">
                                {filteredUsers.length} affichés
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-md border">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 border-b">
                                        <tr>
                                            <th className="p-4 font-medium text-slate-500">Utilisateur</th>
                                            <th className="p-4 font-medium text-slate-500">Entreprise</th>
                                            <th className="p-4 font-medium text-slate-500">Métier</th>
                                            <th className="p-4 font-medium text-slate-500">Téléphone</th>
                                            <th className="p-4 font-medium text-slate-500 text-center">Label G</th>
                                            <th className="p-4 font-medium text-slate-500">Statut</th>
                                            <th className="p-4 font-medium text-slate-500 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredUsers.map((user) => (
                                            <tr key={user.id} className="border-b last:border-0 hover:bg-slate-50/50">
                                                <td className="p-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="font-medium">{user.email}</div>
                                                        <button
                                                            onClick={() => handleEditEmail(user)}
                                                            className="text-slate-400 hover:text-slate-600 p-1 rounded-sm hover:bg-slate-200"
                                                            title="Modifier l'email"
                                                        >
                                                            <Pencil className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                    <div className="text-xs text-slate-400">
                                                        Inscrit le {new Date(user.created_at).toLocaleDateString()}
                                                    </div>
                                                    {user.role === 'admin' && <Badge className="mt-1 bg-black">Admin</Badge>}
                                                </td>
                                                <td className="p-4">
                                                    {user.expert ? (
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <a
                                                                    href={getPublicProfileHref(user.expert.pays, user.expert.slug)}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="font-semibold text-slate-700 hover:text-[#D59B2B] hover:underline inline-flex items-center gap-1"
                                                                >
                                                                    {user.expert.nom_entreprise}
                                                                    <ExternalLink className="w-3 h-3 opacity-60" />
                                                                </a>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500">
                                                                <span>{user.expert.ville}</span>
                                                                {(() => {
                                                                    const cb = getCountryBadge(user.expert.pays);
                                                                    return (
                                                                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded border text-[10px] font-semibold ${cb.cls}`}>
                                                                            <span>{cb.flag}</span>
                                                                            <span>{cb.label}</span>
                                                                        </span>
                                                                    );
                                                                })()}
                                                            </div>
                                                        </div>
                                                    ) : (user.role === 'commercial' || user.commercialProfile) ? (
                                                        <div>
                                                            <div className="font-semibold text-slate-800">
                                                                {user.commercialProfile?.prenom || user.commercialProfile?.nom
                                                                    ? `${user.commercialProfile?.prenom || ''} ${user.commercialProfile?.nom || ''}`.trim()
                                                                    : 'Compte Commercial'}
                                                            </div>
                                                            <div className="text-xs text-amber-700 font-medium">
                                                                {user.commercialProfile?.statutLegal || 'Commercial Gainable'}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400 italic">Pas de profil expert</span>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    {user.expert ? (
                                                        <div className="text-sm text-slate-700">
                                                            {user.expert.expert_type === 'cvc_climatisation' && <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700">Installateur</Badge>}
                                                            {user.expert.expert_type === 'diagnostics_dpe' && <Badge variant="outline" className="border-purple-200 bg-purple-50 text-purple-700">Diagnostic</Badge>}
                                                            {user.expert.expert_type === 'bureau_detude' && <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">Etude</Badge>}
                                                        </div>
                                                    ) : (user.role === 'commercial' || user.commercialProfile) ? (
                                                        <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800 font-semibold">Commercial</Badge>
                                                    ) : "-"}
                                                </td>
                                                <td className="p-4">
                                                    {user.expert?.telephone ? (
                                                        <div className="text-sm text-slate-600 font-mono">
                                                            {user.expert.telephone}
                                                        </div>
                                                    ) : user.commercialProfile?.telephone ? (
                                                        <div className="text-sm text-slate-600 font-mono">
                                                            {user.commercialProfile.telephone}
                                                        </div>
                                                    ) : "-"}
                                                </td>
                                                {/* LABEL COLUMN */}
                                                <td className="p-4 text-center">
                                                    {user.expert ? (
                                                        <div className="flex items-center gap-2 justify-center">
                                                            <input
                                                                type="checkbox"
                                                                checked={!!user.expert.is_labeled}
                                                                onChange={(e) => handleAction(user.id, 'toggle_label', e.target.checked)}
                                                                disabled={!!loadingMap[user.id]}
                                                                className="w-5 h-5 rounded border-slate-300 text-[#D59B2B] focus:ring-[#D59B2B] cursor-pointer"
                                                            />
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    if (confirm(`Renvoyer l'email de label à ${user.expert?.nom_entreprise} ?`)) {
                                                                        handleAction(user.id, 'send_label_email');
                                                                    }
                                                                }}
                                                                disabled={!!loadingMap[user.id] || !user.expert.is_labeled}
                                                                className="ml-2 p-1.5 rounded-full text-slate-400 hover:text-amber-600 hover:bg-amber-50 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                                                                title="Envoyer l'email de label manuellement"
                                                            >
                                                                {loadingMap[user.id] === 'send_label_email' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        "-"
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    {user.expert ? (
                                                        <div className="flex flex-col items-start gap-1">
                                                            <Badge variant={user.expert.status === 'active' ? 'default' : 'secondary'} className={user.expert.status === 'active' ? 'bg-green-600' : ''}>
                                                                {user.expert.status}
                                                            </Badge>
                                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800 whitespace-nowrap">
                                                                ✅ Déjà client (Ne pas appeler)
                                                            </span>
                                                        </div>
                                                    ) : (user.role === 'commercial' || user.commercialProfile) ? (
                                                        <Badge variant="default" className="bg-emerald-600">Actif</Badge>
                                                    ) : (
                                                        "-"
                                                    )}
                                                </td>
                                                <td className="p-4 text-right space-x-2">
                                                    {/* VALIDATE */}
                                                    {user.expert && user.expert.status !== 'active' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="border-green-200 hover:bg-green-50 text-green-700"
                                                            onClick={() => handleAction(user.id, 'validate_expert')}
                                                            disabled={!!loadingMap[user.id]}
                                                            title="Valider / Activer"
                                                        >
                                                            {loadingMap[user.id] === 'validate_expert' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                                                        </Button>
                                                    )}

                                                    {/* SUSPEND */}
                                                    {user.expert && user.expert.status === 'active' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="border-amber-200 hover:bg-amber-50 text-amber-700"
                                                            onClick={() => handleAction(user.id, 'suspend_expert' as any)}
                                                            disabled={!!loadingMap[user.id]}
                                                            title="Suspendre / Désactiver"
                                                        >
                                                            {loadingMap[user.id] === 'suspend_expert' ? <Loader2 className="w-4 h-4 animate-spin" /> : <div className="w-4 h-4 flex items-center justify-center font-bold">||</div>}
                                                        </Button>
                                                    )}

                                                    {/* IMPERSONATE */}
                                                    <Button
                                                        size="sm"
                                                        variant="secondary"
                                                        onClick={() => handleImpersonate(user.id)}
                                                        disabled={!!loadingMap[user.id]}
                                                        title={user.role === 'commercial' || user.commercialProfile ? "Se connecter à l'espace commercial" : "Se connecter en tant que..."}
                                                    >
                                                        {loadingMap[user.id] === 'impersonate' ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                                                    </Button>

                                                    {/* DELETE */}
                                                    <Button
                                                        size="sm"
                                                        variant="destructive"
                                                        onClick={() => handleAction(user.id, 'delete')}
                                                        disabled={!!loadingMap[user.id]}
                                                        title="Supprimer le compte"
                                                    >
                                                        {loadingMap[user.id] === 'delete' ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserX className="w-4 h-4" />}
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}
