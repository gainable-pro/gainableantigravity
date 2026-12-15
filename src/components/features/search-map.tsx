"use client";

import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useState } from "react";

// Ultra-compact, zoom-adaptive Brand Marker (12px zoomed out -> 16px country -> 20-24px city, instead of 50px)
function createBrandIcon(size: number) {
    const half = Math.round(size / 2);
    return new L.Icon({
        iconUrl: "/assets/map-marker-g.jpg",
        iconSize: [size, size],
        iconAnchor: [half, half],
        popupAnchor: [0, -half],
        className: "rounded-full border border-white shadow-sm object-cover",
    });
}

// Compact cluster badge when zoomed out so overlapping pins never hide the map
function createClusterIcon(count: number, zoom: number) {
    const size = zoom <= 4 ? 20 : 22;
    const half = Math.round(size / 2);
    const fontSize = count >= 100 ? 9 : 10;
    return L.divIcon({
        className: "gainable-cluster-icon",
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:#1F2D3D;color:#ffffff;border:1.5px solid #D59B2B;box-shadow:0 1px 4px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:${fontSize}px;font-weight:800;line-height:1;font-family:Inter,system-ui,sans-serif;">${count}</div>`,
        iconSize: [size, size],
        iconAnchor: [half, half],
    });
}

function ZoomWatcher({ onZoomChange }: { onZoomChange: (z: number) => void }) {
    const map = useMapEvents({
        zoomend: () => onZoomChange(map.getZoom()),
    });
    useEffect(() => {
        onZoomChange(map.getZoom());
    }, [map, onZoomChange]);
    return null;
}

export const COUNTRY_MAP_VIEWS: Record<string, { center: [number, number]; zoom: number }> = {
    "France": { center: [46.603354, 1.888334], zoom: 6 },
    "fr": { center: [46.603354, 1.888334], zoom: 6 },
    "Maroc": { center: [32.8, -6.8], zoom: 6 },
    "Morocco": { center: [32.8, -6.8], zoom: 6 },
    "ma": { center: [32.8, -6.8], zoom: 6 },
    "Suisse": { center: [46.8182, 8.2275], zoom: 7 },
    "Switzerland": { center: [46.8182, 8.2275], zoom: 7 },
    "ch": { center: [46.8182, 8.2275], zoom: 7 },
    "Belgique": { center: [50.5039, 4.4699], zoom: 7 },
    "Belgium": { center: [50.5039, 4.4699], zoom: 7 },
    "be": { center: [50.5039, 4.4699], zoom: 7 },
    "United Kingdom": { center: [54.5, -3.5], zoom: 6 },
    "gb": { center: [54.5, -3.5], zoom: 6 },
    "United States": { center: [39.8283, -98.5795], zoom: 4 },
    "us": { center: [39.8283, -98.5795], zoom: 4 },
    "Germany": { center: [51.1657, 10.4515], zoom: 6 },
    "de": { center: [51.1657, 10.4515], zoom: 6 },
    "Spain": { center: [40.4637, -3.7492], zoom: 6 },
    "es": { center: [40.4637, -3.7492], zoom: 6 },
    "Italy": { center: [41.8719, 12.5674], zoom: 6 },
    "it": { center: [41.8719, 12.5674], zoom: 6 },
    "Finland": { center: [64.0, 26.0], zoom: 5 },
    "fi": { center: [64.0, 26.0], zoom: 5 },
    "Canada": { center: [56.1304, -106.3468], zoom: 4 },
    "ca": { center: [56.1304, -106.3468], zoom: 4 },
    "Australia": { center: [-25.2744, 133.7751], zoom: 4 },
    "au": { center: [-25.2744, 133.7751], zoom: 4 },
    "Saudi Arabia": { center: [23.8859, 45.0792], zoom: 5 },
    "sa": { center: [23.8859, 45.0792], zoom: 5 },
    "United Arab Emirates": { center: [23.4241, 53.8478], zoom: 7 },
    "ae": { center: [23.4241, 53.8478], zoom: 7 },
    "Qatar": { center: [25.3548, 51.1839], zoom: 8 },
    "qa": { center: [25.3548, 51.1839], zoom: 8 },
};

