"use client";

import { MapContainer, TileLayer, Marker, CircleMarker, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LocateFixed, Loader2, MapPin, ShieldCheck, X, ExternalLink } from "lucide-react";
import { COUNTRY_ISO_MAP_VIEWS, getCountryMapView, normalizeExpertCountryIso } from "@/lib/geo-sort";

function createBrandIcon(size: number, isSelected = false) {
    const finalSize = isSelected ? size + 6 : size;
    const half = Math.round(finalSize / 2);
    return new L.Icon({
        iconUrl: "/assets/map-marker-g.jpg",
        iconSize: [finalSize, finalSize],
        iconAnchor: [half, half],
        popupAnchor: [0, -half],
        className: isSelected
            ? "rounded-full border-2 border-[#D59B2B] ring-4 ring-[#D59B2B]/40 shadow-lg object-cover"
            : "rounded-full border border-white shadow-sm object-cover",
    });
}

function ClusterZoomMarker({
    position,
    icon,
    zoomLevel,
}: {
    position: [number, number];
    icon: L.Icon;
    zoomLevel: number;
}) {
    const map = useMap();
    return (
        <Marker
            position={position}
            icon={icon}
            eventHandlers={{
                click: () => {
                    map.flyTo(position, Math.min(zoomLevel + 3, 12), { duration: 0.45 });
                },
            }}
        />
    );
}

function ZoomAndResizeWatcher({
    onZoomChange,
    visibleKey,
}: {
    onZoomChange: (z: number) => void;
    visibleKey?: string | boolean;
}) {
    const map = useMapEvents({
        zoomend: () => onZoomChange(map.getZoom()),
    });
    useEffect(() => {
        onZoomChange(map.getZoom());
    }, [map, onZoomChange]);

    useEffect(() => {
        const timer = setTimeout(() => {
            map.invalidateSize();
        }, 80);
        return () => clearTimeout(timer);
    }, [map, visibleKey]);

    return null;
}

export const COUNTRY_MAP_VIEWS: Record<string, { center: [number, number]; zoom: number }> = {
    ...COUNTRY_ISO_MAP_VIEWS,
    "France": COUNTRY_ISO_MAP_VIEWS.FR,
    "fr": COUNTRY_ISO_MAP_VIEWS.FR,
    "Maroc": COUNTRY_ISO_MAP_VIEWS.MA,
    "Morocco": COUNTRY_ISO_MAP_VIEWS.MA,
    "ma": COUNTRY_ISO_MAP_VIEWS.MA,
    "Suisse": COUNTRY_ISO_MAP_VIEWS.CH,
    "Switzerland": COUNTRY_ISO_MAP_VIEWS.CH,
    "ch": COUNTRY_ISO_MAP_VIEWS.CH,
    "Belgique": COUNTRY_ISO_MAP_VIEWS.BE,
    "Belgium": COUNTRY_ISO_MAP_VIEWS.BE,
    "be": COUNTRY_ISO_MAP_VIEWS.BE,
    "United Kingdom": COUNTRY_ISO_MAP_VIEWS.GB,
    "gb": COUNTRY_ISO_MAP_VIEWS.GB,
    "United States": COUNTRY_ISO_MAP_VIEWS.US,
    "us": COUNTRY_ISO_MAP_VIEWS.US,
    "Germany": COUNTRY_ISO_MAP_VIEWS.DE,
    "de": COUNTRY_ISO_MAP_VIEWS.DE,
    "Spain": COUNTRY_ISO_MAP_VIEWS.ES,
    "es": COUNTRY_ISO_MAP_VIEWS.ES,
    "Italy": COUNTRY_ISO_MAP_VIEWS.IT,
    "it": COUNTRY_ISO_MAP_VIEWS.IT,
    "Finland": COUNTRY_ISO_MAP_VIEWS.FI,
    "fi": COUNTRY_ISO_MAP_VIEWS.FI,
    "Canada": COUNTRY_ISO_MAP_VIEWS.CA,
    "ca": COUNTRY_ISO_MAP_VIEWS.CA,
    "Australia": COUNTRY_ISO_MAP_VIEWS.AU,
    "au": COUNTRY_ISO_MAP_VIEWS.AU,
    "Saudi Arabia": COUNTRY_ISO_MAP_VIEWS.SA,
    "sa": COUNTRY_ISO_MAP_VIEWS.SA,
    "United Arab Emirates": COUNTRY_ISO_MAP_VIEWS.AE,
    "ae": COUNTRY_ISO_MAP_VIEWS.AE,
    "Qatar": COUNTRY_ISO_MAP_VIEWS.QA,
    "qa": COUNTRY_ISO_MAP_VIEWS.QA,
};

