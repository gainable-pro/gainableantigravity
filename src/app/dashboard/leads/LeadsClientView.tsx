"use client";

import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Calendar,
    Clock,
    Mail,
    MapPin,
    Phone,
    Search,
    FileText,
    CreditCard,
    Building2,
    Sparkles,
} from "lucide-react";

export interface SerializedLeadItem {
    id: string;
    type: string;
    nom: string;
    prenom: string | null;
    email: string;
    telephone: string;
    code_postal: string;
    ville: string;
    adresse: string | null;
    status: string;
    receivedAtIso: string;
    sourceChannel: string;
    isAirGEnergieSource: boolean;
    isBooking: boolean;
    projet: string;
    surface: string;
    message: string;
    scheduledAt: string;
    timeSlot: string;
    amountLabel: string;
    files: Array<{ name: string; url: string }>;
}

function formatParisFullDate(iso: string): string {
    try {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return iso;
        const datePart = new Intl.DateTimeFormat("fr-FR", {
            timeZone: "Europe/Paris",
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
        }).format(d);
        const timePart = new Intl.DateTimeFormat("fr-FR", {
            timeZone: "Europe/Paris",
            hour: "2-digit",
            minute: "2-digit",
        }).format(d);
        return `${datePart} à ${timePart.replace(":", "h")}`;
    } catch {
        return iso;
    }
}

