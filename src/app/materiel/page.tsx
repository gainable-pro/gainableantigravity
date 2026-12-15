"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  Search, 
  Filter, 
  Download, 
  AlertTriangle, 
  ShieldAlert,
  Wrench, 
  FileText, 
  Info,
  ChevronDown,
  RefreshCw,
  HelpCircle
} from "lucide-react";

// Importer les données du catalogue
import rawCatalog from "@/data/sonepar_catalog.json";

// Types des données
interface Product {
  brand: string;
  title: string;
  soneparSku: string;
  manufacturerSku: string;
  price: string;
  publicPriceHt?: number;
  publicPriceTtc?: string;
  seer: string;
  scop: string;
  fluid: string;
  pdfs: string[];
  localPdfs: string[];
  imageUrl: string;
  localImage: string;
  url: string;
}

// Génère un slug SEO à partir de la référence fabricant
function toSlug(sku: string): string {
  return sku
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Catégorisation dynamique par rapport au titre
function getProductType(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("pack") && (t.includes("plenum") || t.includes("plénum") || t.includes("zoning") || t.includes("webserver"))) return "Pack Plénum Zoning";
  if (t.includes("gainable") || (t.includes("plénum") && !t.includes("pack"))) return "Gainable";
  if (t.includes("plafonnier") || t.includes("plafonni")) return "Plafonnier";
  if (t.includes("cassette")) return "Cassette";
  if (t.includes("mural") || t.includes("murale")) return "Mural";
  if (t.includes("console")) return "Console";
  if (t.includes("groupe extérieur") || t.includes("unité extérieure") || t.includes("groupe ext") || t.includes("ue ")) return "Groupe Extérieur";
  return "Accessoires / Autre";
}

// Formatage du tarif public officiel (HT + TTC)
function getPublicPrice(product: Product): {
  htDisplay: string;
  ttcDisplay: string;
  rawHt: number;
} {
  let htNum = product.publicPriceHt;
  if (typeof htNum !== "number" || isNaN(htNum)) {
    const cleanStr = (product.price || "").replace(/[^\d,.-]/g, "").replace(",", ".");
    htNum = parseFloat(cleanStr);
  }

  if (!htNum || isNaN(htNum)) {
    return { htDisplay: "Sur devis", ttcDisplay: "", rawHt: 0 };
  }

  const formattedHt = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(htNum) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(htNum);

  const ttcStr =
    product.publicPriceTtc ||
    `${new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(htNum * 1.2)} TTC`;

  return {
    htDisplay: `${formattedHt} HT`,
    ttcDisplay: ttcStr,
    rawHt: htNum,
  };
}