function resolveExplicitCountryView(countryVal?: string | null) {
    if (!countryVal || !countryVal.trim()) return undefined;
    if (COUNTRY_MAP_VIEWS[countryVal]) return COUNTRY_MAP_VIEWS[countryVal];
    const iso = normalizeExpertCountryIso(countryVal);
    return COUNTRY_ISO_MAP_VIEWS[iso];
}

function MapUpdater({
    experts,
    geocodedCoords,
    hasLocationFilter,
    targetLat,
    targetLng,
    targetZoom,
    searchCoords,
    userCoords,
    countryFilter,
}: {
    experts: any[];
    geocodedCoords: Record<string, [number, number]>;
    hasLocationFilter: boolean;
    targetLat: number;
    targetLng: number;
    targetZoom: number;
    searchCoords?: [number, number];
    userCoords?: [number, number] | null;
    countryFilter?: string;
}) {
    const map = useMap();
    const searchLat = searchCoords?.[0];
    const searchLng = searchCoords?.[1];
    const userLat = userCoords?.[0];
    const userLng = userCoords?.[1];

    useEffect(() => {
        if (typeof userLat === "number" && typeof userLng === "number") {
            map.flyTo([userLat, userLng], 10, { duration: 0.6 });
            return;
        }

        if (typeof searchLat === "number" && typeof searchLng === "number") {
            map.setView([searchLat, searchLng], 10);
            return;
        }

        const explicitCountryView = resolveExplicitCountryView(countryFilter);
        if (explicitCountryView) {
            map.setView(explicitCountryView.center, explicitCountryView.zoom);
            return;
        }

        if (hasLocationFilter) {
            const firstValid = experts.find((e) => {
                const hasDbCoords = e.lat && e.lat !== 46.2276;
                const hasGeoCoords = !!geocodedCoords[e.id];
                return hasDbCoords || hasGeoCoords;
            });

            if (firstValid) {
                const hasDbCoords = firstValid.lat && firstValid.lat !== 46.2276;
                const coords = hasDbCoords ? [firstValid.lat, firstValid.lng] : geocodedCoords[firstValid.id];
                if (coords) {
                    map.setView(coords as [number, number], 10);
                    return;
                }
            }
        }

        map.setView([targetLat, targetLng], targetZoom);
    }, [
        map,
        hasLocationFilter,
        targetLat,
        targetLng,
        targetZoom,
        searchLat,
        searchLng,
        userLat,
        userLng,
        countryFilter,
        hasLocationFilter ? experts : null,
        hasLocationFilter ? geocodedCoords : null,
    ]);
    return null;
}

export interface SearchMapLabels {
    aroundMe?: string;
    locating?: string;
    geoDenied?: string;
    verifiedBadge?: string;
    viewProfile?: string;
    freeQuote?: string;
}