function formatParisShortDate(iso: string): string {
    try {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return "";
        return new Intl.DateTimeFormat("fr-FR", {
            timeZone: "Europe/Paris",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(d);
    } catch {
        return "";
    }
}

function formatScheduledDate(raw: string, timeSlot?: string): string {
    if (!raw) return timeSlot || "";
    try {
        const d = new Date(raw);
        if (!isNaN(d.getTime())) {
            const formatted = new Intl.DateTimeFormat("fr-FR", {
                timeZone: "Europe/Paris",
                weekday: "short",
                day: "numeric",
                month: "long",
                year: "numeric",
            }).format(d);
            if (timeSlot) return `${formatted} (${timeSlot})`;
            const hm = new Intl.DateTimeFormat("fr-FR", {
                timeZone: "Europe/Paris",
                hour: "2-digit",
                minute: "2-digit",
            }).format(d);
            return `${formatted} à ${hm}`;
        }
    } catch {
        // fallback below
    }
    return timeSlot ? `${raw} (${timeSlot})` : raw;
}

export default function LeadsClientView({
    items,
    isAirGEnergieAccount,
}: {
    items: SerializedLeadItem[];
    isAirGEnergieAccount: boolean;
}) {
    const [filterTab, setFilterTab] = useState<"all" | "airg" | "booking" | "mail" | "gainable">("all");
    const [search, setSearch] = useState("");

    const hasAirGItems = useMemo(
        () => isAirGEnergieAccount || items.some((i) => i.isAirGEnergieSource),
        [items, isAirGEnergieAccount]
    );

    const counts = useMemo(() => {
        const airg = items.filter((i) => i.isAirGEnergieSource).length;
        const booking = items.filter((i) => i.isBooking).length;
        const mail = items.filter(
            (i) =>
                !i.isBooking &&
                (i.sourceChannel.toLowerCase().includes("mail") || i.isAirGEnergieSource)
        ).length;
        const gainable = items.filter((i) => !i.isAirGEnergieSource).length;
        return {
            all: items.length,
            airg,
            booking,
            mail,
            gainable,
        };
    }, [items]);

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((item) => {
            if (filterTab === "airg" && !item.isAirGEnergieSource) return false;
            if (filterTab === "booking" && !item.isBooking) return false;
            if (
                filterTab === "mail" &&
                (item.isBooking ||
                    !(
                        item.sourceChannel.toLowerCase().includes("mail") ||
                        item.isAirGEnergieSource
                    ))
            ) {
                return false;
            }
            if (filterTab === "gainable" && item.isAirGEnergieSource) return false;

            if (!q) return true;
            const haystack = [
                item.prenom,
                item.nom,
                item.email,
                item.telephone,
                item.ville,
                item.code_postal,
                item.adresse,
                item.projet,
                item.message,
                item.sourceChannel,
                formatParisShortDate(item.receivedAtIso),
                formatParisFullDate(item.receivedAtIso),
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return haystack.includes(q);
        });
    }, [items, filterTab, search]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-[#1F2D3D]">
                        {hasAirGItems
                            ? "Mes Demandes — Air G Énergie & Gainable.fr"
                            : "Mes Demandes (Leads)"}
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">
                        {hasAirGItems
                            ? "Centralisation en temps réel de toutes vos demandes reçues sur airgenergie.fr, par mail (contact@airgenergie.fr) et sur Gainable.fr, classées par date exacte de réception."
                            : "Retrouvez ici toutes vos demandes clients reçues via Gainable.fr avec leur date et heure exactes."}
                    </p>
                </div>
                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm w-full md:w-80">
                    <Search className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Rechercher nom, tél, ville, date..."
                        className="w-full text-sm outline-none bg-transparent text-slate-700 placeholder:text-slate-400"
                    />
                </div>
            </div>

            {/* Filter Tabs when Air G Énergie account */}
            {hasAirGItems && (
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setFilterTab("all")}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition border ${
                            filterTab === "all"
                                ? "bg-[#1F2D3D] text-white border-[#1F2D3D] shadow-sm"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                        Toutes les demandes ({counts.all})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterTab("airg")}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition border ${
                            filterTab === "airg"
                                ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                        Air G Énergie • Total ({counts.airg})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterTab("mail")}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition border ${
                            filterTab === "mail"
                                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                        Demandes par Mail ({counts.mail})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterTab("booking")}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition border ${
                            filterTab === "booking"
                                ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                        Réservations Site Air G ({counts.booking})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterTab("gainable")}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition border ${
                            filterTab === "gainable"
                                ? "bg-[#D59B2B] text-white border-[#D59B2B] shadow-sm"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                        Gainable.fr ({counts.gainable})
                    </button>
                </div>
            )}

            {/* List */}
            {filteredItems.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center text-slate-500">
                        Aucune demande trouvée pour ce filtre.
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4">
                    {filteredItems.map((lead) => {
                        const fullName = [lead.prenom, lead.nom]
                            .filter(Boolean)
                            .join(" ")
                            .trim();
                        const hasRealPhone =
                            lead.telephone &&
                            !lead.telephone.toLowerCase().includes("non renseign");
                        const hasRealEmail =
                            lead.email &&
                            !lead.email.toLowerCase().includes("non-renseigne@");

                        return (
                            <Card
                                key={lead.id}
                                className="overflow-hidden border-slate-200 shadow-sm hover:shadow-md transition-shadow"
                            >
                                <CardHeader className="bg-slate-50/90 border-b py-3.5 px-5">
                                    <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {/* Source Badge */}
                                            {lead.isAirGEnergieSource ? (
                                                lead.isBooking ? (
                                                    <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                                                        <Sparkles className="w-3 h-3 mr-1" />
                                                        {lead.sourceChannel}
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-blue-600 hover:bg-blue-700 text-white font-semibold">
                                                        <Mail className="w-3 h-3 mr-1" />
                                                        {lead.sourceChannel}
                                                    </Badge>
                                                )
                                            ) : (
                                                <Badge className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-semibold">
                                                    <Building2 className="w-3 h-3 mr-1" />
                                                    {lead.sourceChannel || "Gainable.fr"}
                                                </Badge>
                                            )}

                                            {/* Type Badge */}
                                            <Badge
                                                variant="outline"
                                                className="bg-white text-slate-700 border-slate-300 font-medium"
                                            >
                                                {lead.type.toUpperCase()}
                                            </Badge>

                                            {/* Client Name */}
                                            <span className="font-bold text-base text-[#1F2D3D] ml-1">
                                                {fullName}
                                            </span>
                                        </div>

                                        {/* Prominent Reception Date Badge */}
                                        <div className="flex flex-wrap items-center gap-2">
                                            <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-[#1F2D3D] px-3 py-1.5 rounded-md text-xs font-semibold shadow-xs">
                                                <Calendar className="w-3.5 h-3.5 text-[#D59B2B]" />
                                                <span>
                                                    Reçu le {formatParisFullDate(lead.receivedAtIso)}
                                                </span>
                                            </div>
                                            <span className="text-xs font-mono bg-slate-200/70 text-slate-700 px-2 py-1 rounded">
                                                {formatParisShortDate(lead.receivedAtIso)}
                                            </span>
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-4 pb-5 px-5 grid md:grid-cols-3 gap-6">
                                    {/* Left Column: Contact & Quick Actions */}
                                    <div className="space-y-3">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                            Coordonnées Client
                                        </p>
                                        <div className="text-sm space-y-1.5">
                                            <div className="flex items-center gap-2 font-medium text-slate-800">
                                                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                                                {hasRealPhone ? (
                                                    <a
                                                        href={`tel:${lead.telephone.replace(/\s+/g, "")}`}
                                                        className="hover:text-[#D59B2B] hover:underline"
                                                    >
                                                        {lead.telephone}
                                                    </a>
                                                ) : (
                                                    <span className="text-slate-400 italic">
                                                        Non renseigné
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2 text-slate-700 break-all">
                                                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                                                {hasRealEmail ? (
                                                    <a
                                                        href={`mailto:${lead.email}`}
                                                        className="text-[#D59B2B] font-medium hover:underline"
                                                    >
                                                        {lead.email}
                                                    </a>
                                                ) : (
                                                    <span className="text-slate-400 italic">
                                                        Email non renseigné
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-start gap-2 text-slate-600">
                                                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                                <div>
                                                    {lead.adresse && (
                                                        <p className="font-medium text-slate-700">
                                                            {lead.adresse}
                                                        </p>
                                                    )}
                                                    <p>
                                                        {lead.ville}{" "}
                                                        {lead.code_postal ? `(${lead.code_postal})` : ""}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex flex-wrap gap-2 pt-1">
                                            {hasRealPhone && (
                                                <a
                                                    href={`tel:${lead.telephone.replace(/\s+/g, "")}`}
                                                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md bg-[#1F2D3D] text-white hover:bg-slate-800 transition"
                                                >
                                                    <Phone className="w-3.5 h-3.5" />
                                                    Appeler
                                                </a>
                                            )}
                                            {hasRealEmail && (
                                                <a
                                                    href={`mailto:${lead.email}?subject=${encodeURIComponent(
                                                        `Votre demande Air G Énergie — ${lead.projet || "Climatisation"}`
                                                    )}`}
                                                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition"
                                                >
                                                    <Mail className="w-3.5 h-3.5" />
                                                    Répondre par mail
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right 2 Columns: Project Details, Scheduled Date, Message, Attachments */}
                                    <div className="space-y-3 md:col-span-2">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                            Détails de la Demande
                                        </p>

                                        <div className="flex flex-wrap gap-2">
                                            {lead.projet && (
                                                <Badge
                                                    variant="outline"
                                                    className="bg-amber-50/70 text-amber-900 border-amber-200 font-semibold"
                                                >
                                                    {lead.projet}
                                                </Badge>
                                            )}
                                            {lead.surface && (
                                                <Badge variant="outline">
                                                    Surface : {lead.surface} m²
                                                </Badge>
                                            )}
                                            {(lead.scheduledAt || lead.timeSlot) && (
                                                <Badge
                                                    variant="outline"
                                                    className="bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold flex items-center gap-1"
                                                >
                                                    <Clock className="w-3 h-3" />
                                                    Intervention :{" "}
                                                    {formatScheduledDate(
                                                        lead.scheduledAt,
                                                        lead.timeSlot
                                                    )}
                                                </Badge>
                                            )}
                                            {lead.amountLabel && (
                                                <Badge
                                                    variant="outline"
                                                    className="bg-blue-50 text-blue-800 border-blue-200 font-semibold flex items-center gap-1"
                                                >
                                                    <CreditCard className="w-3 h-3" />
                                                    {lead.amountLabel}
                                                </Badge>
                                            )}
                                        </div>

                                        {lead.message && (
                                            <div className="bg-slate-50 p-3.5 rounded-lg text-sm text-slate-700 whitespace-pre-line border border-slate-200/80 leading-relaxed">
                                                {lead.message}
                                            </div>
                                        )}

                                        {lead.files && lead.files.length > 0 && (
                                            <div className="pt-1 space-y-1.5">
                                                <p className="text-xs font-bold uppercase text-slate-400">
                                                    Documents & Factures
                                                </p>
                                                <div className="flex flex-wrap gap-2">
                                                    {lead.files.map((file, index) => (
                                                        <a
                                                            key={index}
                                                            href={file.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-xs font-medium inline-flex items-center gap-1.5 text-[#D59B2B] hover:underline bg-amber-50 px-3 py-1.5 rounded-md border border-amber-200"
                                                        >
                                                            <FileText className="w-3.5 h-3.5" />
                                                            {file.name}
                                                        </a>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
