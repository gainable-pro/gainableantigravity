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

// Coordonnées centrales, code ISO drapeau et niveau de zoom optimal pour chacun des pays extraits
const COUNTRY_COORDS: Record<string, { lat: number; lng: number; zoom: number; shortName: string; iso: string }> = {
    FR: { lat: 46.6034, lng: 2.2137, zoom: 5, shortName: "France", iso: "fr" },
    FR_DOM: { lat: 15.4, lng: -61.3, zoom: 6, shortName: "DOM-TOM", iso: "fr" },
    BE: { lat: 50.6403, lng: 4.6667, zoom: 7, shortName: "Belgique", iso: "be" },
    CH: { lat: 46.8182, lng: 8.2275, zoom: 7, shortName: "Suisse", iso: "ch" },
    MA: { lat: 32.2, lng: -6.8, zoom: 6, shortName: "Maroc", iso: "ma" },
    ES: { lat: 40.2, lng: -3.7, zoom: 6, shortName: "Espagne", iso: "es" },
    IT: { lat: 42.6, lng: 12.6, zoom: 6, shortName: "Italie", iso: "it" },
    DE: { lat: 51.1657, lng: 10.4515, zoom: 6, shortName: "Allemagne", iso: "de" },
    GB: { lat: 54.0, lng: -2.2, zoom: 6, shortName: "Royaume-Uni", iso: "gb" },
    FI: { lat: 62.2, lng: 25.7, zoom: 5, shortName: "Finlande", iso: "fi" },
    CA_QC: { lat: 46.8139, lng: -71.208, zoom: 6, shortName: "Québec / CA-FR", iso: "ca" },
    CA: { lat: 51.0, lng: -97.0, zoom: 4, shortName: "Canada EN", iso: "ca" },
    US: { lat: 38.5, lng: -96.5, zoom: 4, shortName: "États-Unis", iso: "us" },
    AE: { lat: 24.95, lng: 55.25, zoom: 7, shortName: "Émirats (UAE)", iso: "ae" },
    QA: { lat: 25.2854, lng: 51.531, zoom: 9, shortName: "Qatar", iso: "qa" },
    SA: { lat: 24.2, lng: 44.5, zoom: 5, shortName: "Arabie Saoudite", iso: "sa" },
};

