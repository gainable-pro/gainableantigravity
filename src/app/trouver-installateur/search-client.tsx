"use client";

import { ProCard } from "@/components/features/pro-card";
import { Button } from "@/components/ui/button";
import { Filter, RefreshCcw, ChevronDown, MapPin, ShieldCheck, Check, Map as MapIcon, List } from "lucide-react";
import { useState, useEffect, Suspense, useRef, useId } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import {
    EXPERT_TECHNOLOGIES,
    EXPERT_BATIMENTS,
    EXPERT_INTERVENTIONS_DIAG
} from "@/lib/constants";
import { ContactWizard } from "@/components/features/contact/contact-wizard";
import { NoResultsForm } from "./no-results-form";
import { useCountry } from "@/components/layout/country-provider";
import { GAINABLE_MA_I18N } from "@/lib/morocco-i18n";
import { CountryFlag } from "@/components/ui/country-flag";
import { sortExpertsByIpGeo, normalizeExpertCountryIso, getCountryMapView } from "@/lib/geo-sort";
import { isSearchOrAiCrawler } from "@/lib/seo-directory";

const INTERNATIONAL_COUNTRIES = [
    { value: "France", label: "France", code: "fr" },
    { value: "Suisse", label: "Switzerland", code: "ch" },
    { value: "Belgique", label: "Belgium", code: "be" },
    { value: "Maroc", label: "Morocco", code: "ma" },
    { value: "United Kingdom", label: "United Kingdom", code: "gb" },
    { value: "United States", label: "United States", code: "us" },
    { value: "Germany", label: "Germany", code: "de" },
    { value: "Spain", label: "Spain", code: "es" },
    { value: "Italy", label: "Italy", code: "it" },
    { value: "Finland", label: "Finland", code: "fi" },
    { value: "Canada", label: "Canada", code: "ca" },
    { value: "Australia", label: "Australia", code: "au" },
    { value: "Saudi Arabia", label: "Saudi Arabia", code: "sa" },
    { value: "United Arab Emirates", label: "United Arab Emirates", code: "ae" },
    { value: "Qatar", label: "Qatar", code: "qa" },
];

// Dynamically import Map to avoid SSR issues
const SearchMap = dynamic(() => import("@/components/features/search-map"), {
    ssr: false,
    loading: () => (
        <div className="w-full h-full bg-slate-200 animate-pulse flex items-center justify-center text-slate-400">
            Chargement de la carte...
        </div>
    )
});

function FilterDropdown({ label, children, active = false }: { label: string, children: React.ReactNode, active?: boolean }) {
    const [isOpen, setIsOpen] = useState(false);
    const id = useId();
    const dropdownId = `dropdown-${id}`;

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-controls={dropdownId}
                className={`flex items-center gap-2 px-4 h-10 rounded-md border text-sm font-medium transition-colors ${isOpen || active ? 'border-[#D59B2B] bg-[#FFF8ED] text-[#D59B2B]' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}`}
            >
                {label}
                <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {isOpen && (
                <>
                    <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} aria-hidden="true" />
                    <div
                        id={dropdownId}
                        role="listbox"
                        className="absolute top-full left-0 rtl:left-auto rtl:right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-100 z-20 p-4 max-h-[80vh] overflow-y-auto focus:outline-none"
                    >
                        {children}
                    </div>
                </>
            )}
        </div>
    );
}

