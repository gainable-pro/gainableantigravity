import { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import {
    Check, AlertTriangle, ShieldCheck, Search, Users,
    Smartphone, MapPin, Globe, Star, TrendingUp,
    Calendar, MousePointerClick, Lock, FileText,
    LayoutDashboard, Phone, CheckCircle2, Briefcase, Building2
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { headers } from "next/headers";
import { ProPricingSection } from "@/components/features/pricing/pro-pricing-section";

export async function generateMetadata(): Promise<Metadata> {
    const headerList = await headers();
    const host = (headerList.get("host") || "").toLowerCase();
    const isMaroc = host.includes("gainable.ma");
    const baseUrl = isMaroc ? 'https://www.gainable.ma' : 'https://www.gainable.fr';

    const title = isMaroc
        ? "Espace Pro Installateurs CVC & Froid au Maroc | Gainable.ma"
        : "Espace Pro - Devenez Partenaire Gainable.fr | Climatisation & PAC";

    const description = isMaroc
        ? "Rejoignez le réseau n°1 des experts en génie climatique au Maroc. Visibilité qualifiée pour chantiers de climatisation gainable et VRV (villas, riads, tertiaire). 0% commission."
        : "Rejoignez le premier réseau dédié à la climatisation gainable. Pas de commissions, juste des clients qualifiés et des outils professionnels.";

    return {
        title,
        description,
        keywords: isMaroc ? [
            'espace pro climatisation maroc',
            'adhesion installateur cvc maroc',
            'reseau frigoriste casablanca',
            'climatisation gainable marrakech',
            'expert cvc maroc'
        ] : [
            'espace pro gainable',
            'partenaire installateur',
            'adhesion climatisation'
        ],
        alternates: {
            canonical: `${baseUrl}/espace-pro`,
        },
        openGraph: {
            title,
            description,
            url: `${baseUrl}/espace-pro`,
            siteName: isMaroc ? 'Gainable.ma' : 'Gainable.fr',
            locale: isMaroc ? 'fr_MA' : 'fr_FR'
        }
    };
}

export default async function EspaceProPage() {
    const headerList = await headers();
    const host = (headerList.get("host") || "").toLowerCase();
    const isMaroc = host.includes("gainable.ma");
    const brandName = isMaroc ? "Gainable.ma" : "Gainable.fr";
    const signupUrl = "/inscription";

    return (
        <div className="flex min-h-screen flex-col font-sans text-[#1F2D3D]">


            {/* BLOCK 1: VISION (Hero) */}
            <section className="relative py-20 bg-[#1F2D3D] text-white overflow-hidden">
                <div className="absolute inset-0 z-0 opacity-20">
                    <Image
                        src="/gainable-fr-espace-pro-vision-reseau.png"
                        alt="Artisan expert gainable"
                        fill
                        className="object-cover"
                        priority
                    />
                </div>
                <div className="container relative z-10 max-w-7xl mx-auto px-4 grid md:grid-cols-2 gap-12 items-center">
                    <div>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-light font-montserrat mb-6 uppercase leading-tight">
                            NOTRE VISION
                        </h1>
                        <p className="text-lg text-slate-200 mb-6 leading-relaxed">
                            Le marché du bâtiment a profondément évolué. Entre les publicités coûteuses, les avis en ligne, les campagnes Google, les aides gouvernementales détournées et les entreprises éphémères, il devient difficile pour les artisans sérieux de se démarquer.
                        </p>
                        <p className="text-lg text-slate-200 mb-6 leading-relaxed">
                            À cela s’ajoutent les plateformes traditionnelles de mise en relation qui revendent souvent les mêmes leads à plusieurs prestataires, générant une concurrence centrée uniquement sur le prix, au détriment de la qualité.
                        </p>
                        <div className="bg-white/10 p-8 rounded-xl border-l-4 border-[#D59B2B] mb-8 shadow-md">
                            <p className="font-bold text-white text-xl mb-4">{brandName} est né pour répondre à un besoin simple :</p>
                            <ul className="space-y-3 text-lg text-slate-100 list-disc pl-6 leading-relaxed">
                                <li>valoriser les vrais professionnels,</li>
                                <li>apporter des contacts réellement qualifiés,</li>
                                <li>rétablir la confiance entre artisans et clients,</li>
                                <li>donner aux TPE/PME les outils pour rivaliser avec les grands acteurs du web.</li>
                            </ul>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <Link href={signupUrl}>
                                <Button className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold py-6 px-8 rounded-full text-lg shadow-lg">
                                    Devenir Expert Gainable
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* BLOCK 2: TARIFS DYNAMIQUES */}
            <ProPricingSection />



            {/* BLOCK 4: LE PROBLÈME (Alert style - Moved Down) */}
            <section className="py-16 bg-amber-50 border-b border-amber-100">
                <div className="container max-w-5xl mx-auto px-4">
                    <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
                        <div className="bg-[#D59B2B]/10 p-6 rounded-full shrink-0">
                            <AlertTriangle className="w-12 h-12 text-[#D59B2B]" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-[#1F2D3D] mb-4">Le problème des plateformes traditionnelles</h2>
                            <p className="text-lg text-slate-700 mb-2">
                                Le modèle classique génère souvent des leads transmis à plusieurs artisans, ce qui :
                            </p>
                            <ul className="list-disc pl-5 space-y-1 text-slate-700 mb-4 font-medium">
                                <li>dévalorise le travail,</li>
                                <li>concentre la concurrence sur le prix,</li>
                                <li>fait perdre du temps,</li>
                                <li>ne garantit pas des contacts sérieux.</li>
                            </ul>
                            <p className="font-bold text-[#1F2D3D] text-lg">
                                Avec {brandName}, ce fonctionnement change totalement.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* BLOCK 5: L'ALTERNATIVE (Features - Moved Down) */}
            <section className="py-24 bg-white">
                <div className="container max-w-7xl mx-auto px-4">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold font-montserrat text-[#1F2D3D] mb-4">
                            L’alternative <span className="text-[#D59B2B]">{brandName}</span>
                        </h2>
                        <p className="text-xl text-slate-500">Simple, transparente, efficace.</p>
                    </div>

                    <div className="space-y-12">
                        {/* Feature 1: Pas de leads revendus */}
                        <div className="bg-[#F0F9FF] p-8 rounded-2xl border border-blue-100 flex flex-col md:flex-row gap-8 items-center shadow-sm">
                            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shrink-0 text-blue-500 shadow-sm border border-blue-100">
                                <Lock className="w-8 h-8" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-bold text-[#1F2D3D] mb-3 flex items-center gap-2">
                                    <Check className="w-6 h-6 text-[#D59B2B]" /> Pas de leads revendus
                                </h3>
                                <p className="text-slate-600 leading-relaxed italic">
                                    « Contrairement aux plateformes traditionnelles, nous ne revendons pas de leads. Sur {brandName}, c’est le client qui choisit librement à quel(s) artisan(s) envoyer sa demande. Il peut contacter un seul professionnel ou plusieurs, selon ses besoins. Aucun système d’enchère, aucune revente, aucune redistribution : la mise en relation reste simple, directe et totalement transparente. »
                                </p>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-8">
                            {/* Feature 2: Transparence */}
                            <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                                <h3 className="text-xl font-bold text-[#1F2D3D] mb-3 flex items-center gap-2">
                                    <Check className="w-5 h-5 text-[#D59B2B]" /> Transparence totale
                                </h3>
                                <p className="text-slate-600 mb-4">Les informations du client ne sont jamais cachées. Il peut :</p>
                                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                                    <li>appeler directement un artisan par téléphone,</li>
                                    <li>ou formuler une demande via le site.</li>
                                </ul>
                            </div>

                            {/* Feature 3: Demandes qualifiées */}
                            <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                                <h3 className="text-xl font-bold text-[#1F2D3D] mb-3 flex items-center gap-2">
                                    <Check className="w-5 h-5 text-[#D59B2B]" /> Des demandes mieux qualifiées
                                </h3>
                                <p className="text-slate-600 mb-2">Pour éviter les contacts curieux, le client renseigne la surface, le nombre de pièces, l’adresse, l’email, le numéro de téléphone.</p>
                                <p className="font-medium text-[#1F2D3D] text-sm mt-2">👉 Objectif : réduire les demandes non sérieuses et fournir aux artisans des clients réellement motivés.</p>
                            </div>

                            {/* Feature 4: Professionnels valorisés */}
                            <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                                <h3 className="text-xl font-bold text-[#1F2D3D] mb-3 flex items-center gap-2">
                                    <Check className="w-5 h-5 text-[#D59B2B]" /> Des professionnels valorisés
                                </h3>
                                <p className="text-slate-600">
                                    Les artisans qualifiés, déclarés et assurés obtiennent le badge Expert Gainable, gage de confiance pour le client.
                                </p>
                            </div>

                            {/* Feature 5: Visibilité */}
                            <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                                <h3 className="text-xl font-bold text-[#1F2D3D] mb-3 flex items-center gap-2">
                                    <Check className="w-5 h-5 text-[#D59B2B]" /> Une visibilité supplémentaire
                                </h3>
                                <p className="text-slate-600 mb-2">{brandName} devient un complément essentiel à votre présence :</p>
                                <p className="text-sm font-medium text-slate-700 bg-slate-50 p-2 rounded">Google • Réseaux sociaux • Avis clients • Bouche-à-oreille <br />+ Votre page dédiée optimisée.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="py-24 bg-[#1F2D3D] text-white">
                <div className="container max-w-7xl mx-auto px-4">
                    <h2 className="text-3xl font-bold font-montserrat text-center mb-16 text-white">
                        Avantages de nos experts
                    </h2>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            { icon: Globe, title: "Page professionnelle dédiée" },
                            { icon: Star, title: "Optimisée pour le SEO" }, // Split for layout balance
                            { icon: ShieldCheck, title: "Badge « Expert Gainable »" },
                            { icon: Users, title: "Leads illimités & 100 % gratuits" },
                            { icon: Phone, title: "Mise en relation directe" },
                            { icon: MapPin, title: "Présence carte interactive" },
                            { icon: TrendingUp, title: "Aucun pourcentage, aucune commission" },
                            { icon: Lock, title: "Plus de crédibilité et de confiance / Support inclus" } // Combined to fit 8 slots or similar
                        ].map((item, i) => (
                            <div key={i} className="flex flex-col items-center text-center p-6 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-transform hover:-translate-y-1 duration-300">
                                <item.icon className="w-10 h-10 text-[#D59B2B] mb-4" />
                                <h4 className="font-bold text-lg leading-tight text-[#1F2D3D]">{item.title}</h4>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* BLOCK 7: CONCLUSION */}
            <section className="py-24 bg-slate-50">
                <div className="container max-w-7xl mx-auto px-4">
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div className="relative">
                            <img src="/gainable-fr-espace-pro-conclusion-artisan.png" alt="Rejoignez les experts gainable" className="w-full h-auto rounded-2xl shadow-xl" />
                            {/* Decorative badge */}
                            <div className="absolute -bottom-6 -right-6 bg-white p-6 rounded-xl shadow-lg border border-slate-100 hidden md:block">
                                <div className="flex items-center gap-4">
                                    <div className="bg-green-100 p-3 rounded-full">
                                        <TrendingUp className="w-6 h-6 text-green-600" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-[#1F2D3D]">Boostez votre activité</p>
                                        <p className="text-xs text-slate-500">Dès aujourd'hui</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div>
                            <h2 className="text-3xl md:text-4xl font-bold font-montserrat text-[#1F2D3D] mb-6">
                                Plus qu'une plateforme, <span className="text-[#D59B2B]">un partenaire</span>
                            </h2>
                            <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                                {brandName} n’est pas une plateforme de leads comme les autres. C’est un outil de visibilité, un générateur de confiance, et un accélérateur d’activité pour les professionnels qualifiés.
                            </p>
                            <div className="space-y-4 mb-10">
                                <div className="flex items-center gap-3">
                                    <div className="w-1.5 h-1.5 bg-[#D59B2B] rounded-full"></div>
                                    <span className="font-medium text-[#1F2D3D]">Pas de leads vendus</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="w-1.5 h-1.5 bg-[#D59B2B] rounded-full"></div>
                                    <span className="font-medium text-[#1F2D3D]">Des clients vraiment motivés</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="w-1.5 h-1.5 bg-[#D59B2B] rounded-full"></div>
                                    <span className="font-medium text-[#1F2D3D]">Une visibilité renforcée</span>
                                </div>
                            </div>
                            <Link href={signupUrl}>
                                <Button size="lg" className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold px-10 py-6 rounded-full text-lg shadow-lg">
                                    Devenir Expert Gainable
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer is global */}
        </div>
    );
}
