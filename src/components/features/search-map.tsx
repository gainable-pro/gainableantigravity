"use client";

import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useState } from "react";

// Fix Leaflet Default Icon in Next.js
const iconUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png";
const iconRetinaUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png";
const shadowUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png";

// Custom Brand Marker
const iconBrand = new L.Icon({
    iconUrl: "/assets/map-marker-g.jpg",
    iconSize: [50, 50],
    iconAnchor: [25, 25],
    popupAnchor: [0, -25],
    className: "rounded-full border-2 border-white shadow-lg object-cover"
});

export const COUNTRY_MAP_VIEWS: Record<string, { center: [number, number]; zoom: number }> = {
    "France": { center: [46.603354, 1.888334], zoom: 6 },
    "fr": { center: [46.603354, 1.888334], zoom: 6 },
    "Maroc": { center: [31.7917, -7.0926], zoom: 6 },
    "Morocco": { center: [31.7917, -7.0926], zoom: 6 },
    "ma": { center: [31.7917, -7.0926], zoom: 6 },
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

// Helper to center map on results
function MapUpdater({
    experts,
    geocodedCoords,
    hasLocationFilter,
    initialView,
    searchCoords,
    countryFilter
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
        // PRIORITY 1: Explicit Search Coords (e.g. from City Search)
        if (searchCoords) {
            map.setView(searchCoords, 10);
            return;
        }

        // PRIORITY 2: Country Filter selected by user (e.g. "Morocco", "Switzerland", etc.)
        if (countryFilter && COUNTRY_MAP_VIEWS[countryFilter]) {
            const cv = COUNTRY_MAP_VIEWS[countryFilter];
            map.setView(cv.center as [number, number], cv.zoom);
            return;
        }

        // PRIORITY 3: City location filter with valid expert
        if (hasLocationFilter) {
            const firstValid = experts.find(e => {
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

        // PRIORITY 4: Dynamic default view
        map.setView(initialView.center as [number, number], initialView.zoom);
    }, [experts, geocodedCoords, map, hasLocationFilter, initialView, searchCoords, countryFilter]);
    return null;
}

export default function SearchMap({
    experts,
    hasLocationFilter = false,
    initialView,
    searchCoords,
    countryFilter
}: {
    experts: any[];
    hasLocationFilter?: boolean;
    initialView?: { center: number[]; zoom: number };
    searchCoords?: [number, number];
    countryFilter?: string;
}) {
    const [geocodedCoords, setGeocodedCoords] = useState<Record<string, [number, number]>>({});

    // Dynamic country cadrage fallback
    const countryView = countryFilter && COUNTRY_MAP_VIEWS[countryFilter];
    const defaultView = countryView || initialView || { center: [46.603354, 1.888334], zoom: 6 };

    useEffect(() => {
        // ... (existing logic)
    }, [experts]);

    return (
        <MapContainer center={defaultView.center as [number, number]} zoom={defaultView.zoom} scrollWheelZoom={false} className="w-full h-full z-0">
            {/* Google Maps Tiles (Standard) */}
            <TileLayer
                attribution='&copy; Google Maps'
                url="https://mt0.google.com/vt/lyrs=m&hl=fr&x={x}&y={y}&z={z}"
            />
            <MapUpdater
                experts={experts}
                geocodedCoords={geocodedCoords}
                hasLocationFilter={hasLocationFilter}
                initialView={defaultView}
                searchCoords={searchCoords}
                countryFilter={countryFilter}
            />

            {experts.map((expert) => {
                let position: [number, number] | null = null;

                // Use DB coords if they differ from the "default mock" value (46.2276)
                if (expert.lat && expert.lng && expert.lat !== 46.2276) {
                    position = [expert.lat, expert.lng];
                } else if (geocodedCoords[expert.id]) {
                    position = geocodedCoords[expert.id];
                }

                // IF NO POSITION FOUND, DO NOT RENDER A MARKER AT A RANDOM PLACE.
                if (!position) return null;

                // Select Icon
                const selectedIcon = iconBrand;

                return (
                    <Marker
                        key={expert.id}
                        position={position}
                        icon={selectedIcon}
                        eventHandlers={{
                            click: () => {
                                if (expert.slug) {
                                    window.open(`/pro/${expert.slug}`, '_blank');
                                }
                            }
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
