"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface CountryMapItem {
    code: string;
    label: string;
    flag: string;
    total: number;
    withEmail: number;
    withPhone: number;
    noWebsite: number;
}

interface ApifyCountriesInteractiveMapProps {
    countries: CountryMapItem[];
    selectedCountry: string;
    onSelectCountry: (countryCode: string) => void;
    companies: any[];
    onOpenBrowser: (company: any) => void;
}

// Coordonnées centrales et niveau de zoom optimal pour chacun des pays extraits
const COUNTRY_COORDS: Record<string, { lat: number; lng: number; zoom: number; shortName: string }> = {
    FR: { lat: 46.6034, lng: 2.2137, zoom: 6, shortName: "France" },
    FR_DOM: { lat: 15.4, lng: -61.3, zoom: 6, shortName: "DOM-TOM" },
    BE: { lat: 50.6403, lng: 4.6667, zoom: 8, shortName: "Belgique" },
    CH: { lat: 46.8182, lng: 8.2275, zoom: 8, shortName: "Suisse" },
    MA: { lat: 32.2, lng: -6.8, zoom: 6, shortName: "Maroc" },
    ES: { lat: 40.2, lng: -3.7, zoom: 6, shortName: "Espagne" },
    IT: { lat: 42.6, lng: 12.6, zoom: 6, shortName: "Italie" },
    DE: { lat: 51.1657, lng: 10.4515, zoom: 6, shortName: "Allemagne" },
    GB: { lat: 54.0, lng: -2.2, zoom: 6, shortName: "Royaume-Uni" },
    FI: { lat: 62.2, lng: 25.7, zoom: 5, shortName: "Finlande" },
    CA_QC: { lat: 46.8139, lng: -71.208, zoom: 6, shortName: "Québec / CA-FR" },
    CA: { lat: 51.0, lng: -97.0, zoom: 4, shortName: "Canada EN" },
    US: { lat: 38.5, lng: -96.5, zoom: 4, shortName: "États-Unis" },
};

// Quelques coordonnées des grandes villes internationales pour placer fidèlement les pins d'entreprises
const MAJOR_CITY_COORDS: Record<string, [number, number]> = {
    paris: [48.8566, 2.3522],
    marseille: [43.2965, 5.3698],
    lyon: [45.764, 4.8357],
    toulouse: [43.6047, 1.4442],
    nice: [43.7102, 7.262],
    nantes: [47.2184, -1.5536],
    montpellier: [43.6108, 3.8767],
    strasbourg: [48.5734, 7.7521],
    bordeaux: [44.8378, -0.5792],
    lille: [50.6292, 3.0573],
    rennes: [48.1173, -1.6778],
    bruxelles: [50.8503, 4.3517],
    liège: [50.6326, 5.5797],
    antwerpen: [51.2194, 4.4025],
    genève: [46.2044, 6.1432],
    lausanne: [46.5197, 6.6323],
    zürich: [47.3769, 8.5417],
    casablanca: [33.5731, -7.5898],
    rabat: [34.0209, -6.8416],
    marrakech: [31.6295, -7.9811],
    madrid: [40.4168, -3.7038],
    barcelona: [41.3874, 2.1686],
    valencia: [39.4699, -0.3763],
    sevilla: [37.3891, -5.9845],
    milano: [45.4642, 9.19],
    roma: [41.9028, 12.4964],
    torino: [45.0703, 7.6869],
    napoli: [40.8518, 14.2681],
    berlin: [52.52, 13.405],
    hamburg: [53.5511, 9.9937],
    münchen: [48.1351, 11.582],
    köln: [50.9375, 6.9603],
    frankfurt: [50.1109, 8.6821],
    london: [51.5072, -0.1276],
    "central london": [51.5072, -0.1276],
    manchester: [53.4808, -2.2426],
    birmingham: [52.4862, -1.8904],
    glasgow: [55.8642, -4.2518],
    helsinki: [60.1699, 24.9384],
    tampere: [61.4978, 23.761],
    montréal: [45.5017, -73.5673],
    québec: [46.8139, -71.208],
    laval: [45.6066, -73.7124],
    gatineau: [45.4765, -75.7013],
    toronto: [43.6532, -79.3832],
    vancouver: [49.2827, -123.1207],
    calgary: [51.0447, -114.0719],
    edmonton: [53.5461, -113.4938],
    ottawa: [45.4215, -75.6972],
    winnipeg: [49.8951, -97.1384],
    miami: [25.7617, -80.1918],
    orlando: [28.5383, -81.3792],
    tampa: [27.9506, -82.4572],
    houston: [29.7604, -95.3698],
    dallas: [32.7767, -96.797],
    austin: [30.2672, -97.7431],
    "los angeles": [34.0522, -118.2437],
    "san diego": [32.7157, -117.1611],
    "san francisco": [37.7749, -122.4194],
    phoenix: [33.4484, -112.074],
};