// Coordonnées par région française / internationale pour placer les pins même sur les petites villes
const REGION_COORDS: Record<string, [number, number]> = {
    "île-de-france": [48.8566, 2.3522],
    "provence-alpes-côte d'azur": [43.5297, 5.4474],
    "auvergne-rhône-alpes": [45.764, 4.8357],
    "occitanie": [43.6047, 1.4442],
    "nouvelle-aquitaine": [44.8378, -0.5792],
    "hauts-de-france": [50.6292, 3.0573],
    "grand est": [48.5734, 7.7521],
    "bretagne": [48.1173, -1.6778],
    "pays de la loire": [47.2184, -1.5536],
    "normandie": [49.1829, -0.3707],
    "bourgogne-franche-comté": [47.322, 5.0415],
    "centre-val de loire": [47.9029, 1.9093],
    "corse": [42.0396, 9.0129],
    "guadeloupe": [16.265, -61.551],
    "martinique": [14.6415, -61.0242],
    "la réunion": [-21.1151, 55.5364],
    "guyane": [4.9224, -52.3135],
    "bruxelles-capitale": [50.8503, 4.3517],
    "wallonie": [50.4674, 4.872],
    "flandre": [51.0543, 3.7174],
    "suisse romande": [46.5197, 6.6323],
    "suisse alémanique": [47.3769, 8.5417],
    "québec": [45.5017, -73.5673],
    "ontario": [43.6532, -79.3832],
    "british columbia": [49.2827, -123.1207],
    "alberta": [51.0447, -114.0719],
    "florida": [27.9944, -81.7603],
    "texas": [31.0, -99.0],
    "california": [36.7783, -119.4179],
    "dubai": [25.2048, 55.2708],
    "abu dhabi": [24.4539, 54.3773],
    "sharjah": [25.3463, 55.4209],
    "ajman": [25.4052, 55.5136],
    "ras al khaimah": [25.7895, 55.9432],
    "fujairah": [25.1288, 56.3265],
    "umm al quwain": [25.5647, 55.5552],
    "riyadh province": [24.7136, 46.6753],
    "makkah province": [21.4858, 39.1925],
    "eastern province": [26.4207, 50.0888],
    "al madinah province": [24.5247, 39.5692],
    "al-qassim": [26.326, 43.975],
    "asir": [18.2164, 42.5053],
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
    // Moyen-Orient / Golfe (Émirats Arabes Unis, Qatar, Arabie Saoudite)
    dubai: [25.2048, 55.2708],
    "deira, dubai": [25.2711, 55.3075],
    "al quoz, dubai": [25.1537, 55.2367],
    "jebel ali, dubai": [24.9857, 55.0273],
    "al nahda al qusais": [25.2869, 55.3772],
    "bur dubai al karama": [25.2487, 55.3039],
    "dip dubai investment park": [24.9853, 55.1748],
    "abu dhabi": [24.4539, 54.3773],
    "musaffah, abu dhabi": [24.3653, 54.4998],
    "al ain": [24.1302, 55.8023],
    sharjah: [25.3463, 55.4209],
    "sharjah industrial area": [25.3095, 55.4177],
    ajman: [25.4052, 55.5136],
    "ras al khaimah": [25.7895, 55.9432],
    fujairah: [25.1288, 56.3265],
    "umm al quwain": [25.5647, 55.5552],
    "khor fakkan": [25.3397, 56.356],
    "dibba al fujairah": [25.5925, 56.2618],
    doha: [25.2854, 51.531],
    "doha industrial area": [25.1844, 51.4414],
    "al rayyan": [25.2919, 51.4244],
    "al-rayyan": [25.2919, 51.4244],
    lusail: [25.4211, 51.5078],
    "al wakrah": [25.1715, 51.6034],
    "al khor": [25.6804, 51.4969],
    "umm salal": [25.41, 51.404],
    "umm salal muhammed": [25.4169, 51.4064],
    "birkat al awamer": [25.0592, 51.5142],
    "mesaieed industrial city": [24.9918, 51.5489],
    riyadh: [24.7136, 46.6753],
    jeddah: [21.5433, 39.1728],
    dammam: [26.4207, 50.0888],
    khobar: [26.2172, 50.1971],
    "al khobar": [26.2172, 50.1971],
    dhahran: [26.2361, 50.0393],
    mecca: [21.3891, 39.8579],
    makkah: [21.3891, 39.8579],
    medina: [24.5247, 39.5692],
    madinah: [24.5247, 39.5692],
    jubail: [27.0174, 49.6225],
    "al jubail": [27.0174, 49.6225],
    "jubail industrial city": [27.047, 49.559],
    yanbu: [24.0895, 38.0618],
    "yanbu industrial city": [23.9876, 38.2216],
    taif: [21.2703, 40.4158],
    tabuk: [28.3838, 36.555],
    abha: [18.2164, 42.5053],
    "khamis mushait": [18.306, 42.7297],
    buraidah: [26.326, 43.975],
    buraydah: [26.326, 43.975],
    unaizah: [26.084, 43.9935],
    "al hofuf": [25.38, 49.5888],
    "al ahsa hofuf": [25.38, 49.5888],
    hail: [27.5114, 41.7208],
    jazan: [16.8892, 42.5511],
    najran: [17.4924, 44.1277],
    "al kharj": [24.1556, 47.312],
    "al-kharj": [24.1556, 47.312],
    "al qatif": [26.5652, 50.0089],
    "hafar al batin": [28.4342, 45.9636],
    sakaka: [29.9697, 40.2064],
    arar: [30.9753, 41.0381],
    "al bahah": [20.0129, 41.4677],
    rabigh: [22.7986, 39.0349],
    "al majma'ah": [25.9041, 45.3446],
    "al majmaah": [25.9041, 45.3446],
    afif: [23.9065, 42.9172],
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
    const [viewPreset, setViewPreset] = useState<"WORLD" | "EUROPE" | "GULF" | "AMERICA" | "SELECTED">("EUROPE");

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

        // Tuiles OpenStreetMap 100% gratuites et sans aucune clé API requise
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19,
        }).addTo(map);

        // S'assurer que Leaflet recalcule bien les dimensions du conteneur après montage
        setTimeout(() => {
            try {
                map.invalidateSize();
            } catch {}
        }, 150);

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
                        <img src="https://flagcdn.com/w20/${coord.iso}.png" alt="${coord.shortName}" style="width:16px;height:12px;border-radius:2px;object-fit:cover;display:inline-block;" />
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
                const regKey = (comp.region || "").toLowerCase().trim();
                const cityCenter =
                    MAJOR_CITY_COORDS[cityKey] ||
                    REGION_COORDS[regKey] || [baseCoord.lat + ((idx % 5) - 2) * 0.6, baseCoord.lng + (((idx * 3) % 7) - 3) * 0.7];

                const angle = idx * 1.15;
                const radius = MAJOR_CITY_COORDS[cityKey] ? 0.03 + (idx % 8) * 0.012 : 0.12 + (idx % 10) * 0.04;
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
                    <div style="font-family:sans-serif;padding:4px;max-width:230px;">
                        <div style="font-weight:800;font-size:12px;color:#1F2D3D;">${comp.name}</div>
                        <div style="font-size:11px;color:#64748b;margin-top:1px;">${comp.countryFlag} ${comp.city || ""}</div>
                        ${comp.address ? `<div style="font-size:10px;color:#475569;margin-top:2px;">📍 ${comp.address}</div>` : ""}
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

    const applyPreset = (preset: "WORLD" | "EUROPE" | "GULF" | "AMERICA") => {
        const map = mapRef.current;
        if (!map) return;
        setViewPreset(preset);
        if (preset === "WORLD") {
            map.flyTo([30.0, 2.0], 2, { duration: 0.8 });
        } else if (preset === "EUROPE") {
            map.flyTo([47.5, 6.0], 4, { duration: 0.8 });
        } else if (preset === "GULF") {
            map.flyTo([24.8, 49.5], 5, { duration: 0.8 });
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
                        onClick={() => applyPreset("GULF")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            viewPreset === "GULF" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                    >
                        🕌 Golfe (AE • SA • QA)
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
