"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
    Search,
    MapPin,
    Building2,
    Phone,
    Globe,
    Star,
    Loader2,
    SearchCheck,
    Sparkles,
    PlusCircle,
    ExternalLink,
    X,
    CheckCircle2,
    Calendar,
    ArrowLeft,
    Mail,
    Flame,
    Filter,
    MessageSquareQuote,
    ChevronLeft,
    ChevronRight,
    Copy,
    Check,
    ShieldCheck,
    AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const ApifyCountriesInteractiveMap = dynamic(
    () => import("@/components/ApifyCountriesInteractiveMap"),
    {
        ssr: false,
        loading: () => (
            <div className="h-[410px] bg-slate-100 rounded-2xl border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-600 mr-2" />
                Chargement de la carte interactive des pays...
            </div>
        ),
    }
);

interface SalesDiagnostic {
    level: "HOT" | "WARM" | "QUALIFIED";
    score: number;
    badge: string;
    shortSignals: string[];
    discourseTip: string;
}

interface ApifyCompany {
    id: string;
    apifyRefId: string;
    name: string;
    managerName?: string | null;
    sector?: string | null;
    countryCode: string;
    countryLabel: string;
    countryFlag: string;
    region?: string | null;
    city?: string | null;
    postalCode?: string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    emailVerified?: boolean;
    websiteUrl?: string | null;
    hasWebsite: boolean;
    hasFacebookOnly: boolean;
    facebookPageUrl?: string | null;
    linkedinUrl?: string | null;
    googleRating?: number | null;
    googleReviewsCount: number;
    googlePlaceId?: string | null;
    googleMapsUrl: string;
    installedBrands: string[];
    certifications: string[];
    salesDiagnostic: SalesDiagnostic;
    isLocked?: boolean;
    isAlreadyClient?: boolean;
    isAssignedToMe?: boolean;
    assignedTo?: string | null;
    daysRemaining?: number | null;
    myProspectInfo?: any;
}

interface CountryFacet {
    code: string;
    label: string;
    flag: string;
    total: number;
    withEmail: number;
    withPhone: number;
    noWebsite: number;
}