export default function SearchMap({
    experts,
    hasLocationFilter = false,
    initialView,
    searchCoords,
    countryFilter,
    visibleKey,
    onLocateUser,
    renderQuoteAction,
    labels,
}: {
    experts: any[];
    hasLocationFilter?: boolean;
    initialView?: { center: number[]; zoom: number };
    searchCoords?: [number, number];
    countryFilter?: string;
    visibleKey?: string | boolean;
    onLocateUser?: (coords: [number, number]) => void;
    renderQuoteAction?: (expert: any) => React.ReactNode;
    labels?: SearchMapLabels;
}) {
    const [geocodedCoords] = useState<Record<string, [number, number]>>({});
    const [activeExpert, setActiveExpert] = useState<any | null>(null);
    const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
    const [isLocating, setIsLocating] = useState(false);

    const ui = {
        aroundMe: labels?.aroundMe || "Autour de moi",
        locating: labels?.locating || "Localisation...",
        geoDenied: labels?.geoDenied || "Activez la géolocalisation dans votre navigateur pour centrer la carte autour de vous.",
        verifiedBadge: labels?.verifiedBadge || "Expert Vérifié",
        viewProfile: labels?.viewProfile || "Voir la fiche",
        freeQuote: labels?.freeQuote || "Devis gratuit",
    };

    const countryView = resolveExplicitCountryView(countryFilter);
    const fallbackView = initialView
        ? getCountryMapView(undefined, initialView)
        : COUNTRY_ISO_MAP_VIEWS.FR;
    const defaultView = countryView || fallbackView;
    const [zoomLevel, setZoomLevel] = useState<number>(defaultView.zoom);

    const markerSize =
        zoomLevel <= 3 ? 20 : zoomLevel <= 4 ? 24 : zoomLevel <= 5 ? 26 : zoomLevel <= 7 ? 28 : 32;
    const iconBrand = useMemo(() => createBrandIcon(markerSize, false), [markerSize]);
    const iconBrandSelected = useMemo(() => createBrandIcon(markerSize, true), [markerSize]);

    const handleLocateMe = () => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            alert(ui.geoDenied);
            return;
        }
        setIsLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
                setUserCoords(coords);
                setIsLocating(false);
                onLocateUser?.(coords);
            },
            () => {
                setIsLocating(false);
                alert(ui.geoDenied);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const renderItems = useMemo(() => {
        const validPoints: { expert: any; lat: number; lng: number }[] = [];
        for (const expert of experts) {
            if (expert.lat && expert.lng && expert.lat !== 46.2276) {
                validPoints.push({ expert, lat: expert.lat, lng: expert.lng });
            } else if (geocodedCoords[expert.id]) {
                validPoints.push({
                    expert,
                    lat: geocodedCoords[expert.id][0],
                    lng: geocodedCoords[expert.id][1],
                });
            }
        }

        if (zoomLevel >= 7) {
            return validPoints.map((pt) => ({
                type: "single" as const,
                key: `${pt.expert.id}-${markerSize}`,
                position: [pt.lat, pt.lng] as [number, number],
                expert: pt.expert,
            }));
        }

        const cellDeg =
            zoomLevel <= 3 ? 0.45 : zoomLevel === 4 ? 0.22 : zoomLevel === 5 ? 0.11 : 0.05;

        const buckets = new Map<
            string,
            { items: { expert: any; lat: number; lng: number }[]; sumLat: number; sumLng: number }
        >();

        for (const pt of validPoints) {
            const gx = Math.floor(pt.lat / cellDeg);
            const gy = Math.floor(pt.lng / cellDeg);
            const bKey = `${gx}:${gy}`;
            const existing = buckets.get(bKey);
            if (existing) {
                existing.items.push(pt);
                existing.sumLat += pt.lat;
                existing.sumLng += pt.lng;
            } else {
                buckets.set(bKey, { items: [pt], sumLat: pt.lat, sumLng: pt.lng });
            }
        }

        const out: Array<
            | { type: "single"; key: string; position: [number, number]; expert: any }
            | { type: "cluster"; key: string; position: [number, number]; count: number }
        > = [];

        for (const [bKey, bucket] of buckets.entries()) {
            if (bucket.items.length === 1) {
                const only = bucket.items[0];
                out.push({
                    type: "single",
                    key: `${only.expert.id}-${markerSize}`,
                    position: [only.lat, only.lng],
                    expert: only.expert,
                });
            } else {
                const count = bucket.items.length;
                out.push({
                    type: "cluster",
                    key: `cluster-${zoomLevel}-${bKey}-${count}`,
                    position: [bucket.sumLat / count, bucket.sumLng / count],
                    count,
                });
            }
        }

        return out;
    }, [experts, geocodedCoords, zoomLevel, markerSize]);

    return (
        <div className="relative w-full h-full">
            {/* Floating GPS "Autour de moi" Button — always top-right so it never overlaps Leaflet's top-left +/- zoom control in RTL */}
            <button
                type="button"
                onClick={handleLocateMe}
                disabled={isLocating}
                className="absolute top-3 right-3 z-[450] bg-white/95 backdrop-blur hover:bg-white text-[#1F2D3D] border border-slate-200 hover:border-[#D59B2B] shadow-md rounded-xl px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
                {isLocating ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#D59B2B] animate-spin" />
                ) : (
                    <LocateFixed className="w-3.5 h-3.5 text-[#D59B2B]" />
                )}
                <span>{isLocating ? ui.locating : ui.aroundMe}</span>
            </button>

            <MapContainer
                center={defaultView.center as [number, number]}
                zoom={defaultView.zoom}
                scrollWheelZoom={false}
                className="w-full h-full z-0"
            >
                <TileLayer
                    attribution="&copy; Google Maps"
                    url="https://mt0.google.com/vt/lyrs=m&hl=fr&x={x}&y={y}&z={z}"
                />
                <ZoomAndResizeWatcher onZoomChange={setZoomLevel} visibleKey={visibleKey} />
                <MapUpdater
                    experts={experts}
                    geocodedCoords={geocodedCoords}
                    hasLocationFilter={hasLocationFilter}
                    targetLat={defaultView.center[0]}
                    targetLng={defaultView.center[1]}
                    targetZoom={defaultView.zoom}
                    searchCoords={searchCoords}
                    userCoords={userCoords}
                    countryFilter={countryFilter}
                />

                {userCoords && (
                    <CircleMarker
                        center={userCoords}
                        radius={8}
                        pathOptions={{
                            color: "#ffffff",
                            weight: 3,
                            fillColor: "#2563eb",
                            fillOpacity: 1,
                        }}
                    />
                )}

                {renderItems.map((item) => {
                    if (item.type === "cluster") {
                        return (
                            <ClusterZoomMarker
                                key={`${item.key}-${markerSize}`}
                                position={item.position}
                                icon={iconBrand}
                                zoomLevel={zoomLevel}
                            />
                        );
                    }

                    const { expert, position } = item;
                    const isSelected = activeExpert?.id === expert.id;
                    return (
                        <Marker
                            key={`${item.key}-${isSelected ? "sel" : "norm"}`}
                            position={position}
                            icon={isSelected ? iconBrandSelected : iconBrand}
                            eventHandlers={{
                                click: () => {
                                    setActiveExpert(expert);
                                },
                            }}
                        />
                    );
                })}
            </MapContainer>

            {/* Interactive Bottom Mini-Fiche Card when a marker is tapped (bottom-16 on mobile so it sits cleanly above the Voir la liste pill) */}
            {activeExpert && (
                <div className="absolute bottom-16 lg:bottom-3 left-3 right-3 z-[450] bg-white rounded-2xl shadow-2xl border border-slate-200 p-3.5 animate-in fade-in slide-in-from-bottom-3 duration-200 text-left rtl:text-right">
                    <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-14 h-14 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden p-1.5">
                                {activeExpert.logoUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={activeExpert.logoUrl}
                                        alt={activeExpert.name}
                                        className="w-full h-full object-contain"
                                    />
                                ) : (
                                    <span className="text-lg font-bold text-slate-400">
                                        {(activeExpert.name || "E").charAt(0)}
                                    </span>
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <h4 className="text-sm font-bold text-[#1F2D3D] truncate max-w-full">
                                        {activeExpert.name}
                                    </h4>
                                    {activeExpert.isLabeled && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF8ED] border border-[#D59B2B]/50 text-[#D59B2B] text-[10px] font-bold">
                                            <ShieldCheck className="w-3 h-3" />
                                            {ui.verifiedBadge}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5 truncate">
                                    <MapPin className="w-3.5 h-3.5 text-[#D59B2B] shrink-0" />
                                    <span className="truncate">
                                        {activeExpert.city}
                                        {activeExpert.country ? ` – ${activeExpert.country}` : ""}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            aria-label="Fermer"
                            onClick={() => setActiveExpert(null)}
                            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-3">
                        <Link
                            href={`/pro/${activeExpert.slug}`}
                            className="h-9 rounded-xl border border-slate-300 hover:border-[#1F2D3D] bg-white text-[#1F2D3D] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                            <span>{ui.viewProfile}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        {renderQuoteAction ? (
                            renderQuoteAction(activeExpert)
                        ) : (
                            <Link
                                href={`/pro/${activeExpert.slug}#devis`}
                                className="h-9 rounded-xl bg-[#D59B2B] hover:bg-[#b88622] text-white text-xs font-bold flex items-center justify-center transition-colors shadow-xs"
                            >
                                {ui.freeQuote}
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