function SearchPageContent({ initialExperts, initialView }: { initialExperts: any[], initialView: { center: number[], zoom: number } }) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const { isMaroc, language } = useCountry();

    const [geoCountry, setGeoCountry] = useState<string | null>(null);

    // Cadrage carte selon le domaine (gainable.ma = MA) ou le pays de l'IP détecté (tous les pays proposés)
    const effectiveMapCountry = isMaroc ? "MA" : geoCountry;
    const activeView = effectiveMapCountry
        ? getCountryMapView(effectiveMapCountry, initialView)
        : initialView;

    const t = isMaroc
        ? (language === "ar" ? GAINABLE_MA_I18N.ar.home : GAINABLE_MA_I18N.fr.home)
        : {
            ...GAINABLE_MA_I18N.fr.home,
            nearbyExperts: "Experts recommandés à proximité",
            cityPlaceholder: "Ville, département ou code postal...",
        };

    // -- INIT STATE FROM URL PARAMS OR DEFAULTS --
    // Helper to get initial param value
    const getParam = (key: string) => searchParams?.get(key);
    const getListParam = (key: string) => searchParams?.get(key)?.split(',') || [];
    const getTypesParam = () => searchParams?.getAll('type');

    const filterParam = searchParams?.get('filter'); // Legacy support
    const typeParams = searchParams?.getAll('type') || [];

    // Determine initial filter state
    // Determine initial filter state
    const isDefault = typeParams.length === 0 && !filterParam;
    const initialSociete = isDefault || typeParams.includes('societe');
    const initialBureau = isDefault || typeParams.includes('bureau') || filterParam === 'bureau_etude';
    const initialDiag = isDefault || typeParams.includes('diag') || filterParam === 'diagnostiqueur';

    // Filters State
    const [expertFilters, setExpertFilters] = useState({
        societe: initialSociete,
        bureau: initialBureau,
        diag: initialDiag
    });

    const [locationFilter, setLocationFilter] = useState(getParam('city') || "");
    const [countryFilter, setCountryFilter] = useState(getParam('country') || "");
    const [verifiedOnly, setVerifiedOnly] = useState(
        getParam('verified') === 'true' || getParam('verified') === '1'
    );
    const [selectedTechs, setSelectedTechs] = useState<string[]>(getListParam('technologies').filter(Boolean));
    const [selectedDiags, setSelectedDiags] = useState<string[]>(getListParam('interventions').filter(Boolean));
    const [selectedBatiments, setSelectedBatiments] = useState<string[]>(getListParam('batiments').filter(Boolean));
    const INITIAL_BATCH = 12;
    const SCROLL_BATCH = 16;
    const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
    const loadMoreRef = useRef<HTMLDivElement | null>(null);

    // Pre-filter initialExperts synchronously for SSR consistency (page.tsx already puts FR first, MA last)
    const [experts, setExperts] = useState<any[]>(() => {
        const urlCountry = (getParam('country') || '').trim();
        const urlVerified = getParam('verified') === 'true' || getParam('verified') === '1';
        if (isDefault && !getParam('city') && !urlCountry && !urlVerified) {
            return initialExperts;
        }
        return initialExperts.filter((e) => {
            if (urlVerified && !e.isLabeled) return false;
            if (urlCountry) {
                if (normalizeExpertCountryIso(e.country) !== normalizeExpertCountryIso(urlCountry)) return false;
            }
            const types: string[] = e.expertTypes || [];
            const typeMatch =
                (initialSociete && types.includes('cvc_climatisation')) ||
                (initialBureau && types.includes('bureau_detude')) ||
                (initialDiag && types.includes('diagnostics_dpe'));
            if (!typeMatch) return false;
            const cityQ = (getParam('city') || '').trim().toLowerCase();
            if (cityQ && !(e.city || '').toLowerCase().includes(cityQ)) return false;
            return true;
        });
    });

    // Live Geo-IP 3-tier ordering on client mount:
    //   1) Near user's IP (<= 130 km in user's country),
    //   2) Rest of user's country in random order,
    //   3) Other countries in random order at the end.
    useEffect(() => {
        if (verifiedOnly || countryFilter || locationFilter || selectedTechs.length > 0 || selectedDiags.length > 0 || selectedBatiments.length > 0 || getParam('q')) {
            return;
        }
        let cancelled = false;

        const baseFiltered = initialExperts.filter((e) => {
            const types: string[] = e.expertTypes || [];
            return (
                (expertFilters.societe && types.includes('cvc_climatisation')) ||
                (expertFilters.bureau && types.includes('bureau_detude')) ||
                (expertFilters.diag && types.includes('diagnostics_dpe'))
            );
        });

        // Immediate domain-level pass while /api/geo resolves in ~15ms
        if (isMaroc) {
            setExperts(sortExpertsByIpGeo(baseFiltered, { ipCountry: "MA" }));
        }

        const geoParams = new URLSearchParams();
        const testCountry = searchParams?.get("testCountry");
        const testLat = searchParams?.get("testLat");
        const testLng = searchParams?.get("testLng");
        if (testCountry) geoParams.set("testCountry", testCountry);
        if (testLat) geoParams.set("testLat", testLat);
        if (testLng) geoParams.set("testLng", testLng);

        const qs = geoParams.toString();
        let idleTimer: ReturnType<typeof setTimeout> | null = null;

        fetch(`/api/geo${qs ? `?${qs}` : ""}`, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((geo) => {
                if (cancelled || !geo) return;
                const resolvedCountry = isMaroc && !testCountry ? "MA" : (geo.country || "FR");
                setGeoCountry(resolvedCountry);
                const sortedLocal = sortExpertsByIpGeo(baseFiltered, {
                    ipCountry: resolvedCountry,
                    ipLat: typeof geo.lat === "number" ? geo.lat : undefined,
                    ipLng: typeof geo.lng === "number" ? geo.lng : undefined,
                    nearbyRadiusKm: 130,
                });
                setExperts(sortedLocal);

                // For human visitors on gainable.fr, lazily hydrate extra international map pins after paint
                // without bloating SSR HTML or triggering on search/AI crawlers
                const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
                if (!isMaroc && !isSearchOrAiCrawler(ua)) {
                    idleTimer = setTimeout(() => {
                        if (cancelled) return;
                        fetch(`/api/experts/search${qs ? `?${qs}` : ""}`)
                            .then((r) => (r.ok ? r.json() : null))
                            .then((all: any[] | null) => {
                                if (cancelled || !Array.isArray(all) || all.length <= sortedLocal.length) return;
                                const seenIds = new Set(sortedLocal.map((e) => e.id));
                                const extraMapPins = all.filter((e) => {
                                    if (seenIds.has(e.id)) return false;
                                    if (normalizeExpertCountryIso(e.country) === "MA") return false;
                                    const types: string[] = e.expertTypes || [];
                                    return (
                                        (expertFilters.societe && types.includes("cvc_climatisation")) ||
                                        (expertFilters.bureau && types.includes("bureau_detude")) ||
                                        (expertFilters.diag && types.includes("diagnostics_dpe"))
                                    );
                                });
                                if (extraMapPins.length > 0) {
                                    setExperts([...sortedLocal, ...extraMapPins]);
                                }
                            })
                            .catch(() => {});
                    }, 1500);
                }
            })
            .catch(() => {});

        return () => {
            cancelled = true;
            if (idleTimer) clearTimeout(idleTimer);
        };
    }, [isMaroc]);
    const [isLoading, setIsLoading] = useState(false);

    const [selectedExperts, setSelectedExperts] = useState<any[]>([]);
    const [searchCoords, setSearchCoords] = useState<[number, number] | undefined>(undefined);

    const toggleExpertSelection = (expert: any) => {
        if (selectedExperts.find(e => e.id === expert.id)) {
            setSelectedExperts(prev => prev.filter(e => e.id !== expert.id));
        } else {
            if (selectedExperts.length >= 5) {
                alert("Vous pouvez sélectionner jusqu'à 5 professionnels maximum.");
                return;
            }
            setSelectedExperts(prev => [...prev, expert]);
        }
    };

    // Country selection with cross-platform redirection (Gainable.ma <-> Gainable.fr <-> DuctedExpert)
    const handleCountrySelection = (countryValue: string, countryCode: string) => {
        if (typeof window !== "undefined") {
            const host = window.location.hostname.toLowerCase();
            const isMoroccoHost = host.includes("gainable.ma") || isMaroc;

            // 1. France :
            if (countryCode === "fr") {
                if (isMoroccoHost) {
                    const currentParams = new URLSearchParams(window.location.search);
                    currentParams.delete("country");
                    const qs = currentParams.toString() ? `?${currentParams.toString()}` : "";
                    window.location.href = `https://www.gainable.fr${window.location.pathname}${qs}`;
                    return;
                }
                setCountryFilter(countryFilter === "France" ? "" : "France");
                return;
            }

            // 2. Suisse :
            if (countryCode === "ch") {
                if (isMoroccoHost) {
                    const currentParams = new URLSearchParams(window.location.search);
                    currentParams.set("country", "Suisse");
                    const qs = currentParams.toString() ? `?${currentParams.toString()}` : "";
                    window.location.href = `https://www.gainable.fr${window.location.pathname}${qs}`;
                    return;
                }
                setCountryFilter(countryFilter === "Suisse" ? "" : "Suisse");
                return;
            }

            // 3. Belgique :
            if (countryCode === "be") {
                if (isMoroccoHost) {
                    const currentParams = new URLSearchParams(window.location.search);
                    currentParams.set("country", "Belgique");
                    const qs = currentParams.toString() ? `?${currentParams.toString()}` : "";
                    window.location.href = `https://www.gainable.fr${window.location.pathname}${qs}`;
                    return;
                }
                setCountryFilter(countryFilter === "Belgique" ? "" : "Belgique");
                return;
            }

            // 4. Maroc :
            if (countryCode === "ma") {
                if (!isMoroccoHost) {
                    const currentParams = new URLSearchParams(window.location.search);
                    currentParams.delete("country");
                    const qs = currentParams.toString() ? `?${currentParams.toString()}` : "";
                    window.location.href = `https://www.gainable.ma${window.location.pathname}${qs}`;
                    return;
                }
                setCountryFilter(countryFilter === "Maroc" ? "" : "Maroc");
                return;
            }

            // 5. Autres pays internationaux (UK, USA, Allemagne, Finlande, etc.) -> DuctedExpert.com
            window.location.href = `https://www.ductedexpert.com/?country=${encodeURIComponent(countryValue)}`;
            return;
        }

        setCountryFilter(countryFilter === countryValue ? "" : countryValue);
    };

    // Fetch Experts Logic
    const fetchExperts = async () => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams();

            // Support test coordinates in query params for local testing
            const testCountry = searchParams?.get('testCountry');
            const testLat = searchParams?.get('testLat');
            const testLng = searchParams?.get('testLng');
            if (testCountry) params.append('testCountry', testCountry);
            if (testLat) params.append('testLat', testLat);
            if (testLng) params.append('testLng', testLng);

            // Map types
            if (expertFilters.societe) params.append('type', 'societe');
            if (expertFilters.bureau) params.append('type', 'bureau');
            if (expertFilters.diag) params.append('type', 'diag');

            if (locationFilter) {
                params.append('city', locationFilter);
                // GEOCODE ON SEARCH
                try {
                    // Smart Query Construction: If countryFilter is active, append it. Otherwise just use the input.
                    const query = locationFilter + (countryFilter ? `, ${countryFilter}` : "");
                    const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
                    if (geoRes.ok) {
                        const geoData = await geoRes.json();
                        if (geoData && geoData.length > 0) {
                            const lat = parseFloat(geoData[0].lat);
                            const lng = parseFloat(geoData[0].lon);
                            params.append('lat', lat.toString());
                            params.append('lng', lng.toString());
                            setSearchCoords([lat, lng]);
                        } else {
                            setSearchCoords(undefined);
                        }
                    }
                } catch (e) {
                    console.error("Geocoding failed for search:", e);
                }
            }
            if (countryFilter) {
                params.append('country', countryFilter);
            }
            if (verifiedOnly) {
                params.append('verified', 'true');
            }
            if (selectedTechs.length) params.append('technologies', selectedTechs.join(','));

            if (selectedDiags.length) params.append('interventions', selectedDiags.join(','));
            if (selectedBatiments.length) params.append('batiments', selectedBatiments.join(','));

            // Update URL shallowly
            router.replace(`${pathname}?${params.toString()}`, { scroll: false });

            const res = await fetch(`/api/experts/search?${params.toString()}`);
            if (res.ok) {
                const data = await res.json();
                setExperts(data);
                setVisibleCount(INITIAL_BATCH);
            }
        } catch (error) {
            console.error("Error fetching experts:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // Infinite scroll: automatically append next batch seamlessly before reaching bottom (keeps SSR HTML < 130 KB)
    useEffect(() => {
        const sentinel = loadMoreRef.current;
        if (!sentinel || visibleCount >= experts.length) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setVisibleCount((prev) => Math.min(prev + SCROLL_BATCH, experts.length));
                }
            },
            { rootMargin: "800px 0px" }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [visibleCount, experts.length]);

    // -- URL SYNC & FETCH LOGIC --
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            const hasInitialUrlFilters = Boolean(
                filterParam ||
                typeParams.length > 0 ||
                verifiedOnly ||
                locationFilter ||
                countryFilter ||
                selectedTechs.length > 0 ||
                selectedDiags.length > 0 ||
                selectedBatiments.length > 0 ||
                getParam('q')
            );
            if (!hasInitialUrlFilters) {
                return;
            }
        }

        // Debounce fetching
        const timer = setTimeout(() => {
            fetchExperts();
        }, 300);

        return () => clearTimeout(timer);

    }, [expertFilters, verifiedOnly, locationFilter, countryFilter, selectedTechs, selectedDiags, selectedBatiments, pathname, router]);


    const handleExpertChange = (key: keyof typeof expertFilters) => {
        setExpertFilters(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    // Explicit manual search trigger (acts as visual confirmation)
    const triggerSearch = () => {
        fetchExperts();
    };

    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const [mobileView, setMobileView] = useState<"list" | "map">("list");
    const [shouldMountMap, setShouldMountMap] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined" && window.innerWidth >= 1024) {
            setShouldMountMap(true);
        }
        const onResize = () => {
            if (window.innerWidth >= 1024) setShouldMountMap(true);
        };
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    const toggleMobileMap = () => {
        setShouldMountMap(true);
        setShowMobileFilters(false);
        setMobileView((prev) => {
            const next = prev === "list" ? "map" : "list";
            if (next === "map" && typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
            }
            return next;
        });
    };

    // Lock page vertical scrolling while mobile map mode is active so the map stays perfectly framed in the center
    useEffect(() => {
        if (typeof window === "undefined") return;
        const syncScrollLock = () => {
            if (mobileView === "map" && window.innerWidth < 1024) {
                document.documentElement.style.overflow = "hidden";
                document.body.style.overflow = "hidden";
            } else {
                document.documentElement.style.overflow = "";
                document.body.style.overflow = "";
            }
        };
        syncScrollLock();
        window.addEventListener("resize", syncScrollLock);
        return () => {
            window.removeEventListener("resize", syncScrollLock);
            document.documentElement.style.overflow = "";
            document.body.style.overflow = "";
        };
    }, [mobileView]);

    const handleLocateUserOnMap = async (coords: [number, number]) => {
        setSearchCoords(coords);
        try {
            const params = new URLSearchParams();
            if (expertFilters.societe) params.append("type", "societe");
            if (expertFilters.bureau) params.append("type", "bureau");
            if (expertFilters.diag) params.append("type", "diag");
            if (verifiedOnly) params.append("verified", "true");
            if (countryFilter) params.append("country", countryFilter);
            if (selectedTechs.length) params.append("technologies", selectedTechs.join(","));
            if (selectedDiags.length) params.append("interventions", selectedDiags.join(","));
            if (selectedBatiments.length) params.append("batiments", selectedBatiments.join(","));
            params.append("lat", coords[0].toString());
            params.append("lng", coords[1].toString());

            const res = await fetch(`/api/experts/search?${params.toString()}`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    setExperts(data);
                    setVisibleCount(INITIAL_BATCH);
                }
            }
        } catch (err) {
            console.error("GPS search error:", err);
        }
    };

    return (
        <div
            className={
                mobileView === "map"
                    ? "fixed inset-x-0 top-16 md:top-20 bottom-0 z-40 bg-slate-50 font-sans flex flex-col overflow-hidden overscroll-none lg:static lg:inset-auto lg:z-auto lg:min-h-screen lg:overflow-visible"
                    : "min-h-screen bg-slate-50 font-sans flex flex-col"
            }
        >


            {/* --- TOP FILTER BAR --- */}
            <div
                className={`bg-white border-b border-slate-200/80 shadow-xs z-30 transition-all shrink-0 ${
                    mobileView === "map"
                        ? "relative lg:sticky lg:top-20 max-h-[46dvh] overflow-y-auto lg:max-h-none lg:overflow-visible"
                        : "sticky top-16 md:top-20"
                }`}
            >
                <div className="container mx-auto px-4 py-3">
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">

                        {/* Mobile Toggle & Label */}
                        <div className="flex items-center justify-between w-full lg:w-auto lg:hidden gap-2">
                            <span className="text-sm font-bold text-[#1F2D3D]">{t.filterLabel || "Filtres :"}</span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={toggleMobileMap}
                                    className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-md border transition-colors ${
                                        mobileView === "map"
                                            ? "bg-[#1F2D3D] text-white border-[#1F2D3D]"
                                            : "bg-white text-[#1F2D3D] border-slate-300"
                                    }`}
                                >
                                    {mobileView === "map" ? (
                                        <>
                                            <List className="w-4 h-4 text-[#D59B2B]" />
                                            <span>{isMaroc && language === "ar" ? "القائمة" : "Liste"}</span>
                                        </>
                                    ) : (
                                        <>
                                            <MapIcon className="w-4 h-4 text-[#D59B2B]" />
                                            <span>{isMaroc && language === "ar" ? "الخريطة" : "Carte"}</span>
                                        </>
                                    )}
                                </button>
                                <button
                                    onClick={() => setShowMobileFilters(!showMobileFilters)}
                                    aria-label={showMobileFilters ? (t.hideFilters || "Masquer les filtres") : (t.showFilters || "Afficher les filtres")}
                                    aria-expanded={showMobileFilters}
                                    className="flex items-center gap-1.5 text-sm font-medium text-[#D59B2B] border border-[#D59B2B] px-3 py-1.5 rounded-md"
                                >
                                    <Filter className="w-4 h-4" />
                                    {showMobileFilters ? (t.hideFilters || "Masquer") : (t.showFilters || "Afficher")}
                                </button>
                            </div>
                        </div>

                        {/* Filters List - Hidden on Mobile unless toggled */}
                        <div className={`${showMobileFilters ? 'flex' : 'hidden'} lg:flex flex-wrap items-center gap-3 w-full lg:w-auto border-b lg:border-b-0 pb-4 lg:pb-0 border-slate-100 mb-2 lg:mb-0`}>
                            <span className="hidden lg:inline text-sm font-bold text-[#1F2D3D] mr-1">{t.filterLabel || "Filtres :"}</span>

                            {/* Filter 0: 1-Click Expert Vérifié Toggle */}
                            <button
                                type="button"
                                aria-pressed={verifiedOnly}
                                onClick={() => setVerifiedOnly((prev) => !prev)}
                                className={`flex items-center gap-1.5 px-3.5 h-10 rounded-md border text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                                    verifiedOnly
                                        ? 'border-[#D59B2B] bg-[#FFF8ED] text-[#D59B2B] ring-1 ring-[#D59B2B]/30 shadow-xs'
                                        : 'border-slate-300 bg-white text-slate-700 hover:border-[#D59B2B] hover:text-[#1F2D3D]'
                                }`}
                            >
                                <ShieldCheck className="w-4 h-4 text-[#D59B2B] shrink-0" aria-hidden="true" />
                                <span>{isMaroc && language === "ar" ? GAINABLE_MA_I18N.ar.nav.verifiedExpert : "Expert Vérifié"}</span>
                                {verifiedOnly && <Check className="w-3.5 h-3.5 text-[#D59B2B] shrink-0" aria-hidden="true" />}
                            </button>

                            {/* Filter 1: Type d'expert */}
                            <FilterDropdown label={t.expertTypeFilter || "Type d'expert"} active={expertFilters.societe || expertFilters.bureau || expertFilters.diag}>
                                <div className="space-y-3">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            className="rounded accent-[#D59B2B] w-4 h-4"
                                            checked={expertFilters.societe}
                                            onChange={() => handleExpertChange('societe')}
                                        />
                                        <span className={`text-sm ${expertFilters.societe ? 'text-[#D59B2B] font-bold' : 'text-slate-600 font-medium'}`}>{t.hvacCompany || "Société experte en climatisation"}</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            className="rounded accent-[#D59B2B] w-4 h-4"
                                            checked={expertFilters.bureau}
                                            onChange={() => handleExpertChange('bureau')}
                                        />
                                        <span className={`text-sm ${expertFilters.bureau ? 'text-[#D59B2B] font-bold' : 'text-slate-600'}`}>{t.engineeringOffice || "Bureau d’étude"}</span>
                                    </label>
                                    {!isMaroc && (
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                className="rounded accent-[#D59B2B] w-4 h-4"
                                                checked={expertFilters.diag}
                                                onChange={() => handleExpertChange('diag')}
                                            />
                                            <span className={`text-sm ${expertFilters.diag ? 'text-[#D59B2B] font-bold' : 'text-slate-600'}`}>{t.diagImmo || "Diagnostiqueur immobilier"}</span>
                                        </label>
                                    )}
                                </div>
                            </FilterDropdown>

                            {/* Filter 3: Technologies (Only for Sociétés) */}
                            {expertFilters.societe && (
                                <FilterDropdown label={t.technologiesFilter || "Technologies"} active={selectedTechs.length > 0}>
                                    <div className="space-y-2">
                                        {EXPERT_TECHNOLOGIES.map((item) => (
                                            <label key={item} className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    className="rounded accent-[#D59B2B] w-4 h-4"
                                                    checked={selectedTechs.includes(item)}
                                                    onChange={(e) => {
                                                        if (e.target.checked) setSelectedTechs([...selectedTechs, item]);
                                                        else setSelectedTechs(selectedTechs.filter(t => t !== item));
                                                    }}
                                                />
                                                <span className="text-sm text-slate-600">{item}</span>
                                            </label>
                                        ))}
                                    </div>
                                </FilterDropdown>
                            )}

                            {/* Filter 3b: Diagnostics (Hors Maroc uniquement) */}
                            {!isMaroc && (expertFilters.diag || expertFilters.bureau) && (
                                <FilterDropdown label="Types de diagnostic" active={selectedDiags.length > 0}>
                                    <div className="space-y-2">
                                        {EXPERT_INTERVENTIONS_DIAG.map((item) => (
                                            <label key={item} className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    className="rounded accent-[#D59B2B] w-4 h-4"
                                                    checked={selectedDiags.includes(item)}
                                                    onChange={(e) => {
                                                        if (e.target.checked) setSelectedDiags([...selectedDiags, item]);
                                                        else setSelectedDiags(selectedDiags.filter(d => d !== item));
                                                    }}
                                                />
                                                <span className="text-sm text-slate-600">{item.replace(/_/g, ' ')}</span>
                                            </label>
                                        ))}
                                    </div>
                                </FilterDropdown>
                            )}

                            {/* Filter 4: Bâtiment (For Everyone) */}
                            <FilterDropdown label={t.buildingTypeFilter || "Type de bâtiment"} active={selectedBatiments.length > 0}>
                                <div className="space-y-2">
                                    {EXPERT_BATIMENTS.map((item) => (
                                        <label key={item} className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                className="rounded accent-[#D59B2B] w-4 h-4"
                                                checked={selectedBatiments.includes(item)}
                                                onChange={(e) => {
                                                    if (e.target.checked) setSelectedBatiments([...selectedBatiments, item]);
                                                    else setSelectedBatiments(selectedBatiments.filter(b => b !== item));
                                                }}
                                            />
                                            <span className="text-sm text-slate-600">{item}</span>
                                        </label>
                                    ))}
                                </div>
                            </FilterDropdown>

                            {/* Filter: Pays (Même déroulé que DuctedExpert.com) */}
                            <FilterDropdown label={t.countryFilter || "Pays"} active={!!countryFilter}>
                                <div className="space-y-1 max-h-72 overflow-y-auto pr-1 min-w-[210px]">
                                    {INTERNATIONAL_COUNTRIES.map((c) => {
                                        const isChecked = countryFilter === c.value;
                                        let badge: string | null = null;
                                        if (isMaroc && ["fr", "ch", "be"].includes(c.code)) {
                                            badge = ".FR ↗";
                                        } else if (!isMaroc && c.code === "ma") {
                                            badge = ".MA ↗";
                                        } else if (!["fr", "ch", "be", "ma"].includes(c.code)) {
                                            badge = "GLOBAL ↗";
                                        }

                                        return (
                                            <label
                                                key={c.code}
                                                className="flex items-center justify-between gap-2.5 px-2 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors group"
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    <input
                                                        type="checkbox"
                                                        className="rounded accent-[#D59B2B] w-4 h-4 shrink-0 cursor-pointer"
                                                        checked={isChecked}
                                                        onChange={() => handleCountrySelection(c.value, c.code)}
                                                    />
                                                    <CountryFlag code={c.code} alt={c.label} className="w-5 h-3.5" />
                                                    <span className="text-sm font-medium text-slate-700 group-hover:text-[#1F2D3D]">
                                                        {c.label}
                                                    </span>
                                                </div>
                                                {badge && (
                                                    <span className="text-[10px] text-[#D59B2B] font-bold tracking-wider shrink-0">
                                                        {badge}
                                                    </span>
                                                )}
                                            </label>
                                        );
                                    })}
                                </div>
                            </FilterDropdown>

                            <button
                                aria-label="Réinitialiser les filtres"
                                onClick={() => {
                                    setExpertFilters({ societe: true, bureau: true, diag: true });
                                    setVerifiedOnly(false);
                                    setSelectedTechs([]);
                                    setSelectedDiags([]);
                                    setSelectedBatiments([]);
                                    setLocationFilter("");
                                    setCountryFilter("");
                                    setSearchCoords(undefined);
                                }}
                                className="p-2 text-slate-400 hover:text-[#D59B2B] hover:bg-slate-50 rounded-md transition-colors"
                            >
                                <RefreshCcw className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Search Input Group */}
                        <div className="flex items-center gap-2 w-full lg:w-auto">
                            <div className="relative flex-1 min-w-0 lg:w-72">
                                <MapPin className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
                                <input
                                    type="text"
                                    placeholder={t.cityPlaceholder || "Ville, département..."}
                                    value={locationFilter}
                                    onChange={(e) => setLocationFilter(e.target.value)}
                                    aria-label="Rechercher par ville ou département"
                                    className="w-full pl-10 pr-4 rtl:pl-4 rtl:pr-10 h-10 rounded-md border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#D59B2B] focus:border-transparent text-sm"
                                />
                            </div>
                            <Button
                                aria-label="Lancer la recherche"
                                onClick={triggerSearch}
                                className="bg-[#D59B2B] hover:bg-[#b88622] text-white h-10 px-4 flex items-center gap-2 shadow-sm whitespace-nowrap"
                            >
                                <span className="hidden sm:inline">{t.searchBtn}</span>
                                <Filter className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- MAIN CONTENT (Split View on Desktop, Perfectly Framed Locked Map on Mobile) --- */}
            <div
                className={
                    mobileView === "map"
                        ? "flex-1 min-h-0 flex flex-col px-2.5 py-2.5 lg:block lg:container lg:mx-auto lg:px-4 lg:py-8"
                        : "flex-1 container mx-auto px-4 py-4 lg:py-8"
                }
            >
                <div
                    className={
                        mobileView === "map"
                            ? "flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:h-full"
                            : "grid grid-cols-1 lg:grid-cols-12 gap-8 h-full"
                    }
                >

                    {/* --- LEFT: LISTING (Scrollable) --- */}
                    <main className={`${mobileView === "map" ? "hidden lg:block" : "block"} lg:col-span-7 space-y-6 pb-16 lg:pb-0`}>
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold text-[#1F2D3D]">{t.nearbyExperts}</h2>
                            {/* Count hidden as requested */}
                        </div>

                        <div className="space-y-4">
                            {isLoading ? (
                                <p>{t.loadingExperts}</p>
                            ) : experts.length > 0 ? (
                                experts
                                    .slice(0, visibleCount)
                                    .map((pro) => (
                                    <ProCard
                                        key={pro.id}
                                        id={pro.id}
                                        slug={pro.slug}
                                        {...pro}
                                        selectable={true}
                                        priority={false}
                                        isSelected={!!selectedExperts.find(e => e.id === pro.id)}
                                        onToggleSelect={() => toggleExpertSelection({
                                            id: pro.id,
                                            nom_entreprise: pro.nom_entreprise || pro.name,
                                            expert_type: pro.expertTypes?.[0] || 'cvc_climatisation',
                                            ville: pro.city
                                        })}
                                        // Pass specific Action Component for the 'Devis' button
                                        actionButton={
                                            <ContactWizard
                                                preSelectedExperts={[{
                                                    id: pro.id,
                                                    nom_entreprise: pro.nom_entreprise || pro.name,
                                                    expert_type: pro.expertTypes?.[0] || 'cvc_climatisation',
                                                    ville: pro.city
                                                }]}
                                                triggerButton={
                                                    <Button className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold">
                                                        {t.freeQuote}
                                                    </Button>
                                                }
                                            />
                                        }
                                    />
                                ))
                            ) : (
                                <NoResultsForm location={locationFilter} />
                            )}
                        </div>

                        {/* Seamless infinite-scroll sentinel (no 1..9 pagination buttons, keeps SSR HTML fast & light) */}
                        {visibleCount < experts.length && (
                            <div ref={loadMoreRef} className="h-8 w-full" aria-hidden="true" />
                        )}
                    </main>

                    {/* --- RIGHT: MAP (Sticky on Desktop, Full Framed Viewport on Mobile when toggled) --- */}
                    <aside
                        className={`${
                            mobileView === "map"
                                ? "flex-1 min-h-0 h-full w-full block"
                                : "hidden"
                        } lg:block lg:col-span-5 lg:h-[calc(100vh-176px)] lg:sticky lg:top-[156px]`}
                    >
                        <div className="w-full h-full bg-slate-200 rounded-2xl lg:rounded-xl overflow-hidden relative border border-slate-300 shadow-md group isolate z-0">
                            {shouldMountMap && (
                                <SearchMap
                                    experts={experts}
                                    hasLocationFilter={!!locationFilter}
                                    initialView={activeView}
                                    searchCoords={searchCoords}
                                    countryFilter={countryFilter}
                                    visibleKey={`${mobileView}-${showMobileFilters}`}
                                    onLocateUser={handleLocateUserOnMap}
                                    labels={
                                        isMaroc && language === "ar"
                                            ? {
                                                  aroundMe: "بالقرب مني",
                                                  locating: "جاري تحديد الموقع...",
                                                  geoDenied: "يرجى تفعيل تحديد الموقع الجغرافي في متصفحك لعرض الخبراء القريبين منك.",
                                                  verifiedBadge: GAINABLE_MA_I18N.ar.nav.verifiedExpert,
                                                  viewProfile: GAINABLE_MA_I18N.ar.home.viewProfile,
                                                  freeQuote: GAINABLE_MA_I18N.ar.home.freeQuote,
                                              }
                                            : {
                                                  aroundMe: "Autour de moi",
                                                  locating: "Localisation...",
                                                  verifiedBadge: "Expert Vérifié",
                                                  viewProfile: t.viewProfile || "Voir la fiche",
                                                  freeQuote: t.freeQuote || "Devis gratuit",
                                              }
                                    }
                                    renderQuoteAction={(pro) => (
                                        <ContactWizard
                                            preSelectedExperts={[{
                                                id: pro.id,
                                                nom_entreprise: pro.nom_entreprise || pro.name,
                                                expert_type: pro.expertTypes?.[0] || 'cvc_climatisation',
                                                ville: pro.city,
                                            }]}
                                            triggerButton={
                                                <button
                                                    type="button"
                                                    className="h-9 w-full rounded-xl bg-[#D59B2B] hover:bg-[#b88622] text-white text-xs font-bold flex items-center justify-center transition-colors cursor-pointer shadow-xs"
                                                >
                                                    {t.freeQuote || "Devis gratuit"}
                                                </button>
                                            }
                                        />
                                    )}
                                />
                            )}
                        </div>
                    </aside>
                </div>

                {/* FLOATING MOBILE PILL: CARTE / LISTE (Airbnb-style thumb button) */}
                <div
                    className={`fixed ${
                        selectedExperts.length > 0 ? "bottom-24" : "bottom-5"
                    } left-1/2 -translate-x-1/2 z-40 lg:hidden`}
                >
                    <button
                        type="button"
                        onClick={toggleMobileMap}
                        className="bg-[#1F2D3D] hover:bg-slate-800 text-white border-2 border-[#D59B2B]/80 shadow-2xl rounded-full px-5 py-3 font-bold text-sm flex items-center gap-2.5 active:scale-95 transition-all whitespace-nowrap"
                    >
                        {mobileView === "map" ? (
                            <>
                                <List className="w-4 h-4 text-[#D59B2B]" />
                                <span>{isMaroc && language === "ar" ? "عرض القائمة" : "Voir la liste"}</span>
                            </>
                        ) : (
                            <>
                                <MapIcon className="w-4 h-4 text-[#D59B2B]" />
                                <span>{isMaroc && language === "ar" ? "البحث في الخريطة" : "Voir la carte"}</span>
                            </>
                        )}
                    </button>
                </div>
                {/* FLOATING ACTION BAR FOR SELECTION */}
                {selectedExperts.length > 0 && (
                    <div className="fixed bottom-5 left-1/2 transform -translate-x-1/2 z-40 w-[95%] max-w-lg">
                        <div className="bg-[#1F2D3D] text-white rounded-xl shadow-2xl p-4 flex items-center justify-between border border-slate-700">
                            <div className="flex items-center gap-3">
                                <div className="bg-[#D59B2B] text-white font-bold w-10 h-10 rounded-full flex items-center justify-center">
                                    {selectedExperts.length}
                                </div>
                                <div className="text-sm">
                                    <span className="font-bold block">Professionnels sélectionnés</span>
                                    <span className="text-slate-300 text-xs">Gratuit & Sans engagement</span>
                                </div>
                            </div>

                            <ContactWizard
                                preSelectedExperts={selectedExperts}
                                triggerButton={
                                    <Button className="bg-white text-[#1F2D3D] hover:bg-slate-100 font-bold px-6">
                                        Demander un devis
                                    </Button>
                                }
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function SearchPageClient({ initialExperts = [], initialView }: { initialExperts?: any[], initialView?: { center: number[], zoom: number } }) {
    // Default fallback sur Gainable.fr: cadrage France
    const safeView = initialView || { center: [46.603354, 1.888334], zoom: 6 };
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Chargement...</div>}>
            <SearchPageContent initialExperts={initialExperts} initialView={safeView} />
        </Suspense>
    );
}