function ClusterZoomMarker({
    position,
    count,
    zoomLevel,
}: {
    position: [number, number];
    count: number;
    zoomLevel: number;
}) {
    const map = useMap();
    const icon = useMemo(() => createClusterIcon(count, zoomLevel), [count, zoomLevel]);
    return (
        <Marker
            position={position}
            icon={icon}
            eventHandlers={{
                click: () => {
                    map.flyTo(position, Math.min(zoomLevel + 3, 11), { duration: 0.45 });
                },
            }}
        />
    );
}

// Helper to center map on results
function MapUpdater({
    experts,
    geocodedCoords,
    hasLocationFilter,
    initialView,
    searchCoords,
    countryFilter,
}: {
    experts: any[];
    geocodedCoords: Record<string, [number, number]>;
    hasLocationFilter: boolean;
    initialView: { center: number[]; zoom: number };
    searchCoords?: [number, number];
    countryFilter?: string;
}) {
    const map = useMap();
    useEffect(() => {
        if (searchCoords) {
            map.setView(searchCoords, 10);
            return;
        }

        if (countryFilter && COUNTRY_MAP_VIEWS[countryFilter]) {
            const cv = COUNTRY_MAP_VIEWS[countryFilter];
            map.setView(cv.center as [number, number], cv.zoom);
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

        map.setView(initialView.center as [number, number], initialView.zoom);
    }, [experts, geocodedCoords, map, hasLocationFilter, initialView, searchCoords, countryFilter]);
    return null;
}

export default function SearchMap({
    experts,
    hasLocationFilter = false,
    initialView,
    searchCoords,
    countryFilter,
}: {
    experts: any[];
    hasLocationFilter?: boolean;
    initialView?: { center: number[]; zoom: number };
    searchCoords?: [number, number];
    countryFilter?: string;
}) {
    const [geocodedCoords] = useState<Record<string, [number, number]>>({});

    const countryView = countryFilter && COUNTRY_MAP_VIEWS[countryFilter];
    const defaultView = countryView || initialView || { center: [46.603354, 1.888334], zoom: 6 };
    const [zoomLevel, setZoomLevel] = useState<number>(defaultView.zoom);

    // Small, discreet pin sizes so map labels & borders remain clearly readable
    const markerSize =
        zoomLevel <= 3 ? 11 : zoomLevel <= 4 ? 13 : zoomLevel <= 5 ? 15 : zoomLevel <= 6 ? 17 : zoomLevel <= 8 ? 20 : 24;
    const iconBrand = useMemo(() => createBrandIcon(markerSize), [markerSize]);

    // Group closely overlapping markers when zoomed out (zoom <= 7)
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

        if (zoomLevel >= 8) {
            return validPoints.map((pt) => ({
                type: "single" as const,
                key: `${pt.expert.id}-${markerSize}`,
                position: [pt.lat, pt.lng] as [number, number],
                expert: pt.expert,
            }));
        }

        // Geographic grid cell in degrees based on zoom level
        const cellDeg =
            zoomLevel <= 3 ? 2.6 : zoomLevel === 4 ? 1.35 : zoomLevel === 5 ? 0.7 : zoomLevel === 6 ? 0.35 : 0.16;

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
            <ZoomWatcher onZoomChange={setZoomLevel} />
            <MapUpdater
                experts={experts}
                geocodedCoords={geocodedCoords}
                hasLocationFilter={hasLocationFilter}
                initialView={defaultView}
                searchCoords={searchCoords}
                countryFilter={countryFilter}
            />

            {renderItems.map((item) => {
                if (item.type === "cluster") {
                    return (
                        <ClusterZoomMarker
                            key={item.key}
                            position={item.position}
                            count={item.count}
                            zoomLevel={zoomLevel}
                        />
                    );
                }

                const { expert, position } = item;
                return (
                    <Marker
                        key={item.key}
                        position={position}
                        icon={iconBrand}
                        eventHandlers={{
                            click: () => {
                                if (expert.slug) {
                                    window.open(`/pro/${expert.slug}`, "_blank");
                                }
                            },
                        }}
                    >
                        <Popup>
                            <div className="text-sm font-sans">
                                <strong className="block mb-1 text-[#1F2D3D]">{expert.name}</strong>
                                <span className="text-slate-500">{expert.city}</span>
                                <div className="mt-2 text-xs text-[#D59B2B] font-semibold flex items-center gap-1">
                                    <span>Voir la fiche</span>
                                    <span className="text-[10px]">↗</span>
                                </div>
                            </div>
                        </Popup>
                    </Marker>
                );
            })}
        </MapContainer>
    );
}