export default function ProspecterApifyInternationalPage() {
    // Facets (Countries -> Regions -> Cities)
    const [countries, setCountries] = useState<CountryFacet[]>([]);
    const [regions, setRegions] = useState<{ name: string; count: number }[]>([]);
    const [cities, setCities] = useState<{ name: string; count: number }[]>([]);

    // Active Filters
    const [selectedCountry, setSelectedCountry] = useState("FR");
    const [selectedRegion, setSelectedRegion] = useState("ALL");
    const [selectedCity, setSelectedCity] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [webFilter, setWebFilter] = useState("ALL");
    const [contactFilter, setContactFilter] = useState("ALL");
    const [reviewsFilter, setReviewsFilter] = useState("ALL");
    const [profileType, setProfileType] = useState<"ALL" | "INSTALLER" | "BET_CVC" | "DIAG_IMMO">("ALL");
    const [sortBy, setSortBy] = useState("PRIORITY");
    const [page, setPage] = useState(1);

    // Results & KPIs
    const [companies, setCompanies] = useState<ApifyCompany[]>([]);
    const [totalPages, setTotalPages] = useState(1);
    const [kpis, setKpis] = useState({
        totalMatches: 0,
        noWebsiteCount: 0,
        facebookOnlyCount: 0,
        withEmailCount: 0,
        withPhoneCount: 0,
        betCount: 0,
        diagCount: 0,
    });
    const [loading, setLoading] = useState(true);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Exact Same Dual Modal Architecture as Local Base (prospecter/page.tsx):
    // 1. googleSearchCompany => Full 2-Column Split Browser Window (Google Live / Site Preview + Qualification & CRM Transfer)
    // 2. selectedCompany (without googleSearchCompany) => Quick Qualification & CRM Transfer Modal
    const [selectedCompany, setSelectedCompany] = useState<ApifyCompany | null>(null);
    const [googleSearchCompany, setGoogleSearchCompany] = useState<ApifyCompany | null>(null);
    const [browserTab, setBrowserTab] = useState<"GOOGLE" | "WEBSITE">("GOOGLE");
    const [customBrowserQuery, setCustomBrowserQuery] = useState("");
    const [iframeResetKey, setIframeResetKey] = useState(0);

    // Qualification & Attribution Form States
    const [contactName, setContactName] = useState("");
    const [contactEmail, setContactEmail] = useState("");
    const [secondaryEmail, setSecondaryEmail] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [editWebsite, setEditWebsite] = useState("");
    const [dateRdv, setDateRdv] = useState("");
    const [heureRdv, setHeureRdv] = useState("");
    const [noteRdv, setNoteRdv] = useState("");
    const [callOutcome, setCallOutcome] = useState<"VOICEMAIL" | "ABSENT" | "CALLBACK" | "INTERESTED" | "REFUSED" | "">("");

    const [adding, setAdding] = useState(false);
    const [addSuccess, setAddSuccess] = useState("");
    const [addError, setAddError] = useState("");

    // Load Cascading Facets when Country or Region changes
    const fetchFacets = useCallback(async (countryCode: string, regionName: string) => {
        try {
            const params = new URLSearchParams({
                mode: "facets",
                country: countryCode,
                region: regionName,
            });
            const res = await fetch(`/api/commercial/apify-database?${params.toString()}`);
            if (res.ok) {
                const data = await res.json();
                setCountries(data.countries || []);
                setRegions(data.regions || []);
                setCities(data.cities || []);
            }
        } catch (err) {
            console.error("Facets error:", err);
        }
    }, []);

    // Debounce automatique de 300ms sur la barre de recherche libre (plus besoin de cliquer sur Filtrer !)
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedQuery(searchQuery);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Load Filtered Companies
    const fetchCompanies = useCallback(
        async (targetPage = page) => {
            setLoading(true);
            try {
                const params = new URLSearchParams({
                    country: selectedCountry,
                    region: selectedRegion,
                    city: selectedCity,
                    q: debouncedQuery,
                    webFilter,
                    contactFilter,
                    reviewsFilter,
                    profileType,
                    sort: sortBy,
                    page: String(targetPage),
                    limit: "48",
                });
                const res = await fetch(`/api/commercial/apify-database?${params.toString()}`);
                if (res.ok) {
                    const data = await res.json();
                    setCompanies(data.companies || []);
                    setTotalPages(data.totalPages || 1);
                    setKpis(
                        data.kpis || {
                            totalMatches: data.totalMatches || 0,
                            noWebsiteCount: 0,
                            facebookOnlyCount: 0,
                            withEmailCount: 0,
                            withPhoneCount: 0,
                            betCount: 0,
                            diagCount: 0,
                        }
                    );
                }
            } catch (err) {
                console.error("Search error:", err);
            } finally {
                setLoading(false);
            }
        },
        [selectedCountry, selectedRegion, selectedCity, debouncedQuery, webFilter, contactFilter, reviewsFilter, profileType, sortBy, page]
    );

    useEffect(() => {
        fetchFacets(selectedCountry, selectedRegion);
    }, [selectedCountry, selectedRegion, fetchFacets]);

    useEffect(() => {
        fetchCompanies(page);
    }, [selectedCountry, selectedRegion, selectedCity, debouncedQuery, webFilter, contactFilter, reviewsFilter, profileType, sortBy, page]);

    const handleCountryChange = (cc: string) => {
        setSelectedCountry(cc);
        setSelectedRegion("ALL");
        setSelectedCity("");
        setPage(1);
    };

    const handleRegionChange = (reg: string) => {
        setSelectedRegion(reg);
        setSelectedCity("");
        setPage(1);
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
        fetchCompanies(1);
    };

    const handleResetFilters = () => {
        setSelectedRegion("ALL");
        setSelectedCity("");
        setSearchQuery("");
        setWebFilter("ALL");
        setContactFilter("ALL");
        setReviewsFilter("ALL");
        setProfileType("ALL");
        setSortBy("PRIORITY");
        setPage(1);
    };

    const copyText = (text: string, key: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(key);
        setTimeout(() => setCopiedId(null), 1600);
    };

    const populateFormFromCompany = (comp: ApifyCompany) => {
        const info = comp.myProspectInfo;
        setContactName(comp.managerName || "Dirigeant");
        setContactEmail(comp.email || "");
        setSecondaryEmail("");
        setEditPhone(comp.phone || "");
        setEditWebsite(comp.websiteUrl || comp.facebookPageUrl || "");
        setDateRdv(info?.dateRdv ? new Date(info.dateRdv).toISOString().split("T")[0] : "");
        setHeureRdv(info?.heureRdv || "");
        setNoteRdv(info?.noteRdv || "");
        setCallOutcome("");
        setAddSuccess("");
        setAddError("");
    };

    // Opens the Split-Screen Live Browser Window (identical to Base Nationale CVC)
    const handleOpenGoogleBrowser = (comp: ApifyCompany) => {
        populateFormFromCompany(comp);
        setBrowserTab("GOOGLE");
        setCustomBrowserQuery(`${comp.name} ${comp.city || ""} ${comp.countryLabel}`);
        setGoogleSearchCompany(comp);
        setSelectedCompany(comp);
    };

    // Opens the Quick Attribution Modal directly
    const handleOpenQuickModal = (comp: ApifyCompany) => {
        populateFormFromCompany(comp);
        setGoogleSearchCompany(null);
        setSelectedCompany(comp);
    };

    const handleConfirmAddProspect = async () => {
        const comp = googleSearchCompany || selectedCompany;
        if (!comp) return;
        setAdding(true);
        setAddError("");
        setAddSuccess("");

        if (!callOutcome || callOutcome === "ABSENT") {
            setAddError(
                "Règle anti-réservation obligatoire : Pour vous attribuer cette fiche dans votre CRM, vous devez obligatoirement contacter l'entreprise par téléphone (laisser un message vocal, convenir d'un échange/RDV ou acter un refus)."
            );
            setAdding(false);
            return;
        }

        let computedStatus = "CONTACTE";
        let outcomeNote = "";
        if (callOutcome === "VOICEMAIL") {
            computedStatus = "CONTACTE";
            outcomeNote = " [🎙️ Message vocal laissé]";
        } else if (callOutcome === "CALLBACK") {
            computedStatus = "INTERESSE";
            outcomeNote = " [📞 Rappel téléphonique à prévoir]";
        } else if (callOutcome === "INTERESTED") {
            computedStatus = "INTERESSE";
            outcomeNote = " [🤝 RDV fixé / Prospect très intéressé]";
        } else if (callOutcome === "REFUSED") {
            computedStatus = "REFUSE";
            outcomeNote = " [❌ Non intéressé / Refus]";
        }

        const notesParts = [
            `Prospect Base Internationale APIFY (${comp.countryFlag} ${comp.countryLabel} - ${comp.city || ""})${outcomeNote}`,
            `Indicateur: ${comp.salesDiagnostic.badge}`,
            comp.googleRating
                ? `Avis Google: ${comp.googleRating}/5 (${comp.googleReviewsCount} avis)`
                : `Avis Google: 0 avis`,
            comp.hasWebsite ? `Site web: ${comp.websiteUrl}` : "Sans site internet",
            comp.facebookPageUrl ? `Facebook: ${comp.facebookPageUrl}` : null,
            contactEmail ? `Email principal: ${contactEmail}` : null,
            secondaryEmail ? `Email secondaire: ${secondaryEmail}` : null,
        ]
            .filter(Boolean)
            .join(" | ");

        const chosenEmail = contactEmail || secondaryEmail;

        try {
            const res = await fetch("/api/commercial/prospects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nomEntreprise: comp.name,
                    nomContact: contactName || "Dirigeant",
                    prenomContact: "",
                    email: chosenEmail,
                    telephone: editPhone || comp.phone || "",
                    siret: comp.apifyRefId,
                    adresse: [comp.address, comp.postalCode, comp.city, comp.region, comp.countryLabel]
                        .filter(Boolean)
                        .join(", "),
                    siteWeb: editWebsite || comp.websiteUrl || "",
                    status: computedStatus,
                    commentaire: notesParts,
                    dateRdv: dateRdv || null,
                    heureRdv: heureRdv || null,
                    noteRdv: noteRdv || null,
                }),
            });

            if (res.ok) {
                const resData = await res.json();
                setAddSuccess("Entreprise qualifiée et attribuée à votre compte CRM (exclusivité 40 jours) !");
                setCompanies((prev) =>
                    prev.map((item) => {
                        if (item.id !== comp.id) return item;
                        return {
                            ...item,
                            isAssignedToMe: true,
                            daysRemaining: resData.prospect?.daysRemaining ?? 40,
                            myProspectInfo: {
                                status: computedStatus,
                                dateRdv: dateRdv || resData.prospect?.dateRdv || null,
                                heureRdv: heureRdv || resData.prospect?.heureRdv || null,
                                noteRdv: noteRdv || resData.prospect?.noteRdv || null,
                                commentaire: notesParts,
                                daysRemaining: resData.prospect?.daysRemaining ?? 40,
                                createdAt: resData.prospect?.createdAt || new Date().toISOString(),
                                updatedAt: new Date().toISOString(),
                            },
                        };
                    })
                );
                setTimeout(() => {
                    setSelectedCompany(null);
                    setGoogleSearchCompany(null);
                    setAddSuccess("");
                    setCallOutcome("");
                    setDateRdv("");
                    setHeureRdv("");
                    setNoteRdv("");
                }, 1600);
            } else {
                const d = await res.json();
                setAddError(d.message || "Erreur lors de l'attribution");
            }
        } catch {
            setAddError("Erreur technique lors de l'attribution");
        } finally {
            setAdding(false);
        }
    };

    const getDiagnosticStyle = (level: SalesDiagnostic["level"]) => {
        if (level === "HOT") {
            return {
                banner: "bg-gradient-to-r from-orange-600 to-red-600 text-white",
                cardBorder: "border-orange-200 hover:border-orange-400",
                tipBox: "bg-orange-50/80 border-orange-200 text-orange-950",
            };
        }
        if (level === "WARM") {
            return {
                banner: "bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950",
                cardBorder: "border-amber-200 hover:border-amber-400",
                tipBox: "bg-amber-50/70 border-amber-200 text-amber-950",
            };
        }
        return {
            banner: "bg-gradient-to-r from-blue-600 to-indigo-600 text-white",
            cardBorder: "border-slate-200 hover:border-blue-400",
            tipBox: "bg-blue-50/70 border-blue-200 text-blue-950",
        };
    };

    // Reusable 4-Button Call Outcome Selector (identical to prospecter/page.tsx)
    const renderCallOutcomeButtons = () => (
        <div className="space-y-1.5 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between">
                <label className="text-[11px] font-extrabold text-slate-800 block">
                    📞 Contact Téléphonique Réel Obligatoire :
                </label>
                <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    Chrono 40 jours
                </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
                <button
                    type="button"
                    onClick={() => {
                        const next = callOutcome === "VOICEMAIL" ? "" : "VOICEMAIL";
                        setCallOutcome(next);
                        setDateRdv("");
                        setHeureRdv("");
                    }}
                    className={`p-2 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        callOutcome === "VOICEMAIL"
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                >
                    🎙️ Message vocal
                </button>
                <button
                    type="button"
                    onClick={() => {
                        const next = callOutcome === "CALLBACK" ? "" : "CALLBACK";
                        setCallOutcome(next);
                        if (next && !dateRdv) {
                            const tom = new Date();
                            tom.setDate(tom.getDate() + 1);
                            setDateRdv(tom.toISOString().split("T")[0]);
                            if (!heureRdv) setHeureRdv("10:00");
                        }
                    }}
                    className={`p-2 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        callOutcome === "CALLBACK"
                            ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                >
                    📞 Échange / Rappel
                </button>
                <button
                    type="button"
                    onClick={() => {
                        const next = callOutcome === "INTERESTED" ? "" : "INTERESTED";
                        setCallOutcome(next);
                        if (next && !dateRdv) {
                            const tom = new Date();
                            tom.setDate(tom.getDate() + 1);
                            setDateRdv(tom.toISOString().split("T")[0]);
                            if (!heureRdv) setHeureRdv("14:00");
                        }
                    }}
                    className={`p-2 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        callOutcome === "INTERESTED"
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                >
                    🤝 RDV / Intéressé
                </button>
                <button
                    type="button"
                    onClick={() => {
                        const next = callOutcome === "REFUSED" ? "" : "REFUSED";
                        setCallOutcome(next);
                        setDateRdv("");
                        setHeureRdv("");
                    }}
                    className={`p-2 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        callOutcome === "REFUSED"
                            ? "bg-red-600 text-white border-red-600 shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                >
                    ❌ Appel / Refusé
                </button>
            </div>
        </div>
    );

    const totalAllCountries = countries.reduce((acc, c) => acc + c.total, 0);

    return (
        <div className="space-y-6">
            {/* TOP HEADER — MÊME DESIGN QUE LA BASE LOCALE */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div>
                    <div className="flex items-center gap-2 text-emerald-700 font-extrabold text-xs uppercase tracking-widest mb-1">
                        <Sparkles className="h-4 w-4 text-emerald-600" /> Base Internationale APIFY • 100 % Google Maps Vérifié ({totalAllCountries.toLocaleString("fr-FR")} Entreprises)
                    </div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#1F2D3D] flex items-center gap-2.5">
                        🌍 Moteur International APIFY & Aperçu Google Live
                    </h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Cliquez sur un pays de la carte interactive ou filtrez par <strong>Pays, Région et Ville</strong> pour inspecter les fiches en direct et vous les attribuer.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <Link href="/commercial/prospecter">
                        <Button variant="outline" className="border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100 font-bold gap-2 text-xs">
                            🗺️ Base Locale CVC (37k)
                        </Button>
                    </Link>
                    <Link href="/commercial/prospecter-google">
                        <Button variant="outline" className="border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 font-bold gap-2 text-xs">
                            📍 Moteur Google LOCAL (Par Ville)
                        </Button>
                    </Link>
                    <Link href="/commercial/prospects">
                        <Button variant="outline" className="border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold gap-2 text-xs">
                            ← Mes Prospects CRM
                        </Button>
                    </Link>
                </div>
            </div>

            {/* BLOC CARTE INTERACTIVE DES PAYS + SÉLECTEURS PAYS / RÉGION / VILLE */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* GAUCHE (5 COLS) : CARTE INTERACTIVE LEAFLET DES PAYS CONCERNÉS + PINS ENTREPRISES */}
                    <div className="lg:col-span-5">
                        <ApifyCountriesInteractiveMap
                            countries={countries}
                            selectedCountry={selectedCountry}
                            onSelectCountry={handleCountryChange}
                            companies={companies}
                            onOpenBrowser={handleOpenGoogleBrowser}
                        />
                    </div>

                    {/* DROITE (7 COLS) : BOUTONS PAYS + CASCADES RÉGION / VILLE / FILTRES */}
                    <div className="lg:col-span-7 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-extrabold uppercase text-slate-600 tracking-wider">
                                1️⃣ Sélectionner un Pays ({countries.length} pays & territoires actifs) :
                            </label>
                            <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setProfileType("ALL");
                                        setPage(1);
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all cursor-pointer ${
                                        profileType === "ALL"
                                            ? "bg-slate-900 text-white border-slate-900"
                                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                                    }`}
                                >
                                    Tous profils
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setProfileType("INSTALLER");
                                        setPage(1);
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all cursor-pointer ${
                                        profileType === "INSTALLER"
                                            ? "bg-emerald-600 text-white border-emerald-700"
                                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                                    }`}
                                >
                                    🛠️ Installateurs CVC
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedCountry("FR");
                                        setProfileType("BET_CVC");
                                        setPage(1);
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all cursor-pointer ${
                                        profileType === "BET_CVC"
                                            ? "bg-purple-700 text-white border-purple-800 shadow-sm"
                                            : "bg-purple-50 border-purple-200 text-purple-900 hover:bg-purple-100"
                                    }`}
                                >
                                    📐 Bureaux d&apos;Études CVC {kpis.betCount > 0 ? `(${kpis.betCount})` : ""}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedCountry("FR");
                                        setProfileType("DIAG_IMMO");
                                        setPage(1);
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all cursor-pointer ${
                                        profileType === "DIAG_IMMO"
                                            ? "bg-teal-700 text-white border-teal-800 shadow-sm"
                                            : "bg-teal-50 border-teal-200 text-teal-900 hover:bg-teal-100"
                                    }`}
                                >
                                    🏠 Diagnostiqueurs Immo {kpis.diagCount > 0 ? `(${kpis.diagCount})` : ""}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="text-xs text-blue-600 hover:underline font-bold ml-1"
                                >
                                    Réinitialiser ↺
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => handleCountryChange("ALL")}
                                className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 cursor-pointer ${
                                    selectedCountry === "ALL"
                                        ? "bg-[#1F2D3D] text-white border-[#1F2D3D] shadow-md scale-[1.03]"
                                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                                }`}
                            >
                                <span>🌍 Tous ({totalAllCountries.toLocaleString("fr-FR")})</span>
                            </button>

                            {countries.map((c) => {
                                const active = selectedCountry === c.code;
                                const isoMap: Record<string, string> = {
                                    FR: "fr",
                                    FR_DOM: "fr",
                                    BE: "be",
                                    CH: "ch",
                                    CA_QC: "ca",
                                    CA: "ca",
                                    MA: "ma",
                                    US: "us",
                                    GB: "gb",
                                    DE: "de",
                                    IT: "it",
                                    ES: "es",
                                    FI: "fi",
                                    AE: "ae",
                                    SA: "sa",
                                    QA: "qa",
                                };
                                const flagIso = isoMap[c.code];
                                return (
                                    <button
                                        key={c.code}
                                        type="button"
                                        onClick={() => handleCountryChange(c.code)}
                                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                                            active
                                                ? "bg-emerald-600 text-white border-emerald-700 shadow-md scale-[1.03]"
                                                : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100"
                                        }`}
                                    >
                                        {flagIso ? (
                                            <img
                                                src={`https://flagcdn.com/w20/${flagIso}.png`}
                                                alt={c.label}
                                                className="w-4 h-3 rounded-[2px] object-cover shrink-0"
                                            />
                                        ) : (
                                            <span>{c.flag}</span>
                                        )}
                                        <span>{c.label}</span>
                                        <span
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                                                active ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                                            }`}
                                        >
                                            {c.total.toLocaleString("fr-FR")}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Région + Ville + Recherche Mot-clé */}
                        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                            <div>
                                <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
                                    2️⃣ Région / Province / État
                                </label>
                                <select
                                    value={selectedRegion}
                                    onChange={(e) => handleRegionChange(e.target.value)}
                                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                >
                                    <option value="ALL">Toutes les régions ({regions.length})</option>
                                    {regions.map((r) => (
                                        <option key={r.name} value={r.name}>
                                            {r.name} ({r.count})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
                                    3️⃣ Ville (Menu ou saisie directe)
                                </label>
                                <div className="relative">
                                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-emerald-600" />
                                    <input
                                        list="apify-cities-datalist"
                                        type="text"
                                        placeholder="Ex: Marseille, Montréal, Miami, Bruxelles..."
                                        value={selectedCity}
                                        onChange={(e) => {
                                            setSelectedCity(e.target.value);
                                            setPage(1);
                                        }}
                                        className="w-full pl-9 pr-7 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                    {selectedCity && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedCity("");
                                                setPage(1);
                                            }}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                    <datalist id="apify-cities-datalist">
                                        {cities.map((c) => (
                                            <option key={c.name} value={c.name}>
                                                {c.name} ({c.count} sociétés)
                                            </option>
                                        ))}
                                    </datalist>
                                </div>
                            </div>

                            <div className="sm:col-span-2 flex gap-2">
                                <div className="relative flex-1">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-600" />
                                    <input
                                        type="text"
                                        placeholder="Recherche instantanée : Entreprise, Site web, Tél, Email, Ville, Code postal..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSearchQuery("");
                                                setDebouncedQuery("");
                                                setPage(1);
                                            }}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                                <Button
                                    type="submit"
                                    className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-extrabold text-xs rounded-xl px-5 shadow-md"
                                >
                                    🔍 Filtrer
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* BARRE DE FILTRES MÉTIERS (SITE WEB, FACEBOOK, AVIS, CONTACT, TRI) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
                    <div>
                        <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1 flex items-center gap-1">
                            <Filter className="h-3 w-3 text-orange-500" /> Présence Site Web & Réseaux
                        </label>
                        <select
                            value={webFilter}
                            onChange={(e) => {
                                setWebFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                        >
                            <option value="ALL">🌐 Toutes présences web</option>
                            <option value="NO_WEBSITE">🔥 SANS site internet (Cibles Or)</option>
                            <option value="FACEBOOK_ONLY">📱 Page Facebook uniquement (0 site)</option>
                            <option value="HAS_WEBSITE">✅ Avec site internet actif</option>
                            <option value="HAS_FACEBOOK">📘 Avec page Facebook détectée</option>
                            <option value="HAS_LINKEDIN">💼 Avec page LinkedIn détectée</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">
                            ⭐ Avis & Note Google Maps
                        </label>
                        <select
                            value={reviewsFilter}
                            onChange={(e) => {
                                setReviewsFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                        >
                            <option value="ALL">⭐ Tous nombres d&apos;avis</option>
                            <option value="ZERO_REVIEWS">⚠️ 0 avis Google (Invisible localement)</option>
                            <option value="FEW_REVIEWS">📈 Peu d&apos;avis (1 à 9 avis)</option>
                            <option value="GOOD_REVIEWS">👍 Bien implanté (10 à 49 avis)</option>
                            <option value="HIGH_VOLUME">🏆 Leaders locaux (50+ avis)</option>
                            <option value="LOW_RATING">🛡️ Note &lt; 4.2★ (Image à renforcer)</option>
                            <option value="TOP_RATED">💎 Top notés (4.6★+ et 10+ avis)</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">
                            📞 Coordonnées Directes
                        </label>
                        <select
                            value={contactFilter}
                            onChange={(e) => {
                                setContactFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                        >
                            <option value="ALL">📋 Toutes les fiches</option>
                            <option value="WITH_PHONE">📞 Avec Téléphone direct</option>
                            <option value="WITH_EMAIL">📧 Avec Email direct</option>
                            <option value="WITH_VERIFIED_EMAIL">✅ Email Vérifié DNS (MX OK)</option>
                            <option value="PHONE_AND_EMAIL">🎯 Téléphone + Email</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">
                            ⚡ Tri des Entreprises
                        </label>
                        <select
                            value={sortBy}
                            onChange={(e) => {
                                setSortBy(e.target.value);
                                setPage(1);
                            }}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                        >
                            <option value="PRIORITY">🔥 Opportunité Commerciale (Sans site en 1er)</option>
                            <option value="REVIEWS_DESC">💬 Plus grand nombre d&apos;avis</option>
                            <option value="REVIEWS_ASC">📉 Moins d&apos;avis en premier</option>
                            <option value="RATING_DESC">⭐ Meilleure note Google</option>
                            <option value="RATING_ASC">🛡️ Note la plus basse en premier</option>
                            <option value="NAME_ASC">🔤 Ordre alphabétique (A-Z)</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* BARRE D'INDICATEURS RAPIDES CLIQUABLES */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <button
                    type="button"
                    onClick={() => {
                        setWebFilter("ALL");
                        setContactFilter("ALL");
                        setPage(1);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        webFilter === "ALL" && contactFilter === "ALL"
                            ? "bg-slate-900 text-white border-slate-900 shadow-md"
                            : "bg-white border-slate-200 hover:border-slate-400"
                    }`}
                >
                    <div className={`text-[11px] font-bold ${webFilter === "ALL" && contactFilter === "ALL" ? "text-slate-300" : "text-slate-500"}`}>
                        🏢 Sociétés sélectionnées
                    </div>
                    <div className="text-xl font-black mt-0.5 font-mono">{kpis.totalMatches.toLocaleString("fr-FR")}</div>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setWebFilter(webFilter === "NO_WEBSITE" ? "ALL" : "NO_WEBSITE");
                        setPage(1);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        webFilter === "NO_WEBSITE"
                            ? "bg-orange-600 text-white border-orange-700 shadow-md"
                            : "bg-orange-50/70 border-orange-200 text-orange-950 hover:bg-orange-100"
                    }`}
                >
                    <div className={`text-[11px] font-extrabold flex items-center gap-1 ${webFilter === "NO_WEBSITE" ? "text-orange-100" : "text-orange-800"}`}>
                        <Flame className="h-3.5 w-3.5" /> Sans Site Web
                    </div>
                    <div className="text-xl font-black mt-0.5 font-mono">{kpis.noWebsiteCount.toLocaleString("fr-FR")}</div>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setWebFilter(webFilter === "FACEBOOK_ONLY" ? "ALL" : "FACEBOOK_ONLY");
                        setPage(1);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        webFilter === "FACEBOOK_ONLY"
                            ? "bg-indigo-600 text-white border-indigo-700 shadow-md"
                            : "bg-indigo-50/70 border-indigo-200 text-indigo-950 hover:bg-indigo-100"
                    }`}
                >
                    <div className={`text-[11px] font-extrabold ${webFilter === "FACEBOOK_ONLY" ? "text-indigo-100" : "text-indigo-800"}`}>
                        📱 Facebook Uniquement
                    </div>
                    <div className="text-xl font-black mt-0.5 font-mono">{kpis.facebookOnlyCount.toLocaleString("fr-FR")}</div>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setContactFilter(contactFilter === "WITH_EMAIL" ? "ALL" : "WITH_EMAIL");
                        setPage(1);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        contactFilter === "WITH_EMAIL"
                            ? "bg-blue-600 text-white border-blue-700 shadow-md"
                            : "bg-blue-50/70 border-blue-200 text-blue-950 hover:bg-blue-100"
                    }`}
                >
                    <div className={`text-[11px] font-extrabold ${contactFilter === "WITH_EMAIL" ? "text-blue-100" : "text-blue-800"}`}>
                        📧 Avec Email Direct
                    </div>
                    <div className="text-xl font-black mt-0.5 font-mono">{kpis.withEmailCount.toLocaleString("fr-FR")}</div>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setContactFilter(contactFilter === "WITH_PHONE" ? "ALL" : "WITH_PHONE");
                        setPage(1);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        contactFilter === "WITH_PHONE"
                            ? "bg-emerald-600 text-white border-emerald-700 shadow-md"
                            : "bg-emerald-50/70 border-emerald-200 text-emerald-950 hover:bg-emerald-100"
                    }`}
                >
                    <div className={`text-[11px] font-extrabold ${contactFilter === "WITH_PHONE" ? "text-emerald-100" : "text-emerald-800"}`}>
                        📞 Avec Téléphone
                    </div>
                    <div className="text-xl font-black mt-0.5 font-mono">{kpis.withPhoneCount.toLocaleString("fr-FR")}</div>
                </button>
            </div>

            {/* GRILLE DE FICHES D'ENTREPRISES */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200">
                    <Loader2 className="h-9 w-9 animate-spin text-[#D59B2B] mb-3" />
                    <span className="text-xs font-bold text-slate-500">Chargement des fiches Google Maps vérifiées...</span>
                </div>
            ) : companies.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 space-y-3 shadow-sm">
                    <Building2 className="h-12 w-12 mx-auto text-slate-400" />
                    <h3 className="text-lg font-bold text-slate-800">Aucune société trouvée</h3>
                    <p className="text-xs">Essayez de modifier votre région, votre ville ou vos filtres.</p>
                    <Button onClick={handleResetFilters} variant="outline" className="text-xs font-bold">
                        Réinitialiser les filtres
                    </Button>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {companies.map((comp) => {
                            const style = getDiagnosticStyle(comp.salesDiagnostic.level);
                            return (
                                <div
                                    key={comp.id}
                                    className={`bg-white border-2 ${style.cardBorder} rounded-2xl overflow-hidden hover:shadow-xl transition-all flex flex-col justify-between shadow-sm group`}
                                >
                                    <div>
                                        {/* Bandeau Indicateur d'Opportunité ou Déjà Client */}
                                        {comp.isAlreadyClient ? (
                                            <div className="bg-emerald-600 text-white px-4 py-2 flex items-center justify-between gap-2 text-[11px] font-extrabold">
                                                <span>✅ DÉJÀ CLIENT GAINABLE — NE PAS APPELER</span>
                                                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white font-mono text-[10px] shrink-0">
                                                    CLIENT ACTIF
                                                </span>
                                            </div>
                                        ) : (
                                            <div className={`${style.banner} px-4 py-2 flex items-center justify-between gap-2 text-[11px] font-extrabold`}>
                                                <span className="truncate">{comp.salesDiagnostic.badge}</span>
                                                <span className="px-2 py-0.5 rounded-full bg-black/20 text-white font-mono text-[10px] shrink-0">
                                                    {comp.salesDiagnostic.score}/100
                                                </span>
                                            </div>
                                        )}

                                        <div className="p-5 space-y-3.5">
                                            {/* Titre, Pays/Région/Ville & Note Google */}
                                            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 mb-0.5">
                                                        <span>{comp.countryFlag}</span>
                                                        <span className="truncate">
                                                            {comp.countryLabel} {comp.region ? `• ${comp.region}` : ""}
                                                        </span>
                                                    </div>
                                                    <h3 className="font-extrabold text-[#1F2D3D] text-base group-hover:text-[#D59B2B] transition-colors leading-snug break-words">
                                                        {comp.name}
                                                    </h3>
                                                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 mt-1 font-semibold">
                                                        <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                                        <span>
                                                            {comp.city || "Ville N/A"}
                                                            {comp.postalCode ? ` (${comp.postalCode})` : ""}
                                                        </span>
                                                    </div>
                                                    {comp.sector && (
                                                        <span className="inline-block mt-1.5 text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                                                            🛠️ {comp.sector}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Avis Google + Lien Fiche Maps */}
                                                <div className="flex flex-col items-end gap-1.5 shrink-0">
                                                    {comp.googleRating && comp.googleRating > 0 ? (
                                                        <div className="bg-amber-50 border border-amber-300 text-amber-950 text-xs font-black px-2.5 py-1 rounded-xl flex items-center gap-1">
                                                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                                                            <span>{comp.googleRating}</span>
                                                            <span className="text-[10px] font-bold text-amber-800">
                                                                ({comp.googleReviewsCount} avis)
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="bg-red-50 border border-red-200 text-red-700 text-[10px] font-extrabold px-2 py-1 rounded-lg flex items-center gap-1">
                                                            <AlertTriangle className="h-3 w-3" /> 0 avis Google
                                                        </div>
                                                    )}
                                                    <a
                                                        href={comp.googleMapsUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-[10px] font-extrabold text-blue-600 hover:underline flex items-center gap-0.5"
                                                    >
                                                        📍 Fiche Maps <ExternalLink className="h-2.5 w-2.5" />
                                                    </a>
                                                </div>
                                            </div>

                                            {/* Détails Complets : Tél, Mail, Site Web, Facebook, LinkedIn, Adresse */}
                                            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 space-y-2 text-xs">
                                                {comp.phone ? (
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2 font-mono font-bold text-slate-900 min-w-0">
                                                            <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                                            <span className="truncate">{comp.phone}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1 shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => copyText(comp.phone!, `tel-${comp.id}`)}
                                                                className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:text-slate-800"
                                                                title="Copier le numéro"
                                                            >
                                                                {copiedId === `tel-${comp.id}` ? (
                                                                    <Check className="h-3 w-3 text-emerald-600" />
                                                                ) : (
                                                                    <Copy className="h-3 w-3" />
                                                                )}
                                                            </button>
                                                            {comp.isAlreadyClient ? (
                                                                <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-md font-bold">
                                                                    Déjà client
                                                                </span>
                                                            ) : (
                                                                <a
                                                                    href={`tel:${comp.phone}`}
                                                                    className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-300 px-2 py-0.5 rounded-md hover:bg-emerald-100 transition-colors font-bold"
                                                                >
                                                                    Appeler 📞
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="text-slate-400 italic text-[11px]">
                                                        📞 Téléphone non affiché (Vérifiable sur Google Live)
                                                    </div>
                                                )}

                                                {comp.email ? (
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-1.5 text-slate-800 min-w-0">
                                                            <Mail className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                                                            <a
                                                                href={`mailto:${comp.email}`}
                                                                className="truncate font-semibold hover:underline text-blue-700"
                                                            >
                                                                {comp.email}
                                                            </a>
                                                        </div>
                                                        <div className="flex items-center gap-1 shrink-0">
                                                            {comp.emailVerified && (
                                                                <span
                                                                    className="text-[9px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.5 rounded flex items-center gap-0.5"
                                                                    title="Serveur mail DNS MX vérifié"
                                                                >
                                                                    <ShieldCheck className="h-2.5 w-2.5" /> MX OK
                                                                </span>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => copyText(comp.email!, `mail-${comp.id}`)}
                                                                className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:text-slate-800"
                                                                title="Copier l'email"
                                                            >
                                                                {copiedId === `mail-${comp.id}` ? (
                                                                    <Check className="h-3 w-3 text-emerald-600" />
                                                                ) : (
                                                                    <Copy className="h-3 w-3" />
                                                                )}
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="text-slate-400 text-[11px]">📧 Pas d&apos;email détecté</div>
                                                )}

                                                <div className="pt-1 border-t border-slate-200/70 flex flex-wrap items-center gap-1.5">
                                                    {comp.hasWebsite && comp.websiteUrl ? (
                                                        <a
                                                            href={
                                                                comp.websiteUrl.startsWith("http")
                                                                    ? comp.websiteUrl
                                                                    : `https://${comp.websiteUrl}`
                                                            }
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1 text-[11px] font-bold bg-white border border-slate-300 text-blue-700 hover:border-blue-400 px-2 py-0.5 rounded-md max-w-full truncate"
                                                        >
                                                            <Globe className="h-3 w-3 text-blue-600 shrink-0" />
                                                            <span className="truncate">
                                                                {comp.websiteUrl.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
                                                            </span>
                                                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                                        </a>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-orange-100 text-orange-900 border border-orange-300 px-2 py-0.5 rounded-md">
                                                            🔥 AUCUN SITE WEB
                                                        </span>
                                                    )}

                                                    {comp.facebookPageUrl ? (
                                                        <a
                                                            href={comp.facebookPageUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-md border ${
                                                                !comp.hasWebsite
                                                                    ? "bg-indigo-600 text-white border-indigo-700"
                                                                    : "bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100"
                                                            }`}
                                                        >
                                                            📘 Facebook ↗
                                                        </a>
                                                    ) : (
                                                        <span className="text-[10px] bg-slate-200/70 text-slate-500 px-2 py-0.5 rounded-md font-medium">
                                                            Sans Facebook
                                                        </span>
                                                    )}

                                                    {comp.linkedinUrl && (
                                                        <a
                                                            href={comp.linkedinUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1 text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 px-2 py-0.5 rounded-md"
                                                        >
                                                            💼 LinkedIn ↗
                                                        </a>
                                                    )}
                                                </div>

                                                {comp.address && (
                                                    <div className="text-[11px] text-slate-500 truncate pt-0.5" title={comp.address}>
                                                        📍 {comp.address}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Aide au discours commercial */}
                                            <div className={`rounded-xl p-3 border ${style.tipBox} space-y-1`}>
                                                <div className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1 opacity-85">
                                                    <MessageSquareQuote className="h-3.5 w-3.5 shrink-0" /> Aide au discours commercial :
                                                </div>
                                                <p className="text-[11px] leading-relaxed font-medium italic">
                                                    {comp.salesDiagnostic.discourseTip}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* BOUTONS D'ACTION & STATUT D'ATTRIBUTION CRM — IDENTIQUES À LA BASE LOCALE */}
                                    <div className="px-5 pb-5 pt-2 space-y-2 border-t border-slate-100">
                                        <button
                                            type="button"
                                            onClick={() => handleOpenGoogleBrowser(comp)}
                                            className="w-full py-2.5 px-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                        >
                                            <SearchCheck className="h-4 w-4 text-blue-600" />
                                            Vérification & Aperçu Google Live 🌐
                                        </button>

                                        {comp.isAlreadyClient ? (
                                            <div className="w-full py-2.5 px-3 bg-emerald-50 border-2 border-emerald-500 text-emerald-800 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 cursor-not-allowed">
                                                ✅ Déjà client Gainable — Ne pas appeler
                                            </div>
                                        ) : comp.isLocked ? (
                                            <div className="w-full py-2.5 px-3 bg-slate-100 border border-slate-300 text-slate-500 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-not-allowed">
                                                🔒 Attribué à {comp.assignedTo || "autre commercial"}{" "}
                                                {comp.daysRemaining ? `(${comp.daysRemaining}j)` : ""}
                                            </div>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenQuickModal(comp)}
                                                    className="w-full py-2.5 px-3 bg-[#D59B2B] hover:bg-[#b88622] text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                                                >
                                                    <PlusCircle className="h-4 w-4" />
                                                    Qualifier & Ajouter à mes prospects CRM
                                                </button>

                                                {comp.isAssignedToMe &&
                                                    (() => {
                                                        const info = comp.myProspectInfo;
                                                        const statusMap: Record<string, { label: string; badgeClass: string }> = {
                                                            VENTE_EFFECTUEE: {
                                                                label: "🏆 Vente effectuée (Client inscrit via moi)",
                                                                badgeClass: "bg-emerald-600 text-white border-emerald-700",
                                                            },
                                                            INTERESSE: {
                                                                label: "🤝 Statut : Intéressé / À relancer",
                                                                badgeClass: "bg-blue-100 text-blue-900 border-blue-300",
                                                            },
                                                            CONTACTE: {
                                                                label: "📞 Statut : Contacté",
                                                                badgeClass: "bg-sky-100 text-sky-900 border-sky-300",
                                                            },
                                                            REFUSE: {
                                                                label: "❌ Statut : Refusé / Non intéressé",
                                                                badgeClass: "bg-red-100 text-red-900 border-red-300",
                                                            },
                                                            NE_PLUS_DEMARCHER: {
                                                                label: "🚫 Statut : Ne plus démarcher",
                                                                badgeClass: "bg-slate-200 text-slate-800 border-slate-400",
                                                            },
                                                            NON_CONTACTE: {
                                                                label: "⏳ Statut : En attente / Absent",
                                                                badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
                                                            },
                                                        };
                                                        const effectiveStatus = info?.lastSale
                                                            ? "VENTE_EFFECTUEE"
                                                            : info?.status || "CONTACTE";
                                                        const st = statusMap[effectiveStatus] || {
                                                            label: `Statut : ${effectiveStatus}`,
                                                            badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
                                                        };
                                                        const bracketMatch = info?.commentaire?.match(/\[(.*?)\]/);
                                                        const callTag = bracketMatch ? bracketMatch[1] : null;
                                                        const displayNote = [info?.noteRdv, callTag].filter(Boolean).join(" • ");

                                                        return (
                                                            <div className="w-full p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-900 text-[11px] rounded-xl space-y-1.5 shadow-xs">
                                                                <div className="font-extrabold flex items-center justify-between text-emerald-800">
                                                                    <span className="flex items-center gap-1">
                                                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                                                        Attribué par moi {comp.assignedTo ? `(${comp.assignedTo})` : ""}
                                                                    </span>
                                                                    {info?.createdAt && (
                                                                        <span className="text-[10px] font-medium text-emerald-700">
                                                                            le {new Date(info.createdAt).toLocaleDateString("fr-FR")}
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <div
                                                                    className={`px-2 py-1 rounded-lg border font-bold text-[11px] flex items-center justify-between ${st.badgeClass}`}
                                                                >
                                                                    <span>{st.label}</span>
                                                                    {info?.daysRemaining !== undefined && (
                                                                        <span className="text-[10px]">⏱️ {info.daysRemaining}j</span>
                                                                    )}
                                                                </div>

                                                                {(info?.lastSale || effectiveStatus === "VENTE_EFFECTUEE") && (
                                                                    <div className="font-extrabold text-emerald-950 bg-emerald-200/80 border border-emerald-400 px-2 py-1 rounded-lg flex items-center justify-between">
                                                                        <span>
                                                                            💳 Acheté le{" "}
                                                                            {new Date(
                                                                                info?.lastSale?.dateVente || info?.updatedAt
                                                                            ).toLocaleDateString("fr-FR")}
                                                                        </span>
                                                                        {info?.lastSale?.montant && (
                                                                            <span className="bg-emerald-800 text-white px-1.5 py-0.5 rounded text-[10px]">
                                                                                {info.lastSale.montant} € HT
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}

                                                                {info?.dateRdv && (
                                                                    <div className="font-bold text-amber-900 bg-amber-100/90 border border-amber-300 px-2 py-1 rounded-lg flex items-center gap-1.5">
                                                                        <Calendar className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                                                                        <span>
                                                                            Relance prévue le{" "}
                                                                            {new Date(info.dateRdv).toLocaleDateString("fr-FR")}
                                                                            {info?.heureRdv ? ` à ${info.heureRdv}` : ""}
                                                                        </span>
                                                                    </div>
                                                                )}

                                                                {displayNote && (
                                                                    <div className="text-[10px] text-slate-800 bg-white/90 px-2 py-1 rounded border border-emerald-200 font-medium break-words">
                                                                        📝 Note : {displayNote}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })()}
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* PAGINATION */}
                    {totalPages > 1 && (
                        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
                            <span className="text-xs font-bold text-slate-600">
                                Page <strong className="text-slate-900">{page}</strong> sur{" "}
                                <strong className="text-slate-900">{totalPages}</strong> ({kpis.totalMatches.toLocaleString("fr-FR")} sociétés)
                            </span>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    className="text-xs font-bold gap-1"
                                >
                                    <ChevronLeft className="h-4 w-4" /> Précédent
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    className="text-xs font-bold gap-1"
                                >
                                    Suivant <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* ========================================================================
                FENÊTRE NAVIGATEUR GOOGLE LIVE + QUALIFICATION CÔTE À CÔTE
                (MÊME CONFIGURATION EXACTE QUE SUR LA BASE LOCALE)
               ======================================================================== */}
            {googleSearchCompany && (
                <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
                    <div className="bg-white border border-slate-300 rounded-2xl max-w-6xl w-full shadow-2xl overflow-hidden flex flex-col h-[90vh]">
                        {/* Barre supérieure style navigateur macOS */}
                        <div className="bg-slate-200 border-b border-slate-300 p-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1.5">
                                    <span className="w-3 h-3 bg-red-500 rounded-full inline-block"></span>
                                    <span className="w-3 h-3 bg-yellow-500 rounded-full inline-block"></span>
                                    <span className="w-3 h-3 bg-green-500 rounded-full inline-block"></span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setIframeResetKey((prev) => prev + 1)}
                                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                                    title="Précédent / Revenir à la recherche initiale"
                                >
                                    <ArrowLeft className="h-3.5 w-3.5 text-blue-600" />
                                    <span>Précédent</span>
                                </button>

                                {/* Onglets internes du navigateur : Google Live vs Aperçu du Site Web */}
                                <div className="flex items-center gap-1 bg-slate-300/70 p-0.5 rounded-lg">
                                    <button
                                        type="button"
                                        onClick={() => setBrowserTab("GOOGLE")}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition-all cursor-pointer ${
                                            browserTab === "GOOGLE"
                                                ? "bg-white text-blue-700 shadow-xs"
                                                : "text-slate-700 hover:text-slate-900"
                                        }`}
                                    >
                                        🔍 Google Live
                                    </button>
                                    {googleSearchCompany.websiteUrl && (
                                        <button
                                            type="button"
                                            onClick={() => setBrowserTab("WEBSITE")}
                                            className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition-all cursor-pointer ${
                                                browserTab === "WEBSITE"
                                                    ? "bg-white text-emerald-700 shadow-xs"
                                                    : "text-slate-700 hover:text-slate-900"
                                            }`}
                                        >
                                            🖥️ Aperçu Site Web
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <a
                                    href={googleSearchCompany.googleMapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-sm"
                                >
                                    📍 Fiche Maps <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                                <a
                                    href={`https://www.google.com/search?q=${encodeURIComponent(
                                        customBrowserQuery || `${googleSearchCompany.name} ${googleSearchCompany.city || ""}`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all shadow-sm"
                                >
                                    Ouvrir sur Google.com <ExternalLink className="h-3.5 w-3.5" />
                                </a>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setGoogleSearchCompany(null);
                                        setSelectedCompany(null);
                                    }}
                                    className="text-slate-500 hover:text-slate-800 p-1 cursor-pointer"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>

                        {/* VUE 2 COLONNES : GAUCHE = ÉCRAN NAVIGATEUR LIVE (7 COLS), DROITE = FICHE & ATTRIBUTION CRM (5 COLS) */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 flex-1 overflow-hidden">
                            {/* GAUCHE (7 COLS) : NAVIGATEUR INTÉGRÉ */}
                            <div className="lg:col-span-7 bg-slate-100 border-r border-slate-200 flex flex-col h-full overflow-hidden">
                                <div className="bg-slate-200 border-b border-slate-300 px-3 py-2 flex items-center gap-2 text-xs font-mono text-slate-700 shrink-0">
                                    <Globe className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                                    {browserTab === "GOOGLE" ? (
                                        <input
                                            type="text"
                                            value={customBrowserQuery}
                                            onChange={(e) => setCustomBrowserQuery(e.target.value)}
                                            className="flex-1 px-2.5 py-1 bg-white border border-slate-300 rounded-md text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="Rechercher en direct sur Google..."
                                        />
                                    ) : (
                                        <span className="truncate flex-1 font-semibold text-emerald-800">
                                            {googleSearchCompany.websiteUrl}
                                        </span>
                                    )}
                                </div>

                                <div className="flex-1 w-full relative bg-white">
                                    {browserTab === "GOOGLE" ? (
                                        <iframe
                                            key={`google-${googleSearchCompany.id}-${customBrowserQuery}-${iframeResetKey}`}
                                            src={`https://www.google.com/search?q=${encodeURIComponent(
                                                customBrowserQuery || `${googleSearchCompany.name} ${googleSearchCompany.city || ""}`
                                            )}&igu=1`}
                                            className="w-full h-full border-0"
                                            title={`Google Search Live - ${googleSearchCompany.name}`}
                                        />
                                    ) : (
                                        <iframe
                                            key={`web-${googleSearchCompany.id}-${iframeResetKey}`}
                                            src={
                                                googleSearchCompany.websiteUrl?.startsWith("http")
                                                    ? googleSearchCompany.websiteUrl
                                                    : `https://${googleSearchCompany.websiteUrl}`
                                            }
                                            className="w-full h-full border-0"
                                            title={`Aperçu Site - ${googleSearchCompany.name}`}
                                        />
                                    )}
                                </div>
                            </div>

                            {/* DROITE (5 COLS) : FICHE ENRICHIE APIFY + DISCOURS + ATTRIBUTION COMPTE COMMERCIAL */}
                            <div className="lg:col-span-5 bg-white p-6 overflow-y-auto space-y-5 flex flex-col justify-between">
                                <div className="space-y-4">
                                    {/* Fiche Entreprise Complète */}
                                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="text-[11px] font-bold text-slate-500">
                                                    {googleSearchCompany.countryFlag} {googleSearchCompany.countryLabel}{" "}
                                                    {googleSearchCompany.region ? `• ${googleSearchCompany.region}` : ""}
                                                </div>
                                                <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                                                    {googleSearchCompany.name}
                                                </h3>
                                            </div>
                                            {googleSearchCompany.googleRating ? (
                                                <div className="bg-amber-100 border border-amber-300 px-2 py-1 rounded-lg text-amber-900 text-xs font-bold flex items-center gap-1 shrink-0">
                                                    ⭐ {googleSearchCompany.googleRating} ({googleSearchCompany.googleReviewsCount} avis)
                                                </div>
                                            ) : (
                                                <div className="bg-red-50 border border-red-200 px-2 py-1 rounded-lg text-red-700 text-[11px] font-bold shrink-0">
                                                    0 avis Google
                                                </div>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-2 border-t border-slate-200">
                                            <div>
                                                <span className="font-bold text-slate-800">Ville :</span> {googleSearchCompany.city || "-"}{" "}
                                                {googleSearchCompany.postalCode ? `(${googleSearchCompany.postalCode})` : ""}
                                            </div>
                                            <div>
                                                <span className="font-bold text-slate-800">Spécialité :</span>{" "}
                                                {googleSearchCompany.sector || "CVC / Climatisation"}
                                            </div>
                                            <div className="col-span-2">
                                                <span className="font-bold text-slate-800">Adresse :</span>{" "}
                                                {googleSearchCompany.address || "Voir fiche Maps"}
                                            </div>
                                        </div>

                                        {/* Liens rapides Tél / Facebook / LinkedIn */}
                                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                                            {googleSearchCompany.phone && (
                                                <a
                                                    href={`tel:${googleSearchCompany.phone}`}
                                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-2.5 py-1 rounded-md text-[11px]"
                                                >
                                                    📞 Appeler {googleSearchCompany.phone}
                                                </a>
                                            )}
                                            {googleSearchCompany.facebookPageUrl && (
                                                <a
                                                    href={googleSearchCompany.facebookPageUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold px-2.5 py-1 rounded-md text-[11px]"
                                                >
                                                    📘 Page Facebook ↗
                                                </a>
                                            )}
                                            {googleSearchCompany.linkedinUrl && (
                                                <a
                                                    href={googleSearchCompany.linkedinUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="bg-sky-50 border border-sky-200 text-sky-800 font-bold px-2.5 py-1 rounded-md text-[11px]"
                                                >
                                                    💼 LinkedIn ↗
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* Encadré Indicateur & Discours Commercial */}
                                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-1.5 text-amber-950 text-xs">
                                        <div className="font-extrabold flex items-center gap-1.5 text-amber-900">
                                            <Sparkles className="h-4 w-4 text-[#D59B2B]" /> {googleSearchCompany.salesDiagnostic.badge}
                                        </div>
                                        <p className="italic leading-relaxed text-[11px]">
                                            {googleSearchCompany.salesDiagnostic.discourseTip}
                                        </p>
                                    </div>

                                    {/* Formulaire d'Attribution au Compte Commercial */}
                                    {googleSearchCompany.isLocked ? (
                                        <div className="p-4 bg-slate-100 border border-slate-300 rounded-xl text-center text-xs font-bold text-slate-600">
                                            🔒 Cette fiche est déjà attribuée à {googleSearchCompany.assignedTo} (encore{" "}
                                            {googleSearchCompany.daysRemaining}j d&apos;exclusivité).
                                        </div>
                                    ) : (
                                        <div className="space-y-3 pt-1">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                                                        E-mail principal (Base APIFY) :
                                                    </label>
                                                    <input
                                                        type="email"
                                                        placeholder="ex: contact@entreprise.com"
                                                        value={contactEmail}
                                                        onChange={(e) => setContactEmail(e.target.value)}
                                                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D59B2B]"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                                                        E-mail sec. / Adresse à jour :
                                                    </label>
                                                    <input
                                                        type="email"
                                                        placeholder="ex: direction@entreprise.com"
                                                        value={secondaryEmail}
                                                        onChange={(e) => setSecondaryEmail(e.target.value)}
                                                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D59B2B]"
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                                                        Interlocuteur / Gérant :
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={contactName}
                                                        onChange={(e) => setContactName(e.target.value)}
                                                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                                                        Téléphone direct :
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={editPhone}
                                                        onChange={(e) => setEditPhone(e.target.value)}
                                                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-mono"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                                                    Site Web officiel / Page Facebook :
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="ex: www.entreprise.com"
                                                    value={editWebsite}
                                                    onChange={(e) => setEditWebsite(e.target.value)}
                                                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-mono"
                                                />
                                            </div>

                                            {renderCallOutcomeButtons()}

                                            {/* RDV & Rappel */}
                                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                                                <label className="text-[11px] font-extrabold text-slate-800 flex items-center gap-1.5">
                                                    <Calendar className="h-3.5 w-3.5 text-blue-600" /> Planifier un RDV / Rappel (Optionnel)
                                                </label>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <input
                                                        type="date"
                                                        value={dateRdv}
                                                        onChange={(e) => setDateRdv(e.target.value)}
                                                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium"
                                                    />
                                                    <input
                                                        type="time"
                                                        value={heureRdv}
                                                        onChange={(e) => setHeureRdv(e.target.value)}
                                                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium"
                                                    />
                                                </div>
                                                <input
                                                    type="text"
                                                    placeholder="Objet / Note du RDV..."
                                                    value={noteRdv}
                                                    onChange={(e) => setNoteRdv(e.target.value)}
                                                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {!googleSearchCompany.isLocked && (
                                    <div className="pt-4 border-t space-y-3">
                                        {addError && (
                                            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
                                                {addError}
                                            </div>
                                        )}
                                        {addSuccess && (
                                            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-bold">
                                                {addSuccess}
                                            </div>
                                        )}

                                        <Button
                                            type="button"
                                            onClick={handleConfirmAddProspect}
                                            disabled={adding}
                                            className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white font-extrabold text-xs py-3.5 rounded-xl shadow-md transition-all cursor-pointer"
                                        >
                                            {adding ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                "⚡ Valider & M'attribuer cette Fiche dans mon CRM"
                                            )}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================================
                MODALE RAPIDE D'ATTRIBUTION CRM (SANS NAVIGATEUR) — IDENTIQUE BASE LOCALE
               ======================================================================== */}
            {selectedCompany && !googleSearchCompany && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3 className="font-extrabold text-[#1F2D3D] text-lg flex items-center gap-2">
                                <PlusCircle className="h-5 w-5 text-[#D59B2B]" /> Qualifier &amp; M&apos;attribuer dans le CRM
                            </h3>
                            <button
                                type="button"
                                onClick={() => setSelectedCompany(null)}
                                className="text-slate-400 hover:text-slate-700 font-bold text-xl cursor-pointer"
                            >
                                ×
                            </button>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1">
                            <div className="font-extrabold text-slate-900 text-sm">
                                {selectedCompany.countryFlag} {selectedCompany.name}
                            </div>
                            <div className="text-slate-600">
                                {selectedCompany.city} {selectedCompany.region ? `• ${selectedCompany.region}` : ""} (
                                {selectedCompany.countryLabel})
                            </div>
                            {(editPhone || selectedCompany.phone) && (
                                <div className="text-emerald-700 font-bold">Tél : {editPhone || selectedCompany.phone}</div>
                            )}
                            <div className="text-[11px] text-amber-900 font-semibold pt-1">
                                {selectedCompany.salesDiagnostic.badge}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="text-[11px] font-bold uppercase text-slate-700 block mb-1">Interlocuteur :</label>
                                    <input
                                        type="text"
                                        value={contactName}
                                        onChange={(e) => setContactName(e.target.value)}
                                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900"
                                    />
                                </div>
                                <div>
                                    <label className="text-[11px] font-bold uppercase text-slate-700 block mb-1">Téléphone :</label>
                                    <input
                                        type="text"
                                        value={editPhone}
                                        onChange={(e) => setEditPhone(e.target.value)}
                                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 font-mono"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-[11px] font-bold uppercase text-slate-700 block mb-1">
                                    E-mail du contact (Optionnel) :
                                </label>
                                <input
                                    type="email"
                                    placeholder="ex: contact@entreprise.com"
                                    value={contactEmail}
                                    onChange={(e) => setContactEmail(e.target.value)}
                                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900"
                                />
                            </div>

                            {renderCallOutcomeButtons()}

                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                                <label className="text-[11px] font-extrabold text-slate-800 flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5 text-blue-600" /> Planifier un RDV / Rappel (Optionnel)
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        type="date"
                                        value={dateRdv}
                                        onChange={(e) => setDateRdv(e.target.value)}
                                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium"
                                    />
                                    <input
                                        type="time"
                                        value={heureRdv}
                                        onChange={(e) => setHeureRdv(e.target.value)}
                                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium"
                                    />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Objet / Note du RDV..."
                                    value={noteRdv}
                                    onChange={(e) => setNoteRdv(e.target.value)}
                                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium"
                                />
                            </div>
                        </div>

                        {addError && (
                            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">{addError}</div>
                        )}
                        {addSuccess && (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-bold">
                                {addSuccess}
                            </div>
                        )}

                        <div className="flex gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setSelectedCompany(null)}
                                className="w-1/2 border-slate-300 bg-white text-slate-700"
                            >
                                Annuler
                            </Button>
                            <Button
                                type="button"
                                onClick={handleConfirmAddProspect}
                                disabled={adding}
                                className="w-1/2 bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold cursor-pointer"
                            >
                                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : "Valider & M'attribuer"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