export default function ApifyCountriesInteractiveMap({
    countries,
    selectedCountry,
    onSelectCountry,
    companies,
    onOpenBrowser,
}: ApifyCountriesInteractiveMapProps) {
    const mapRef = useRef<L.Map | null>(null);
    const layerGroupRef = useRef<L.LayerGroup | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [viewPreset, setViewPreset] = useState<"WORLD" | "EUROPE" | "AMERICA" | "SELECTED">("EUROPE");

    // Initialisation unique de la carte Leaflet
    useEffect(() => {
        if (typeof window === "undefined" || !containerRef.current) return;

        if (mapRef.current) return;

        if ((containerRef.current as any)._leaflet_id) {
            (containerRef.current as any)._leaflet_id = null;
        }

        const map = L.map(containerRef.current, {
            zoomControl: true,
            scrollWheelZoom: true,
        }).setView([47.0, 4.0], 4);

        L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            subdomains: "abcd",
            maxZoom: 18,
        }).addTo(map);

        const group = L.layerGroup().addTo(map);
        mapRef.current = map;
        layerGroupRef.current = group;

        return () => {
            if (mapRef.current) {
                try {
                    mapRef.current.remove();
                } catch {}
                mapRef.current = null;
                layerGroupRef.current = null;
            }
        };
    }, []);

    // Mise à jour de la caméra quand le pays sélectionné change
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (selectedCountry === "ALL") {
            map.flyTo([38.0, -25.0], 3, { duration: 0.9 });
            setViewPreset("WORLD");
        } else {
            const target = COUNTRY_COORDS[selectedCountry];
            if (target) {
                map.flyTo([target.lat, target.lng], target.zoom, { duration: 0.9 });
                setViewPreset("SELECTED");
            }
        }
    }, [selectedCountry]);

    // Rendu des bulles Pays + Pins Entreprises du pays actif
    useEffect(() => {
        const map = mapRef.current;
        const group = layerGroupRef.current;
        if (!map || !group) return;

        group.clearLayers();

        // 1. Marqueurs interactifs pour chacun des pays concernés
        for (const c of countries) {
            const coord = COUNTRY_COORDS[c.code];
            if (!coord) continue;

            const isActive = selectedCountry === c.code;
            const bgColor = isActive ? "#059669" : "#1F2D3D";
            const borderColor = isActive ? "#FBBF24" : "#ffffff";
            const scaleStyle = isActive ? "transform:scale(1.1);z-index:999;" : "";

            const countryBadge = L.divIcon({
                className: "apify-country-marker",
                html: `
                    <div style="
                        background:${bgColor};
                        color:white;
                        border:2.5px solid ${borderColor};
                        border-radius:999px;
                        padding:4px 10px;
                        box-shadow:0 4px 12px rgba(0,0,0,0.32);
                        display:inline-flex;
                        align-items:center;
                        gap:5px;
                        white-space:nowrap;
                        font-family:sans-serif;
                        font-weight:800;
                        font-size:11px;
                        cursor:pointer;
                        ${scaleStyle}
                    ">
                        <span style="font-size:14px;">${c.flag}</span>
                        <span>${coord.shortName}</span>
                        <span style="background:rgba(255,255,255,0.2);padding:1px 6px;border-radius:999px;font-size:10px;">
                            ${c.total.toLocaleString("fr-FR")}
                        </span>
                    </div>
                `,
                iconSize: [120, 30],
                iconAnchor: [60, 15],
            });

            const marker = L.marker([coord.lat, coord.lng], {
                icon: countryBadge,
                zIndexOffset: isActive ? 1000 : 500,
            }).addTo(group);

            marker.bindTooltip(
                `<div style="font-family:sans-serif;font-size:11px;padding:2px 4px;">
                    <strong>${c.flag} ${c.label}</strong><br/>
                    🏢 <b>${c.total.toLocaleString("fr-FR")}</b> sociétés Maps<br/>
                    🔥 <b>${c.noWebsite.toLocaleString("fr-FR")}</b> sans site web • 📧 <b>${c.withEmail.toLocaleString("fr-FR")}</b> emails
                </div>`,
                { direction: "top", offset: [0, -12] }
            );

            marker.on("click", () => {
                onSelectCountry(c.code);
            });
        }

        // 2. Si un pays précis est sélectionné, afficher les pins des sociétés affichées à l'écran
        if (selectedCountry !== "ALL" && companies && companies.length > 0) {
            const baseCoord = COUNTRY_COORDS[selectedCountry] || { lat: 46.6, lng: 2.2 };

            companies.slice(0, 36).forEach((comp, idx) => {
                const cityKey = (comp.city || "").toLowerCase().trim();
                const cityCenter = MAJOR_CITY_COORDS[cityKey] || [baseCoord.lat, baseCoord.lng];

                const angle = idx * 0.85;
                const radius = MAJOR_CITY_COORDS[cityKey] ? 0.02 + idx * 0.004 : 0.25 + idx * 0.05;
                const lat = cityCenter[0] + Math.sin(angle) * radius;
                const lng = cityCenter[1] + Math.cos(angle) * radius;

                const isHot = !comp.hasWebsite;
                const pinBg = comp.isAssignedToMe ? "#059669" : isHot ? "#EA580C" : "#D59B2B";

                const pinIcon = L.divIcon({
                    className: "apify-company-pin",
                    html: `<div style="background:${pinBg};width:22px;height:22px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:bold;cursor:pointer;">${isHot ? "🔥" : "📍"}</div>`,
                    iconSize: [22, 22],
                    iconAnchor: [11, 11],
                });

                const cMarker = L.marker([lat, lng], { icon: pinIcon, zIndexOffset: 200 }).addTo(group);

                const popupHtml = `
                    <div style="font-family:sans-serif;padding:4px;max-width:220px;">
                        <div style="font-weight:800;font-size:12px;color:#1F2D3D;">${comp.name}</div>
                        <div style="font-size:11px;color:#64748b;margin-top:1px;">${comp.countryFlag} ${comp.city || ""}</div>
                        ${
                            comp.googleRating
                                ? `<div style="color:#b45309;font-weight:bold;font-size:11px;margin-top:3px;">⭐ ${comp.googleRating}/5 (${comp.googleReviewsCount} avis)</div>`
                                : `<div style="color:#dc2626;font-weight:bold;font-size:10px;margin-top:3px;">⚠️ 0 avis Google</div>`
                        }
                        <div style="font-size:11px;color:#0f172a;margin-top:3px;">📞 ${comp.phone || "Non renseigné"}</div>
                        <div style="font-size:10px;font-weight:bold;color:${comp.hasWebsite ? "#2563eb" : "#ea580c"};margin-top:2px;">
                            ${comp.hasWebsite ? `🌐 ${comp.websiteUrl}` : "🔥 SANS SITE WEB"}
                        </div>
                        <button id="apify-map-open-${comp.id}" style="margin-top:7px;width:100%;background:#2563EB;color:white;border:none;padding:6px 8px;border-radius:7px;font-weight:800;font-size:11px;cursor:pointer;">
                            🌐 Aperçu Google Live & Qualifier
                        </button>
                    </div>
                `;

                cMarker.bindPopup(popupHtml);
                cMarker.on("popupopen", () => {
                    const btn = document.getElementById(`apify-map-open-${comp.id}`);
                    if (btn) {
                        btn.onclick = () => onOpenBrowser(comp);
                    }
                });
            });
        }
    }, [countries, selectedCountry, companies, onSelectCountry, onOpenBrowser]);

    const applyPreset = (preset: "WORLD" | "EUROPE" | "AMERICA") => {
        const map = mapRef.current;
        if (!map) return;
        setViewPreset(preset);
        if (preset === "WORLD") {
            map.flyTo([36.0, -28.0], 2, { duration: 0.8 });
        } else if (preset === "EUROPE") {
            map.flyTo([47.5, 6.0], 4, { duration: 0.8 });
        } else if (preset === "AMERICA") {
            map.flyTo([44.0, -92.0], 3, { duration: 0.8 });
        }
    };

    return (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-inner">
            {/* Barre supérieure de navigation rapide sur la carte */}
            <div className="bg-slate-900 text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold">
                    <span>🗺️ Carte Interactive des Pays APIFY</span>
                    <span className="text-[10px] font-normal text-slate-300 hidden sm:inline">
                        (Cliquez sur un pays ou un pin 🔥 pour filtrer et inspecter)
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => applyPreset("EUROPE")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            viewPreset === "EUROPE" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                    >
                        🇪🇺 Europe & Maroc
                    </button>
                    <button
                        type="button"
                        onClick={() => applyPreset("AMERICA")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            viewPreset === "AMERICA" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                    >
                        🌎 Canada & USA
                    </button>
                    <button
                        type="button"
                        onClick={() => applyPreset("WORLD")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            viewPreset === "WORLD" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                    >
                        🌍 Monde entier
                    </button>
                </div>
            </div>

            <div className="w-full h-[330px] relative z-0">
                <div ref={containerRef} className="w-full h-full" />
            </div>

            <div className="bg-white border-t border-slate-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <div className="flex items-center gap-3 font-semibold">
                    <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span> Pays actif
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-600 inline-block"></span> 🔥 Entreprise sans site web
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D59B2B] inline-block"></span> 📍 Entreprise avec site web
                    </span>
                </div>
                <span className="font-bold text-slate-800">
                    Sélection : <span className="text-emerald-700">{selectedCountry === "ALL" ? "Tous les pays" : selectedCountry}</span>
                </span>
            </div>
        </div>
    );
}
