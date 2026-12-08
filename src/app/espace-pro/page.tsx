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
            <section className="relative py-20 md:py-24 bg-[#162230] text-white overflow-hidden">
                <div className="absolute inset-0 z-0 opacity-20">
                    <Image
                        src="/gainable-fr-espace-pro-vision-reseau.png"
                        alt="Artisan expert gainable"
                        fill
                        className="object-cover"
                        priority
                    />
                </div>
                <div className="container relative z-10 max-w-6xl mx-auto px-4">
                    <div className="max-w-3xl">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D59B2B] mb-3">
                            Espace Professionnels • {brandName}
                        </p>
                        <h1 className="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">
                            Notre vision du réseau d&apos;experts CVC
                        </h1>
                        <p className="text-base md:text-lg text-slate-200 mb-5 leading-relaxed">
                            Le marché du bâtiment a profondément évolué. Entre les publicités coûteuses, les avis en ligne, les campagnes Google, les aides gouvernementales détournées et les entreprises éphémères, il devient difficile pour les artisans sérieux de se démarquer.
                        </p>
                        <p className="text-base md:text-lg text-slate-300 mb-8 leading-relaxed">
                            À cela s&apos;ajoutent les plateformes traditionnelles de mise en relation qui revendent souvent les mêmes leads à plusieurs prestataires, générant une concurrence centrée uniquement sur le prix, au détriment de la qualité.
                        </p>
                        <div className="border-l-2 border-[#D59B2B] pl-6 py-1 mb-9">
                            <p className="font-semibold text-white text-lg mb-3">{brandName} est né pour répondre à un besoin simple :</p>
                            <ul className="space-y-2 text-base text-slate-200 list-disc pl-5 leading-relaxed">
                                <li>valoriser les vrais professionnels,</li>
                                <li>apporter des contacts réellement qualifiés,</li>
                                <li>rétablir la confiance entre artisans et clients,</li>
                                <li>donner aux TPE/PME les outils pour rivaliser avec les grands acteurs du web.</li>
                            </ul>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <Link href={signupUrl}>
                                <Button className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-semibold py-3.5 px-7 rounded-lg text-base shadow-sm h-auto">
                                    Devenir Expert Gainable
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* BLOCK 2: TARIFS DYNAMIQUES */}
            <ProPricingSection />



            {/* BLOCK 4: LE PROBLÈME */}
            <section className="py-16 bg-slate-50 border-y border-slate-200/80">
                <div className="container max-w-5xl mx-auto px-4">
                    <div className="border-l-2 border-[#D59B2B] pl-6 md:pl-8">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-2">
                            <AlertTriangle className="w-4 h-4" />
                            <span>Constat terrain</span>
                        </div>
                        <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D] mb-4">Le problème des plateformes traditionnelles</h2>
                        <p className="text-base text-slate-600 mb-4">
                            Le modèle classique génère souvent des leads transmis à plusieurs artisans, ce qui :
                        </p>
                        <ul className="grid sm:grid-cols-2 gap-2.5 text-sm md:text-base text-slate-700 mb-5 font-medium">
                            <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#D59B2B]" />dévalorise le travail,</li>
                            <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#D59B2B]" />concentre la concurrence sur le prix,</li>
                            <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#D59B2B]" />fait perdre du temps,</li>
                            <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#D59B2B]" />ne garantit pas des contacts sérieux.</li>
                        </ul>
                        <p className="font-semibold text-[#1F2D3D] text-base">
                            Avec {brandName}, ce fonctionnement change totalement.
                        </p>
                    </div>
                </div>
            </section>

            {/* BLOCK 5: L'ALTERNATIVE */}
            <section className="py-20 bg-white">
                <div className="container max-w-6xl mx-auto px-4">
                    <div className="text-center mb-14">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-2">
                            Un modèle transparent
                        </p>
                        <h2 className="text-3xl md:text-4xl font-bold text-[#1F2D3D] mb-3">
                            L&apos;alternative <span className="text-[#D59B2B]">{brandName}</span>
                        </h2>
                        <p className="text-base text-slate-500">Simple, directe et sans commission.</p>
                    </div>

                    <div className="space-y-8">
                        {/* Feature 1: Pas de leads revendus */}
                        <div className="bg-slate-50 p-7 md:p-8 rounded-xl border border-slate-200/80 border-l-4 border-l-[#D59B2B] flex flex-col md:flex-row gap-6 items-start md:items-center">
                            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center shrink-0 text-[#1F2D3D] border border-slate-200/80 shadow-xs">
                                <Lock className="w-5 h-5 text-[#D59B2B]" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-[#1F2D3D] mb-2 flex items-center gap-2">
                                    <Check className="w-5 h-5 text-[#D59B2B]" /> Pas de leads revendus
                                </h3>
                                <p className="text-slate-600 text-sm md:text-base leading-relaxed">
                                    Contrairement aux plateformes traditionnelles, nous ne revendons pas de leads. Sur {brandName}, c&apos;est le client qui choisit librement à quel(s) artisan(s) envoyer sa demande. Il peut contacter un seul professionnel ou plusieurs, selon ses besoins. Aucun système d&apos;enchère, aucune revente, aucune redistribution : la mise en relation reste simple, directe et totalement transparente.
                                </p>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Feature 2: Transparence */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200/80">
                                <h3 className="text-lg font-bold text-[#1F2D3D] mb-2.5 flex items-center gap-2">
                                    <Check className="w-4 h-4 text-[#D59B2B]" /> Transparence totale
                                </h3>
                                <p className="text-slate-600 text-sm mb-3">Les informations du client ne sont jamais cachées. Il peut :</p>
                                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-600">
                                    <li>appeler directement un artisan par téléphone,</li>
                                    <li>ou formuler une demande via le site.</li>
                                </ul>
                            </div>

                            {/* Feature 3: Demandes qualifiées */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200/80">
                                <h3 className="text-lg font-bold text-[#1F2D3D] mb-2.5 flex items-center gap-2">
                                    <Check className="w-4 h-4 text-[#D59B2B]" /> Des demandes mieux qualifiées
                                </h3>
                                <p className="text-slate-600 text-sm mb-2">Pour éviter les contacts curieux, le client renseigne la surface, le nombre de pièces, l&apos;adresse, l&apos;email et le numéro de téléphone.</p>
                                <p className="font-medium text-[#1F2D3D] text-sm mt-2">Objectif : réduire les demandes non sérieuses et fournir aux artisans des clients réellement motivés.</p>
                            </div>

                            {/* Feature 4: Professionnels valorisés */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200/80">
                                <h3 className="text-lg font-bold text-[#1F2D3D] mb-2.5 flex items-center gap-2">
                                    <Check className="w-4 h-4 text-[#D59B2B]" /> Des professionnels valorisés
                                </h3>
                                <p className="text-slate-600 text-sm leading-relaxed">
                                    Les artisans qualifiés, déclarés et assurés obtiennent le badge Expert Gainable, gage de confiance pour le client.
                                </p>
                            </div>

                            {/* Feature 5: Visibilité */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200/80">
                                <h3 className="text-lg font-bold text-[#1F2D3D] mb-2.5 flex items-center gap-2">
                                    <Check className="w-4 h-4 text-[#D59B2B]" /> Une visibilité supplémentaire
                                </h3>
                                <p className="text-slate-600 text-sm mb-2.5">{brandName} devient un complément essentiel à votre présence :</p>
                                <p className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/70 px-3 py-2 rounded-lg">Google • Réseaux sociaux • Avis clients • Bouche-à-oreille + Votre page dédiée optimisée.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="py-20 bg-[#162230] text-white border-y border-slate-800/80">
                <div className="container max-w-6xl mx-auto px-4">
                    <div className="text-center mb-12">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-2">
                            Inclus dans votre adhésion
                        </p>
                        <h2 className="text-3xl font-bold text-white">
                            Avantages de nos experts
                        </h2>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {[
                            { icon: Globe, title: "Page professionnelle dédiée" },
                            { icon: Star, title: "Optimisée pour le SEO" },
                            { icon: ShieldCheck, title: "Badge « Expert Gainable »" },
                            { icon: Users, title: "Leads illimités & 100 % gratuits" },
                            { icon: Phone, title: "Mise en relation directe" },
                            { icon: MapPin, title: "Présence carte interactive" },
                            { icon: TrendingUp, title: "Aucun pourcentage, aucune commission" },
                            { icon: Lock, title: "Crédibilité renforcée & support inclus" }
                        ].map((item, i) => (
                            <div key={i} className="flex flex-col items-start p-5 bg-white/5 rounded-xl border border-white/10 hover:border-[#D59B2B]/50 transition-colors">
                                <item.icon className="w-6 h-6 text-[#D59B2B] mb-3.5" />
                                <h4 className="font-semibold text-base leading-snug text-white">{item.title}</h4>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* BLOCK 7: CONCLUSION */}
            <section className="py-20 bg-slate-50">
                <div className="container max-w-6xl mx-auto px-4">
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div>
                            <img src="/gainable-fr-espace-pro-conclusion-artisan.png" alt="Rejoignez les experts gainable" className="w-full h-auto rounded-xl shadow-md border border-slate-200/80" />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D59B2B] mb-2">
                                Rejoindre le réseau
                            </p>
                            <h2 className="text-3xl md:text-4xl font-bold text-[#1F2D3D] mb-5">
                                Plus qu&apos;une plateforme, <span className="text-[#D59B2B]">un partenaire</span>
                            </h2>
                            <p className="text-base md:text-lg text-slate-600 mb-7 leading-relaxed">
                                {brandName} n&apos;est pas une plateforme de leads comme les autres. C&apos;est un outil de visibilité, un générateur de confiance, et un accélérateur d&apos;activité pour les professionnels qualifiés.
                            </p>
                            <div className="space-y-3 mb-8">
                                <div className="flex items-center gap-3">
                                    <Check className="w-4 h-4 text-[#D59B2B] shrink-0" />
                                    <span className="font-medium text-[#1F2D3D] text-sm md:text-base">Pas de leads revendus</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Check className="w-4 h-4 text-[#D59B2B] shrink-0" />
                                    <span className="font-medium text-[#1F2D3D] text-sm md:text-base">Des clients vraiment motivés</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Check className="w-4 h-4 text-[#D59B2B] shrink-0" />
                                    <span className="font-medium text-[#1F2D3D] text-sm md:text-base">Une visibilité locale et nationale renforcée</span>
                                </div>
                            </div>
                            <Link href={signupUrl}>
                                <Button size="lg" className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-semibold px-8 py-3.5 rounded-lg text-base shadow-sm h-auto">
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