export default function MaterielPage() {
  const products = rawCatalog as Product[];

  // États pour les filtres
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedFluid, setSelectedFluid] = useState<string>("all");
  const [priceSort, setPriceSort] = useState<string>("default");
  
  // Pagination / Load More
  const [visibleCount, setVisibleCount] = useState(12);

  // Listes d'options de filtres uniques
  const brands = useMemo(() => ["DAIKIN", "MITSUBISHI ELECTRIC", "HEIWA", "AIRZONE"], []);
  const types = useMemo(() => ["Pack Plénum Zoning", "Gainable", "Plafonnier", "Cassette", "Mural", "Console", "Groupe Extérieur", "Accessoires / Autre"], []);
  const fluids = useMemo(() => {
    const set = new Set<string>();
    products.forEach(p => {
      if (p.fluid) set.add(p.fluid.trim().toUpperCase());
    });
    return Array.from(set).filter(Boolean);
  }, [products]);

  // Filtrage et tri des produits
  const filteredProducts = useMemo(() => {
    let result = products.map(p => ({
      ...p,
      derivedType: getProductType(p.title),
      publicPrice: getPublicPrice(p)
    }));

    // Recherche textuelle (Designation, SKU, Ref Fabricant)
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        p => 
          p.title.toLowerCase().includes(q) ||
          p.soneparSku.toLowerCase().includes(q) ||
          p.manufacturerSku.toLowerCase().includes(q)
      );
    }

    // Filtre Marque
    if (selectedBrands.length > 0) {
      result = result.filter(p => selectedBrands.includes(p.brand.toUpperCase()));
    }

    // Filtre Type
    if (selectedTypes.length > 0) {
      result = result.filter(p => selectedTypes.includes(p.derivedType));
    }

    // Filtre Fluide
    if (selectedFluid !== "all") {
      result = result.filter(p => p.fluid && p.fluid.toUpperCase() === selectedFluid);
    }

    // Tri par prix
    if (priceSort === "asc") {
      result.sort((a, b) => a.publicPrice.rawHt - b.publicPrice.rawHt);
    } else if (priceSort === "desc") {
      result.sort((a, b) => b.publicPrice.rawHt - a.publicPrice.rawHt);
    }

    return result;
  }, [products, searchQuery, selectedBrands, selectedTypes, selectedFluid, priceSort]);

  // Réinitialiser les filtres
  const resetFilters = () => {
    setSearchQuery("");
    setSelectedBrands([]);
    setSelectedTypes([]);
    setSelectedFluid("all");
    setPriceSort("default");
    setVisibleCount(12);
  };

  // Gestionnaires de clic pour filtres
  const toggleBrand = (brand: string) => {
    setSelectedBrands(prev =>
      prev.includes(brand) ? prev.filter(b => b !== brand) : [...prev, brand]
    );
    setVisibleCount(12);
  };

  const toggleType = (type: string) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
    setVisibleCount(12);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Accueil",
                item: "https://www.gainable.fr",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Matériel Climatisation",
                item: "https://www.gainable.fr/materiel",
              },
            ],
          }),
        }}
      />
      {/* Hero Header */}
      <section className="relative overflow-hidden bg-[#1F2D3D] text-white py-16 px-4">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#2c3e50,transparent)] opacity-40"></div>
        <div className="container mx-auto max-w-7xl relative z-10">
          <div className="max-w-3xl">
            <span className="inline-block px-3 py-1 bg-[#D59B2B]/20 text-[#D59B2B] text-xs font-semibold uppercase tracking-wider rounded-full mb-4">
              Catalogue Matériel
            </span>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 font-outfit !text-white">
              Tarifs et Fiches Techniques CVC
            </h1>
            <p className="text-lg text-slate-300 mb-0 leading-relaxed">
              389 références : fiches techniques (SEER, SCOP, fluides), tarifs publics officiels (HT et TTC) et documentation PDF — Daikin, Mitsubishi Electric, Heiwa et packs Airzone.
            </p>
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-7xl px-4 py-8">
        
        {/* Warning / Expert Advising Cards Banner */}
        <section className="bg-white border-l-4 border-[#D59B2B] rounded-r-xl shadow-sm p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <div className="p-3 bg-[#D59B2B]/10 rounded-lg text-[#D59B2B] shrink-0">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-slate-900 mb-2 font-outfit">
                ⚠️ Réglementation Importante & Garanties Constructeurs
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-sm text-slate-600 mt-4">
                <div className="space-y-2">
                  <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-[#D59B2B] rounded-full"></span>
                    Attestation de Capacité
                  </h4>
                  <p>
                    L'achat de matériel contenant des fluides frigorigènes impose la détention d'une <strong>attestation de capacité</strong>. Le raccordement et la mise en service doivent être effectués par un professionnel agréé.
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-[#D59B2B] rounded-full"></span>
                    Alerte sur les sites étrangers
                  </h4>
                  <p>
                    Attention aux sites étrangers dits "exotiques". Si vous y achetez votre matériel, vous ferez face à d'immenses difficultés pour le SAV en France et les garanties constructeurs seront souvent annulées.
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-[#D59B2B] rounded-full"></span>
                    L'achat clé en main via nos experts
                  </h4>
                  <p>
                    Nos installateurs partenaires se fournissent en direct chez des distributeurs officiels français (CD Sud / Sonepar / Clim+ / Andrety / Cédéo). Ils vous proposent des packs matériel + pose avec garantie décennale complète.
                  </p>
                </div>
              </div>
              {/* Conseil expert : Éviter l'achat en ligne autonome et privilégier l'installateur */}
              <div className="mt-6 p-5 bg-amber-50/90 border border-amber-200 rounded-xl">
                <h4 className="text-base font-bold text-[#1F2D3D] flex items-center gap-2 mb-2.5">
                  <Wrench className="w-5 h-5 text-[#D59B2B] shrink-0" />
                  Pourquoi confier la commande et le dimensionnement à l'installateur ?
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed mb-3">
                  <strong>Évitez impérativement d'acheter vous-même votre matériel sur des plateformes en ligne.</strong> Il est toujours préférable que votre installateur certifié prenne directement en charge l'achat, la commande et le dimensionnement complet. Même avec tous les outils et simulateurs en ligne disponibles, <strong>seul un expert sur le terrain peut vous conseiller avec précision</strong> : calcul exact de la puissance thermique, nombre d'unités ou de splits, positionnement stratégique des unités intérieures, calcul des débits d'air (m³/h) et nombre de bouches de soufflage pour un confort thermique et acoustique irréprochable.
                </p>
                <div className="bg-white/90 border border-amber-200/80 rounded-lg p-3.5 space-y-2">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    Les erreurs critiques et pièges qu'un artisan qualifié vous évite :
                  </p>
                  <ul className="text-xs sm:text-sm space-y-2 text-slate-600 list-disc list-inside pl-1">
                    <li>
                      <strong className="text-slate-800">Sous-dimensionnement ou sur-dimensionnement :</strong> dans les deux cas, cela provoque une <strong>usure prématurée du matériel et du compresseur</strong> (cycles courts et arrêts incessants en sur-dimensionnement qui usent prématurément le moteur, ou surrégime permanent avec surconsommation électrique en sous-dimensionnement).
                    </li>
                    <li>
                      <strong className="text-slate-800">Gainable posé sans système de régulation (zoning) :</strong> pour casser les prix et afficher un devis attractif, certains font l'impasse sur la régulation pièce par pièce. Résultat : températures incontrôlables, certaines pièces surchauffées, d'autres trop froides et gaspillage d'énergie.
                    </li>
                    <li>
                      <strong className="text-slate-800">Grilles de reprise d'air mal positionnées :</strong> une reprise installée à proximité directe des WC, d'une cuisine ou d'une issue aspire les polluants et odeurs pour les réinjecter en boucle dans toute la maison.
                    </li>
                    <li>
                      <strong className="text-slate-800">Évacuation des condensats dans le tout-à-l'égout :</strong> raccordée directement sans siphon sec anti-désamorçage, elle aspire les gaz d'égout et diffuse des remontées d'odeurs pestilentielles dans vos pièces.
                    </li>
                    <li>
                      <strong className="text-slate-800">Unité intérieure au-dessus d'une tête de lit :</strong> inconfort thermique garanti avec courant d'air froid sur le dormeur et résonance acoustique nocturne.
                    </li>
                    <li>
                      <strong className="text-slate-800">Unité intérieure posée trop haut sous plafond :</strong> mauvaise recirculation de l'air ambiant et stratification de la chaleur (le chaud reste bloqué en hauteur en hiver).
                    </li>
                    <li>
                      <strong className="text-slate-800">Raccordement électrique non conforme :</strong> section de câble non adaptée ou protection inadéquate pouvant griller les cartes électroniques inverter et entraîner un refus de garantie constructeur.
                    </li>
                    <li>
                      <strong className="text-amber-800">⚠️ Une tarification anormalement basse doit être un signal d'alarme :</strong> un prix cassé dissimule systématiquement des concessions dangereuses (matériel non garanti en France, absence d'assurance décennale valide, matériel sans régulation ou mise en service bâclée sans tirage au vide ni épreuve sous azote).
                    </li>
                  </ul>
                  <p className="pt-2 text-xs sm:text-sm font-semibold text-[#1F2D3D]">
                    👉 Seul un expert frigoriste / CVC qualifié est capable de dimensionner vos débits réels, de vous guider de A à Z et de vous garantir une installation silencieuse, pérenne et 100% assurée.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-4 items-center justify-between border-t border-slate-200 pt-4 bg-slate-50/80 -mx-6 -mb-6 p-4 rounded-b-xl">
                <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900 bg-amber-50 border-2 border-[#D59B2B] px-4 py-3 rounded-lg shadow-sm">
                  <Info className="w-5 h-5 text-[#D59B2B] shrink-0" />
                  <span>
                    <strong>Les tarifs affichés ci-dessous sont des tarifs publics officiels (HT et TTC). Passez par votre installateur pour bénéficier d&apos;une tarification négociée fournisseur.</strong>
                  </span>
                </div>
                <Link href="/" className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 bg-[#1F2D3D] hover:bg-[#D59B2B] text-white text-xs sm:text-sm font-bold rounded-lg transition-all shadow-md hover:shadow-lg">
                  Faire installer mon matériel
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Main Interface Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Filters Sidebar */}
          <aside className="space-y-6 lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-100 sticky top-28">
              
              {/* Header filtres */}
              <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-6">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 font-outfit">
                  <Filter className="h-4 w-4 text-[#D59B2B]" />
                  Filtres de recherche
                </h3>
                {(selectedBrands.length > 0 || selectedTypes.length > 0 || selectedFluid !== "all" || searchQuery !== "" || priceSort !== "default") && (
                  <button 
                    onClick={resetFilters} 
                    className="text-xs text-[#D59B2B] hover:underline flex items-center gap-1 font-medium"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Effacer
                  </button>
                )}
              </div>

              {/* Barre de Recherche */}
              <div className="mb-6">
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                  Rechercher
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ref, designation..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setVisibleCount(12);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-[#D59B2B] transition-all"
                  />
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                </div>
              </div>

              {/* Filtre Marques */}
              <div className="mb-6">
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-3">
                  Marque
                </label>
                <div className="space-y-2">
                  {brands.map(brand => (
                    <label key={brand} className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(brand)}
                        onChange={() => toggleBrand(brand)}
                        className="rounded border-slate-300 text-[#D59B2B] focus:ring-[#D59B2B]"
                      />
                      {brand === "MITSUBISHI ELECTRIC" ? "Mitsubishi" : brand.charAt(0) + brand.slice(1).toLowerCase()}
                    </label>
                  ))}
                </div>
              </div>

              {/* Filtre Catégorie / Type */}
              <div className="mb-6">
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-3">
                  Catégorie
                </label>
                <div className="space-y-2">
                  {types.map(type => (
                    <label key={type} className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTypes.includes(type)}
                        onChange={() => toggleType(type)}
                        className="rounded border-slate-300 text-[#D59B2B] focus:ring-[#D59B2B]"
                      />
                      {type}
                    </label>
                  ))}
                </div>
              </div>

              {/* Filtre Fluide */}
              <div className="mb-6">
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                  Fluide Réfrigérant
                </label>
                <select
                  value={selectedFluid}
                  onChange={(e) => {
                    setSelectedFluid(e.target.value);
                    setVisibleCount(12);
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-[#D59B2B] transition-all"
                >
                  <option value="all">Tous les fluides</option>
                  {fluids.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              {/* Tri par Prix */}
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                  Trier par tarif public
                </label>
                <select
                  value={priceSort}
                  onChange={(e) => setPriceSort(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-[#D59B2B] transition-all"
                >
                  <option value="default">Par défaut</option>
                  <option value="asc">Tarif : croissant</option>
                  <option value="desc">Tarif : décroissant</option>
                </select>
              </div>

            </div>
          </aside>

          {/* Product Grid Area */}
          <main className="lg:col-span-3 space-y-6">
            
            {/* Infos rapides résultats */}
            <div className="flex justify-between items-center">
              <p className="text-sm text-slate-500 font-medium">
                <strong>{filteredProducts.length}</strong> matériels correspondent à vos critères
              </p>
            </div>

            {/* Grille */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-slate-100 rounded-2xl p-12 text-center shadow-sm">
                <div className="max-w-md mx-auto">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                    <Search className="h-8 w-8" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2 font-outfit">Aucun matériel trouvé</h3>
                  <p className="text-sm text-slate-500 mb-6">
                    Essayez de modifier vos filtres ou réinitialisez la recherche pour voir tous les produits.
                  </p>
                  <button 
                    onClick={resetFilters}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1F2D3D] hover:bg-[#D59B2B] text-white text-sm font-semibold rounded-lg transition-all"
                  >
                    Réinitialiser les filtres
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.slice(0, visibleCount).map((product, idx) => {
                    const localImg = product.localImage ? `/${product.localImage}` : "/assets/placeholder-ac.png";
                    const isPremium = product.brand.toUpperCase() === "DAIKIN" || product.brand.toUpperCase() === "MITSUBISHI ELECTRIC";
                    
                    return (
                      <Link
                        key={`${product.soneparSku}-${idx}`}
                        href={`/materiel/${toSlug(product.manufacturerSku)}`}
                        className="bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md hover:border-[#D59B2B] transition-all flex flex-col justify-between overflow-hidden group cursor-pointer"
                      >
                        {/* Image produit */}
                        <div className="relative aspect-video bg-slate-50 flex items-center justify-center overflow-hidden border-b border-slate-100 p-4">
                          <img
                            src={localImg}
                            alt={product.title}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/assets/placeholder-ac.png";
                            }}
                            className="max-h-36 object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase text-white ${
                              product.brand.toUpperCase() === "DAIKIN" ? "bg-blue-600" :
                              product.brand.toUpperCase() === "MITSUBISHI ELECTRIC" ? "bg-red-600" :
                              product.brand.toUpperCase() === "AIRZONE" ? "bg-purple-600" : "bg-emerald-600"
                            }`}>
                              {product.brand === "MITSUBISHI ELECTRIC" ? "Mitsubishi" : product.brand}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700 uppercase tracking-wide">
                              {product.derivedType}
                            </span>
                          </div>
                        </div>

                        {/* Contenu */}
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div className="space-y-2">
                            <h3 className="font-bold text-slate-800 text-sm leading-snug font-outfit line-clamp-2 min-h-[40px] group-hover:text-[#D59B2B] transition-colors">
                              {product.title}
                            </h3>
                            <div className="flex flex-col gap-1 text-[11px] text-slate-400 font-medium">
                              <span>Réf. Sonepar : {product.soneparSku}</span>
                              <span>Réf. Fabricant : {product.manufacturerSku}</span>
                            </div>
                          </div>

                          {/* Spécifications techniques */}
                          <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 my-4 text-center">
                            <div className="bg-slate-50 rounded p-1">
                              <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Fluide</span>
                              <span className="text-xs font-bold text-slate-700">{product.fluid || "N/A"}</span>
                            </div>
                            <div className="bg-slate-50 rounded p-1">
                              <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">SEER</span>
                              <span className="text-xs font-bold text-slate-700">{product.seer || "N/A"}</span>
                            </div>
                            <div className="bg-slate-50 rounded p-1">
                              <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">SCOP</span>
                              <span className="text-xs font-bold text-slate-700">{product.scop || "N/A"}</span>
                            </div>
                          </div>

                          {/* Tarification Publique Bien Visible & Mention Installateur */}
                          <div className="space-y-3">
                            <div className="bg-amber-50/90 border-2 border-[#D59B2B]/50 rounded-xl p-3">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="inline-block px-2 py-0.5 bg-[#1F2D3D] text-[#D59B2B] text-[10px] font-extrabold uppercase tracking-wider rounded">
                                  Tarif public
                                </span>
                                {product.publicPrice.ttcDisplay && (
                                  <span className="text-[11px] font-bold text-slate-700">
                                    (soit {product.publicPrice.ttcDisplay})
                                  </span>
                                )}
                              </div>
                              <div className="text-xl font-black text-[#1F2D3D] font-outfit tracking-tight">
                                {product.publicPrice.htDisplay}
                              </div>
                              <p className="mt-2 pt-2 border-t border-amber-200/80 text-[11px] leading-snug font-bold text-amber-950">
                                👉 Passez par votre installateur pour une tarification négociée fournisseur
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2">
                              {/* Fiche Technique PDF */}
                              {product.localPdfs && product.localPdfs.length > 0 ? (
                                <a
                                  href={`/${product.localPdfs[0]}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold transition-all"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  Fiche PDF
                                </a>
                              ) : (
                                <button
                                  disabled
                                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-100 bg-slate-50 text-slate-400 rounded-lg text-xs font-semibold cursor-not-allowed"
                                >
                                  Fiche PDF
                                </button>
                              )}

                              {/* CTA Devis */}
                              <Link
                                href={`/`}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#1F2D3D] hover:bg-[#D59B2B] hover:text-white text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
                              >
                                Devis Pose
                              </Link>
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {/* Bouton Charger Plus */}
                {visibleCount < filteredProducts.length && (
                  <div className="text-center pt-8">
                    <button
                      onClick={() => setVisibleCount(prev => prev + 12)}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#1F2D3D] hover:bg-[#D59B2B] text-white text-sm font-semibold rounded-lg transition-all shadow-md"
                    >
                      <ChevronDown className="h-4 w-4 animate-bounce" />
                      Afficher plus de matériels
                    </button>
                  </div>
                )}
              </>
            )}

          </main>

        </div>

        {/* Section Fournisseurs Partenaires */}
        <section className="mt-16 mb-8">
          <div className="text-center mb-10">
            <span className="inline-block px-3 py-1 bg-[#D59B2B]/10 text-[#D59B2B] text-xs font-semibold uppercase tracking-wider rounded-full mb-3">
              Réseau d&apos;approvisionnement
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 font-outfit mb-3">
              Nos Fournisseurs Officiels Partenaires
            </h2>
            <p className="text-slate-500 text-sm max-w-2xl mx-auto">
              Nos experts s&apos;approvisionnent exclusivement chez des distributeurs professionnels français agréés, garants de l&apos;authenticité des produits et de la validité des garanties constructeurs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Sonepar / CD Sud */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all group overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-blue-600 to-blue-400" />
              <div className="p-6">
                <div className="h-14 w-full flex items-center justify-start mb-4">
                  <img
                    src="/assets/brands/sonepar-climate.jpg"
                    alt="Logo Sonepar Climate Solutions"
                    className="max-h-12 w-auto object-contain"
                  />
                </div>
                <h3 className="font-bold text-slate-900 text-base font-outfit mb-1">Sonepar / CD Sud</h3>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  Distributeur n°1 mondial de matériel électrique et climatisation. Plateforme e-commerce pro avec catalogue de +340 références Daikin, Mitsubishi, Heiwa.
                </p>
                <div className="flex flex-col gap-1.5 text-[11px] text-slate-400 mb-5">
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-blue-400 rounded-full"></span>Réseau national, livraison agence</span>
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-blue-400 rounded-full"></span>Tarifs professionnels négociés</span>
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-blue-400 rounded-full"></span>SAV France garanti</span>
                </div>
                <a
                  href="https://climate.sonepar.fr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-blue-200 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-xs font-semibold transition-all"
                >
                  climate.sonepar.fr
                </a>
              </div>
            </div>

            {/* Andrety */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all group overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-orange-500 to-amber-400" />
              <div className="p-6">
                <div className="h-14 w-full flex items-center justify-start mb-4">
                  <img
                    src="/assets/brands/andrety.jpg"
                    alt="Logo Andrety"
                    className="max-h-12 w-auto object-contain"
                  />
                </div>
                <h3 className="font-bold text-slate-900 text-base font-outfit mb-1">Andrety</h3>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  Grossiste régional spécialisé en Provence-Alpes-Côte d&apos;Azur. Réseau de 10 agences de Gap à Marseille. E-commerce pro via la plateforme MyBleuRouge.
                </p>
                <div className="flex flex-col gap-1.5 text-[11px] text-slate-400 mb-5">
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-orange-400 rounded-full"></span>10 agences en région PACA</span>
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-orange-400 rounded-full"></span>Catalogue 20 000+ références</span>
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-orange-400 rounded-full"></span>Conseil technique en agence</span>
                </div>
                <a
                  href="https://www.andrety.fr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-orange-200 text-orange-700 hover:bg-orange-500 hover:text-white rounded-lg text-xs font-semibold transition-all"
                >
                  andrety.fr
                </a>
              </div>
            </div>

            {/* Clim+ */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all group overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-emerald-500 to-teal-400" />
              <div className="p-6">
                <div className="h-14 w-full flex items-center justify-start mb-4">
                  <img
                    src="/assets/brands/climplus.jpg"
                    alt="Logo Clim+"
                    className="max-h-12 w-auto object-contain"
                  />
                </div>
                <h3 className="font-bold text-slate-900 text-base font-outfit mb-1">Clim+</h3>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  Réseau national de distribution spécialisé dans le génie climatique (climatisation, ventilation, chauffage). Application mobile dédiée aux professionnels.
                </p>
                <div className="flex flex-col gap-1.5 text-[11px] text-slate-400 mb-5">
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>Réseau national multi-agences</span>
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>App mobile Clim+ pro</span>
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>Pièces détachées (Easy SAV)</span>
                </div>
                <a
                  href="https://www.climplus.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-emerald-200 text-emerald-700 hover:bg-emerald-500 hover:text-white rounded-lg text-xs font-semibold transition-all"
                >
                  climplus.com
                </a>
              </div>
            </div>

            {/* CEDEO */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all group overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-purple-600 to-violet-400" />
              <div className="p-6">
                <div className="h-14 w-full flex items-center justify-start mb-4">
                  <img
                    src="/assets/brands/cedeo.jpg"
                    alt="Logo CEDEO"
                    className="max-h-12 w-auto object-contain"
                  />
                </div>
                <h3 className="font-bold text-slate-900 text-base font-outfit mb-1">CEDEO</h3>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  Distributeur spécialisé en sanitaire, chauffage et climatisation. Fort réseau d&apos;agences avec outil de chiffrage SOLU+ pour les professionnels (Daikin, Atlantic, Panasonic...).
                </p>
                <div className="flex flex-col gap-1.5 text-[11px] text-slate-400 mb-5">
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-purple-400 rounded-full"></span>Outil chiffrage SOLU+</span>
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-purple-400 rounded-full"></span>Accompagnement QualiPAC RGE</span>
                  <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-purple-400 rounded-full"></span>Opérations pro régulières</span>
                </div>
                <a
                  href="https://www.cedeo.fr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-purple-200 text-purple-700 hover:bg-purple-600 hover:text-white rounded-lg text-xs font-semibold transition-all"
                >
                  cedeo.fr
                </a>
              </div>
            </div>

          </div>

          {/* Note de bas de page */}
          <div className="mt-8 p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-center">
            <p className="text-xs text-slate-800 font-medium">
              <strong className="text-[#1F2D3D]">🔒 Approvisionnement sécurisé :</strong> Les prix affichés dans ce catalogue sont exclusivement des <strong>tarifs publics officiels</strong>. 
              Passez par votre installateur partenaire pour bénéficier d&apos;une <strong>tarification négociée fournisseur</strong> (matériel + pose garantie décennale).
            </p>
          </div>
        </section>

      </div>
    </div>
  );
}
