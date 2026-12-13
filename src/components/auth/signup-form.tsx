"use client";

import { useState, useRef, useEffect } from "react";
import { DemoModal } from "@/components/features/demo/DemoModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, EyeOff, Building2, Briefcase, FileText, CheckCircle2, Lock, ArrowRight, Star, TrendingUp, PhoneCall } from "lucide-react";
import {
    EXPERT_TECHNOLOGIES,
    EXPERT_INTERVENTIONS_CLIM,
    EXPERT_INTERVENTIONS_ETUDE,
    EXPERT_INTERVENTIONS_DIAG,
    EXPERT_BRANDS,
    EXPERT_BATIMENTS,
    EXPERT_CERTIFICATIONS
} from "@/lib/constants";
import { useCountry } from "@/components/layout/country-provider";

const VALID_APE_PREFIXES: Record<string, string[]> = {
    'bureau_etude': ['7112', '7490'],
    'diagnostiqueur': ['7120', '6831', '7112', '7490'],
    'societe': ['43', '412', '332'],
};

const ERROR_MESSAGES: Record<string, string> = {
    'bureau_etude': "Ce type de compte est réservé aux codes APE d'ingénierie (ex: 71.12...).",
    'diagnostiqueur': "Ce type de compte est réservé aux codes APE de diagnostic (ex: 71.20...).",
    'societe': "Ce type de compte est réservé aux codes APE du bâtiment (ex: 43.xx, 41.xx...).",
};

export function SignUpForm() {
    const { isMaroc } = useCountry();

    // STATE: Selection & Steps
    const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
    const formRef = useRef<HTMLDivElement>(null);

    // Common Data
    const [formData, setFormData] = useState({
        representativeName: "",
        email: "",
        telephone: "",
        password: "",
        confirmPassword: "",
        website: "",
        linkedin: "",
        description: "",
        showPassword: false,
        // Company Data
        nomEntreprise: "",
        adresse: "",
        codePostal: "",
        ville: "",
        codeApe: "",
        siret: "",
        tvaNumber: "",
        pays: "France",
        promoCode: ""
    });

    useEffect(() => {
        if (isMaroc) {
            setFormData(prev => ({ ...prev, pays: "Maroc" }));
        }
    }, [isMaroc]);

    // Multi-value States
    const [technologies, setTechnologies] = useState<string[]>([]);
    const [interventionsClim, setInterventionsClim] = useState<string[]>([]);
    const [interventionsEtude, setInterventionsEtude] = useState<string[]>([]);
    const [interventionsDiag, setInterventionsDiag] = useState<string[]>([]);
    const [batiments, setBatiments] = useState<string[]>([]);
    const [marques, setMarques] = useState<string[]>([]);
    const [certifications, setCertifications] = useState<string[]>([]);

    const [hasDifferentApe, setHasDifferentApe] = useState(false);
    const [attestationCapacite, setAttestationCapacite] = useState("");

    const [siretInput, setSiretInput] = useState("");
    const [isLoadingSiret, setIsLoadingSiret] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [isDiag100Success, setIsDiag100Success] = useState(false);
    const [diag100Remaining, setDiag100Remaining] = useState<number>(100);
    const [commercialPromoDiscount, setCommercialPromoDiscount] = useState<0 | 5 | 10>(0);
    const [commercialPromoValid, setCommercialPromoValid] = useState<boolean>(false);
    const [showErrors, setShowErrors] = useState(false);
    const [paymentCanceledBanner, setPaymentCanceledBanner] = useState(false);

    // CONSTANTS Imported
    const TECH_LIST = EXPERT_TECHNOLOGIES.map(t => ({ id: t, label: t }));
    const INTERVENTION_CLIM_LIST = EXPERT_INTERVENTIONS_CLIM.map(t => ({ id: t, label: t }));
    const INTERVENTION_ETUDE_LIST = EXPERT_INTERVENTIONS_ETUDE.map(t => ({ id: t, label: t }));
    const INTERVENTION_DIAG_LIST = EXPERT_INTERVENTIONS_DIAG.map(t => ({ id: t, label: t }));
    const BATIMENT_LIST = EXPERT_BATIMENTS.map(t => ({ id: t, label: t }));
    const MARQUE_LIST = EXPERT_BRANDS.map(t => ({ id: t, label: t }));
    const CERT_LIST = EXPERT_CERTIFICATIONS.map(t => ({ id: t, label: t }));

    // Check URL referral / promo / plan params on mount
    useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const refParam = (params.get("promo") || params.get("ref") || "").trim().toUpperCase();
            const typeParam = (params.get("type") || params.get("plan") || "").trim().toLowerCase();
            const isCanceled = params.get("payment_canceled") === "1" || params.get("canceled") === "true";
            const canceledAttemptId = params.get("attempt_id");

            if (isCanceled) {
                setPaymentCanceledBanner(true);
                if (canceledAttemptId) {
                    fetch("/api/stripe/report-cancel", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ attemptId: canceledAttemptId }),
                    }).catch(() => {});
                }
            }

            if (refParam) {
                setFormData(prev => ({ ...prev, promoCode: refParam }));
            }
            if (typeParam === "diagnostiqueur" || typeParam === "diag" || refParam === "DIAG100") {
                setSelectedPlan("diagnostiqueur");
            } else if (typeParam === "bureau_etude" || typeParam === "bet") {
                setSelectedPlan("bureau_etude");
            } else if (typeParam === "societe" || typeParam === "cvc") {
                setSelectedPlan("societe");
            }

            fetch("/api/promo/diag100")
                .then(r => (r.ok ? r.json() : null))
                .then(j => {
                    if (j && typeof j.remaining === "number") {
                        setDiag100Remaining(j.remaining);
                    }
                })
                .catch(() => {});
        }
    }, []);

    // Validate commercial promo code (-5% or -10%) in real time
    useEffect(() => {
        const code = formData.promoCode.trim().toUpperCase();
        if (!code || code === "DIAG100" || code.length < 3) {
            setCommercialPromoDiscount(0);
            setCommercialPromoValid(false);
            return;
        }
        const timer = setTimeout(() => {
            fetch(`/api/promo/validate?code=${encodeURIComponent(code)}`)
                .then((r) => (r.ok ? r.json() : null))
                .then((j) => {
                    if (j && j.valid) {
                        setCommercialPromoValid(true);
                        setCommercialPromoDiscount(
                            j.discountPercent === 10 ? 10 : j.discountPercent === 5 ? 5 : 0
                        );
                    } else {
                        setCommercialPromoValid(false);
                        setCommercialPromoDiscount(0);
                    }
                })
                .catch(() => {});
        }, 250);
        return () => clearTimeout(timer);
    }, [formData.promoCode]);

    // Scroll to form when plan selected
    useEffect(() => {
        if (selectedPlan && formRef.current) {
            setTimeout(() => {
                formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 120);
        }
    }, [selectedPlan]);

    const toggleSelection = (list: string[], setList: (val: string[]) => void, item: string) => {
        if (list.includes(item)) {
            setList(list.filter(i => i !== item));
        } else {
            setList([...list, item]);
        }
    };

    const validateApe = (ape: string, type: string | null): boolean => {
        if (!type || !ape) return true;
        const allowed = VALID_APE_PREFIXES[type];
        if (!allowed) return true;
        const cleanApe = ape.replace(/\./g, '');
        return allowed.some(prefix => cleanApe.startsWith(prefix));
    };

    const checkSiret = async () => {
        if (siretInput.length !== 14) return;
        setIsLoadingSiret(true);
        try {
            const res = await fetch(`/api/siret?siret=${siretInput}`);
            const data = await res.json();
            if (res.ok) {
                if (selectedPlan && !validateApe(data.naf, selectedPlan)) {
                    alert(`Code APE (${data.naf}) incompatible avec le compte ${selectedPlan}.\n\n${ERROR_MESSAGES[selectedPlan]}`);
                }

                setFormData(prev => ({
                    ...prev,
                    nomEntreprise: data.nom,
                    adresse: data.adresse,
                    codePostal: data.code_postal,
                    ville: data.ville,
                    codeApe: data.naf,
                    siret: siretInput,
                }));
            } else {
                alert("SIRET non trouvé ou erreur API");
            }
        } catch (error) {
            console.error(error);
            alert("Erreur lors de la vérification");
        } finally {
            setIsLoadingSiret(false);
        }
    };

    const handleCommonChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleRegister = async () => {
        if (!selectedPlan) return;

        // Validation required fields (2 quick steps — description is optional since an advisor calls to write it)
        if (
            !formData.representativeName ||
            !formData.email ||
            !formData.telephone ||
            !formData.password ||
            !formData.confirmPassword ||
            !formData.siret ||
            (hasDifferentApe && (
                !formData.nomEntreprise ||
                !formData.codeApe ||
                !formData.adresse ||
                !formData.codePostal ||
                !formData.ville
            ))
        ) {
            setShowErrors(true);
            const alertMsg = hasDifferentApe
                ? "Veuillez remplir tous les champs obligatoires (*), y compris les informations de votre entreprise."
                : "Veuillez remplir tous les champs obligatoires (*). N'oubliez pas de cliquer sur 'Vérifier' pour le SIRET.";
            alert(alertMsg);
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            alert("Les mots de passe ne correspondent pas.");
            return;
        }

        setShowErrors(false);

        // Anti-gruge / Anti-fraude : Sécurisation exclusive pour le Maroc
        if (isMaroc) {
            if (formData.pays !== 'Maroc') {
                alert("L'adhésion sur Gainable.ma au tarif préférentiel de 8 500 MAD est strictement réservée aux entreprises domiciliées au Maroc avec un siège et une adresse marocaine.");
                return;
            }
            if (!formData.siret || formData.siret.trim().length < 5) {
                alert("Veuillez renseigner un identifiant d'entreprise marocain valide (ICE ou Registre de Commerce).");
                return;
            }
        }

        // Validation APE only for France
        let isApeValid = validateApe(formData.codeApe, selectedPlan);
        if (selectedPlan === 'societe' && hasDifferentApe && attestationCapacite.trim() !== '') {
            isApeValid = true;
        }

        if (formData.pays === 'France' && !isApeValid) {
            alert(`Inscription bloquée: Code APE ${formData.codeApe} incompatible avec le type de compte.`);
            return;
        }

        if (selectedPlan === 'societe' && hasDifferentApe && attestationCapacite.trim() === '') {
            alert(`Veuillez renseigner votre numéro d'attestation de capacité fluide frigorigène.`);
            return;
        }

        setIsSubmitting(true);
        const autoDescription =
            formData.description.trim() ||
            `${formData.nomEntreprise || "Entreprise partenaire"}${formData.ville ? ` basée à ${formData.ville}` : ""}.`;
        const payload = {
            ...formData,
            description: autoDescription,
            billingInterval,
            country: isMaroc ? 'MA' : 'FR',
            isMorocco: isMaroc,
            expertType: selectedPlan,
            attestationCapacite: hasDifferentApe ? attestationCapacite : undefined,
            technologies: selectedPlan === 'societe' ? technologies : [],
            interventionsClim: selectedPlan === 'societe' ? interventionsClim : [],
            interventionsEtude: selectedPlan === 'bureau_etude' ? interventionsEtude : [],
            interventionsDiag: selectedPlan === 'diagnostiqueur' ? interventionsDiag : [],
            batiments,
            marques: selectedPlan === 'societe' ? marques : [],
            certifications: selectedPlan === 'societe' ? certifications : []
        };

        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (!res.ok) {
                alert(data.message || "Erreur lors de l'inscription");
                setIsSubmitting(false);
                return;
            }

            // CASE 1: PAID PLANS (or discount promo codes < 100%) -> Redirect to Stripe BEFORE creating any account
            if (data.mode === "STRIPE_CHECKOUT" && data.checkoutUrl) {
                window.location.href = data.checkoutUrl;
                return;
            }

            // CASE 2: FREE PLAN (Bureau d'étude) OR 100% PROMO (DIAG100) -> Account created + Email sent + Auto-connected!
            if (data.freeActivated) {
                setIsDiag100Success(true);
            }
            setIsSuccess(true);
            setIsSubmitting(false);
            if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
        } catch (error) {
            console.error(error);
            alert("Une erreur est survenue lors de la connexion au serveur.");
            setIsSubmitting(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="p-8 md:p-12 text-center max-w-2xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 my-8">
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5">
                    <CheckCircle2 className="w-10 h-10" />
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-4">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Vous êtes automatiquement connecté(e) à votre compte
                </div>

                <h2 className="text-2xl md:text-3xl font-bold text-[#1F2D3D] mb-4">
                    {isDiag100Success
                        ? "Inscription confirmée — Abonnement Premium (DIAG100) activé !"
                        : "Inscription Bureau d'étude confirmée !"}
                </h2>

                <p className="text-slate-600 mb-6 text-base md:text-lg leading-relaxed">
                    {isDiag100Success
                        ? `Félicitations ! Votre compte Diagnostiqueur Immobilier (${formData.nomEntreprise}) bénéficie gratuitement de l'intégralité des fonctionnalités Premium (0 € — sans Carte Bancaire). L'un de nos conseillers vous appellera très rapidement pour vous accompagner.`
                        : `Bienvenue ! Votre inscription Bureau d'étude (${formData.nomEntreprise}) a bien été enregistrée. L'un de nos conseillers Gainable.fr vous appellera très rapidement pour vous accompagner.`}
                </p>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-8 text-left space-y-2.5 text-sm text-slate-700">
                    <p className="font-bold text-[#1F2D3D]">
                        📩 Un e-mail de confirmation vient de vous être envoyé par <span className="text-[#D59B2B]">contact@gainable.fr</span>.
                    </p>
                    <p>
                        <strong>Prochaine étape importante :</strong> accédez dès maintenant à votre Espace Pro pour <strong>finaliser votre fiche entreprise</strong> (ajouter votre logo, vos photos de réalisations, vérifier votre rayon d&apos;intervention et publier vos premiers articles SEO).
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-center gap-3">
                    <Button
                        className="bg-[#D59B2B] hover:bg-[#b88622] text-white font-bold px-8 py-6 text-base rounded-xl shadow-lg"
                        onClick={() => (window.location.href = '/dashboard')}
                    >
                        Finaliser ma fiche dans mon Espace Pro ➜
                    </Button>
                    <Button
                        variant="outline"
                        className="py-6 rounded-xl"
                        onClick={() => (window.location.href = '/')}
                    >
                        Retour à l&apos;accueil
                    </Button>
                </div>
            </div>
        );
    }

    const isDiag100Active =
        selectedPlan === 'diagnostiqueur' &&
        formData.promoCode.trim().toUpperCase() === 'DIAG100' &&
        diag100Remaining > 0;

    const [billingInterval, setBillingInterval] = useState<'yearly' | 'monthly'>('yearly');

    // --- RENDER HELPERS ---
    const getPlanName = (p: string) => {
        if (p === 'societe') return isMaroc ? "Offre Expert CVC Maroc" : "Offre Expert CVC";
        if (p === 'bureau_etude') return "Bureau d'étude";
        if (p === 'diagnostiqueur') return "Diagnostiqueur";
        return "";
    };

    const getPlanPrice = (p: string) => {
        if (p === 'societe') {
            if (isMaroc) {
                return billingInterval === 'yearly' ? "8 500 MAD HT / an" : "1 000 MAD HT / mois";
            }
            return billingInterval === 'yearly' ? "1 200 € HT / an" : "120 € HT / mois";
        }
        if (p === 'bureau_etude') return "Offert (100 premiers)";
        if (p === 'diagnostiqueur') {
            if (isDiag100Active) return "0 € HT (Offert DIAG100)";
            return billingInterval === 'yearly' ? "750 € HT / an" : "90 € HT / mois";
        }
        return "";
    };

    const getTTCPrice = (p: string) => {
        const factor = 1 - commercialPromoDiscount / 100;
        const fmt = (n: number, unit: string) => {
            const rounded = Math.round(n * 100) / 100;
            const str = Number.isInteger(rounded)
                ? rounded.toLocaleString("fr-FR")
                : rounded.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            return `${str} ${unit}`;
        };

        if (p === 'societe') {
            if (isMaroc) {
                const baseHt = billingInterval === 'yearly' ? 8500 : 1000;
                const finalHt = baseHt * factor;
                const tva = finalHt * 0.2;
                return {
                    baseHt: fmt(baseHt, "MAD"),
                    discountLabel: commercialPromoDiscount > 0 ? `- ${fmt(baseHt - finalHt, "MAD")} (-${commercialPromoDiscount}%)` : null,
                    ht: fmt(finalHt, "MAD"),
                    tva: fmt(tva, "MAD"),
                    ttc: fmt(finalHt + tva, "MAD"),
                    period: billingInterval === 'yearly' ? "/an" : "/mois",
                };
            }
            const baseHt = billingInterval === 'yearly' ? 1200 : 120;
            const finalHt = baseHt * factor;
            const tva = finalHt * 0.2;
            return {
                baseHt: fmt(baseHt, "€"),
                discountLabel: commercialPromoDiscount > 0 ? `- ${fmt(baseHt - finalHt, "€")} (-${commercialPromoDiscount}%)` : null,
                ht: fmt(finalHt, "€"),
                tva: fmt(tva, "€"),
                ttc: fmt(finalHt + tva, "€"),
                period: billingInterval === 'yearly' ? "/an" : "/mois",
            };
        }
        if (p === 'diagnostiqueur') {
            if (isDiag100Active) return null;
            const baseHt = billingInterval === 'yearly' ? 750 : 90;
            const finalHt = baseHt * factor;
            const tva = finalHt * 0.2;
            return {
                baseHt: fmt(baseHt, "€"),
                discountLabel: commercialPromoDiscount > 0 ? `- ${fmt(baseHt - finalHt, "€")} (-${commercialPromoDiscount}%)` : null,
                ht: fmt(finalHt, "€"),
                tva: fmt(tva, "€"),
                ttc: fmt(finalHt + tva, "€"),
                period: billingInterval === 'yearly' ? "/an" : "/mois",
            };
        }
        return null;
    };

    return (
        <div className="w-full bg-gradient-to-b from-slate-50/50 via-white to-slate-50/35">

            {/* --- SECTION 1: CHOIX DE L'OFFRE (Grid Cards) --- */}
            <div className="max-w-7xl mx-auto px-4 py-12 mb-16">
                {paymentCanceledBanner && (
                    <div className="max-w-3xl mx-auto mb-10 p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 shadow-sm">
                        <div className="font-bold text-base mb-1">
                            ⚠️ Votre paiement n&apos;a pas été finalisé
                        </div>
                        <p className="text-sm text-amber-900 leading-relaxed">
                            Aucun montant n&apos;a été débité et aucun compte incomplet n&apos;a été créé. Vous pouvez reprendre votre inscription librement ci-dessous, ou contacter notre équipe à{" "}
                            <a href="mailto:contact@gainable.fr" className="underline font-bold">
                                contact@gainable.fr
                            </a>{" "}
                            si vous avez rencontré un blocage bancaire.
                        </p>
                    </div>
                )}
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-black mb-4 uppercase tracking-wider shadow-xs">
                        <span className="text-amber-600 animate-pulse">⚡</span>
                        <span>
                            {isMaroc
                                ? "OFFRE PRIVILÈGE EXPERT CVC MAROC : 8 500 MAD HT / AN AU LIEU DE 12 000 MAD HT • -3 500 MAD DE REMISE"
                                : "OFFRE PRIVILÈGE EXPERT CVC : 1 200 € HT / AN AU LIEU DE 1 550 € HT • -350 € DE REMISE IMMÉDIATE"}
                        </span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900 mb-4 leading-tight">
                        Choisissez l'offre qui <span className="bg-gradient-to-r from-[#D59B2B] to-[#b58221] bg-clip-text text-transparent">propulsera</span> votre activité
                    </h1>
                    <p className="text-slate-500 text-base md:text-lg font-light leading-relaxed max-w-2xl mx-auto mb-8">
                        {isMaroc
                            ? "Rejoignez le réseau d'élite du génie climatique et de la climatisation au Maroc. Visibilité directe, 0 intermédiaire."
                            : "Dominez votre secteur grâce à nos outils d'audit SEO avancés et à l'assistant IA de rédaction intégrés."}
                    </p>

                    {/* Visual Highlight Feature Card */}
                    <div className="mb-8 inline-flex items-center justify-center w-full max-w-2xl mx-auto p-4 rounded-xl bg-slate-50 border border-slate-200 shadow-sm text-left">
                        <div className="flex items-start gap-4">
                            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#1F2D3D] text-white shrink-0 mt-0.5 shadow-sm">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-sm md:text-base font-bold text-slate-900">
                                    {isMaroc ? "Référencement local stratégique au Maroc" : "Accélération du référencement local"}
                                </h4>
                                <p className="text-xs md:text-sm text-slate-600 font-normal mt-1 leading-relaxed">
                                    {isMaroc ? (
                                        <>Bénéficiez d'une visibilité ciblée sur les plus grandes villes économiques et touristiques du Maroc (Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir...) pour capter des chantiers en direct (villas, riads, tertiaire, commerces).</>
                                    ) : (
                                        <>Profitez d'une structure de <span className="text-[#D59B2B] font-bold">58 921 pages locales (dont plus de 18 000 sont déjà indexées par Google)</span> pour héberger votre fiche professionnelle et vos articles de blog afin de développer votre présence locale de manière pérenne et conforme aux règles de référencement.</>
                                    )}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-2 inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-full text-xs md:text-sm font-semibold border border-emerald-100/60 shadow-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        Plateforme vérifiée et sécurisée • 0% commission sur vos contacts
                    </div>
                </div>

                <div className={`grid gap-8 items-stretch pt-4 ${isMaroc ? 'md:grid-cols-2 max-w-5xl mx-auto' : 'md:grid-cols-3'}`}>
                    {/* CARD 1: BUREAU D'ÉTUDE */}
                    <div
                        onClick={() => setSelectedPlan('bureau_etude')}
                        className={`cursor-pointer rounded-3xl p-8 border transition-all duration-300 relative flex flex-col h-full ${
                            selectedPlan === 'bureau_etude'
                                ? 'border-[#D59B2B] ring-4 ring-[#D59B2B]/20 bg-gradient-to-b from-amber-50/10 to-white shadow-xl hover:-translate-y-1'
                                : 'border-slate-200/80 hover:shadow-xl hover:border-slate-300 hover:-translate-y-1 bg-white'
                        }`}
                    >
                        <div className="mb-6">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-5 border border-emerald-100/40">
                                <Briefcase className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900">Bureau d'étude</h3>
                            <p className="text-slate-400 text-xs mt-1">Pour les experts en thermique</p>
                            <div className="mt-4">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-emerald-600 font-extrabold text-4xl tracking-tight">Offert</span>
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/50 px-2 py-0.5 rounded-md uppercase tracking-wider">Pour les 100 premiers</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className="h-px bg-slate-100 w-full mb-6" />
                        
                        <ul className="space-y-3.5 mb-8 flex-1">
                            {[
                                "0% commission sur contact",
                                "0 vente de contact",
                                isMaroc ? "Visibilité sur Gainable.ma" : "Visibilité sur Gainable.fr",
                                "Page dédiée",
                                "Création 10 articles / mois (Optimisé SEO)",
                                isMaroc ? "Zone d'intervention possible élargie sur tout le Maroc" : "Zone d'intervention possible élargie sur toute la France",
                                "Assistant IA : Génération intégrale du contenu",
                                "SEO standard",
                                "Leads & contacts illimités",
                                isMaroc ? "Accès BET & Ingénierie climatique" : "Accès codes APE dédiés BE"
                            ].map((feat, i) => (
                                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                    <span className="leading-snug">{feat}</span>
                                </li>
                            ))}
                        </ul>
                        
                        <div className={`mt-auto w-full py-3 px-4 rounded-xl text-center font-bold text-sm border transition-all ${
                            selectedPlan === 'bureau_etude'
                                ? 'bg-[#D59B2B] text-white border-[#D59B2B] shadow-lg shadow-[#D59B2B]/20'
                                : 'bg-slate-50 text-slate-600 border-slate-200/60 hover:bg-slate-100'
                        }`}>
                            {selectedPlan === 'bureau_etude' ? 'Sélectionné' : 'Choisir cette offre'}
                        </div>
                    </div>

                    {/* CARD 2: SOCIÉTÉ EXPERTE (Focus) */}
                    <div
                        onClick={() => setSelectedPlan('societe')}
                        className={`cursor-pointer rounded-3xl p-8 border-2 transition-all duration-300 relative flex flex-col h-full transform md:-translate-y-4 shadow-xl ${
                            selectedPlan === 'societe'
                                ? 'border-[#D59B2B] ring-4 ring-[#D59B2B]/20 bg-gradient-to-b from-amber-50/30 via-white to-white hover:-translate-y-5'
                                : 'border-[#D59B2B]/60 hover:shadow-2xl hover:border-[#D59B2B] hover:-translate-y-5 bg-white'
                        }`}
                    >
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-[#D59B2B] to-[#b58221] text-white px-4 py-1.5 rounded-full text-xs font-black tracking-wider uppercase shadow-md animate-pulse">
                            Recommandé
                        </div>
                        <div className="mb-6 mt-2">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D59B2B] to-[#b58221] flex items-center justify-center text-white mb-5 shadow-md shadow-[#D59B2B]/20">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900">
                                {isMaroc ? "Société Expert CVC Maroc" : "Société Expert CVC"}
                            </h3>
                            <p className="text-slate-400 text-xs mt-1">Pour les installateurs clim / PAC</p>

                            {/* Toggle Switch Enhanced */}
                            <div className="flex items-center gap-1 mt-5 mb-4 bg-slate-100 p-1 rounded-xl w-full border border-slate-200/40" onClick={(e) => e.stopPropagation()}>
                                <button
                                    type="button"
                                    className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${billingInterval === 'yearly' ? 'bg-white text-[#1F2D3D] shadow-sm ring-1 ring-slate-200/30' : 'text-slate-500 hover:text-slate-800'}`}
                                    onClick={() => setBillingInterval('yearly')}
                                >
                                    Annuel
                                </button>
                                <button
                                    type="button"
                                    className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${billingInterval === 'monthly' ? 'bg-[#1F2D3D] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                                    onClick={() => setBillingInterval('monthly')}
                                >
                                    Mensuel
                                </button>
                            </div>

                            <div className="mt-4">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-[#D59B2B] font-black text-4xl tracking-tight">
                                        {isMaroc
                                            ? (billingInterval === 'yearly' ? '8 500 MAD' : '1 000 MAD')
                                            : (billingInterval === 'yearly' ? '1 200 €' : '120 €')}
                                    </span>
                                    <span className="text-base text-slate-400 line-through font-semibold">
                                        {isMaroc
                                            ? (billingInterval === 'yearly' ? '12 000 MAD' : '1 200 MAD')
                                            : (billingInterval === 'yearly' ? '1 550 €' : '160 €')}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-slate-500 font-medium">
                                        {billingInterval === 'yearly' ? ' / an HT' : ' / mois HT'}
                                    </span>
                                    <span className="text-[10px] font-black text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
                                        <span>🔥</span> Tarif Privilège
                                    </span>
                                </div>
                            </div>

                            {/* Flash Promo Box */}
                            <div className="mt-3.5 p-3 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-400/15 to-amber-500/10 border border-amber-300/90 text-left relative overflow-hidden">
                                <div className="flex items-center gap-1.5">
                                    <span className="flex h-2 w-2 relative">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#D59B2B]"></span>
                                    </span>
                                    <span className="text-[11px] font-black text-amber-900 uppercase tracking-wide">
                                        ⚡ {isMaroc ? "OFFRE PRIVILÈGE PARTENAIRE MAROC" : "OFFRE PRIVILÈGE PARTENAIRE"}
                                    </span>
                                </div>
                                <div className="text-[11px] font-bold text-amber-800 mt-1">
                                    Tarif annuel préférentiel garanti
                                </div>
                                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                                    {isMaroc ? (
                                        <>Profitez de <strong>-3 500 MAD de remise immédiate</strong> sur le tarif de base de <strong>12 000 MAD HT / an</strong>.</>
                                    ) : (
                                        <>Profitez de <strong>-350 € de remise immédiate</strong> sur le tarif de base de <strong>1 550 € HT / an</strong>.</>
                                    )}
                                </p>
                            </div>

                            {/* Commitment Note */}
                            <div className="mt-3 text-[11px] leading-relaxed text-slate-500 bg-amber-50/10 p-3 rounded-xl border border-amber-200/20 text-left">
                                <span className="text-[#D59B2B] font-bold">
                                    {billingInterval === 'monthly' ? 'Engagement 12 mois reconductible.' : 'Abonnement annuel reconductible.'}
                                </span>
                                <br />
                                Résiliation possible 1 mois avant la {billingInterval === 'monthly' ? 'fin du contrat' : "date d'anniversaire"}.
                            </div>
                        </div>

                        <div className="h-px bg-slate-100 w-full mb-6" />

                        <ul className="space-y-3.5 mb-8 flex-1">
                            {[
                                "0% commission sur contact",
                                "0 vente de contact",
                                "Outil d'Audit SEO & Analyse Concurrentielle en direct",
                                isMaroc ? "Priorité SEO réelle et mesurable au Maroc" : "Priorité SEO réelle et mesurable",
                                isMaroc ? "Mise en avant Premium (Gainable.ma + Carte)" : "Mise en avant Premium (Site + Carte)",
                                isMaroc ? "Badge Expert visible (Confiance & Réseau)" : "Badge Expert visible (Confiance)",
                                isMaroc ? "Création 10 articles / mois (Optimisé SEO Maroc)" : "Création 10 articles / mois (Optimisé SEO)",
                                "Assistant IA : Génération intégrale du contenu",
                                isMaroc ? "Leads qualifiés orientés installation (Villas, Tertiaire, Riads)" : "Leads qualifiés orientés installation",
                                "Le client choisit lui-même",
                                "Toutes fonctionnalités incluses"
                            ].map((feat, i) => (
                                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-800 font-semibold">
                                    <CheckCircle2 className="w-4 h-4 text-[#D59B2B] shrink-0 mt-0.5" />
                                    <span className="leading-snug">{feat}</span>
                                </li>
                            ))}
                        </ul>

                        <div className={`mt-auto w-full py-3.5 px-4 rounded-xl text-center font-bold text-sm transition-all duration-300 ${
                            selectedPlan === 'societe'
                                ? 'bg-gradient-to-r from-[#D59B2B] to-[#b58221] text-white shadow-lg shadow-[#D59B2B]/20'
                                : 'bg-[#1F2D3D] text-white hover:bg-slate-800 hover:shadow-lg'
                        }`}>
                            {selectedPlan === 'societe' ? 'Sélectionné' : 'Choisir l\'offre Expert'}
                        </div>
                    </div>

                    {/* CARD 3: DIAGNOSTIQUEUR (Uniquement hors Maroc) */}
                    {!isMaroc && (
                        <div
                            onClick={() => setSelectedPlan('diagnostiqueur')}
                            className={`cursor-pointer rounded-3xl p-8 border transition-all duration-300 relative flex flex-col h-full ${
                                selectedPlan === 'diagnostiqueur'
                                    ? 'border-[#D59B2B] ring-4 ring-[#D59B2B]/20 bg-gradient-to-b from-purple-50/10 to-white shadow-xl hover:-translate-y-1'
                                    : 'border-slate-200/80 hover:shadow-xl hover:border-slate-300 hover:-translate-y-1 bg-white'
                            }`}
                        >
                            <div className="mb-6">
                                <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600 mb-5 border border-purple-100/40">
                                    <FileText className="w-6 h-6" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900">Diagnostiqueur</h3>
                                <p className="text-slate-400 text-xs mt-1">Pour les diagnostiqueurs immobiliers</p>

                                {/* Toggle Switch Enhanced */}
                                <div className="flex items-center gap-1 mt-5 mb-4 bg-slate-100 p-1 rounded-xl w-full border border-slate-200/40" onClick={(e) => e.stopPropagation()}>
                                    <button
                                        type="button"
                                        className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${billingInterval === 'yearly' ? 'bg-white text-[#1F2D3D] shadow-sm ring-1 ring-slate-200/30' : 'text-slate-500 hover:text-slate-800'}`}
                                        onClick={() => setBillingInterval('yearly')}
                                    >
                                        Annuel
                                    </button>
                                    <button
                                        type="button"
                                        className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${billingInterval === 'monthly' ? 'bg-[#1F2D3D] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                                        onClick={() => setBillingInterval('monthly')}
                                    >
                                        Mensuel
                                    </button>
                                </div>

                                <div className="mt-4">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-purple-600 font-extrabold text-3xl tracking-tight">
                                            {billingInterval === 'yearly' ? '750 €' : '90 €'}
                                        </span>
                                        <span className="text-base text-slate-400 line-through font-medium">
                                            {billingInterval === 'yearly' ? '1 100 €' : '130 €'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-xs text-slate-500 font-medium">
                                            {billingInterval === 'yearly' ? ' / an HT' : ' / mois HT'}
                                        </span>
                                        <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/50 px-2 py-0.5 rounded-md uppercase tracking-wider">Tarif lancement</span>
                                    </div>
                                </div>
                                
                                {/* Commitment Note */}
                                <div className="mt-4 text-[11px] leading-relaxed text-slate-500 bg-purple-50/5 p-3 rounded-xl border border-purple-200/10 text-left">
                                    <span className="text-[#D59B2B] font-bold">
                                        {billingInterval === 'monthly' ? 'Engagement 12 mois reconductible.' : 'Abonnement annuel reconductible.'}
                                    </span>
                                    <br />
                                    Résiliation possible 1 mois avant la {billingInterval === 'monthly' ? 'fin du contrat' : "date d'anniversaire"}.
                                </div>
                            </div>

                            <div className="h-px bg-slate-100 w-full mb-6" />

                            <ul className="space-y-3.5 mb-8 flex-1">
                                {[
                                    "0% commission sur contact",
                                    "0 vente de contact",
                                    "Outil d'Audit SEO & Analyse Concurrentielle en direct",
                                    "Visibilité locale sur Gainable.fr",
                                    "Page PRO dédiée",
                                    "Création 10 articles / mois (Optimisé SEO)",
                                    "Assistant IA : Génération intégrale du contenu",
                                    "Carte interactive",
                                    "Leads & contacts illimités",
                                    "Missions de diagnostic",
                                    "Le client choisit lui-même"
                                ].map((feat, i) => (
                                    <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                                        <CheckCircle2 className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                                        <span className="leading-snug">{feat}</span>
                                    </li>
                                ))}
                            </ul>
                            
                            <div className={`mt-auto w-full py-3 px-4 rounded-xl text-center font-bold text-sm border transition-all ${
                                selectedPlan === 'diagnostiqueur'
                                    ? 'bg-[#D59B2B] text-white border-[#D59B2B] shadow-lg shadow-[#D59B2B]/20'
                                    : 'bg-slate-50 text-slate-600 border-slate-200/60 hover:bg-slate-100'
                            }`}>
                                {selectedPlan === 'diagnostiqueur' ? 'Sélectionné' : 'Choisir cette offre'}
                            </div>
                        </div>
                    )}
                </div>

                {/* CENTERED DEMO BUTTON BELOW PRICING CARDS */}
                <div className="mt-12 text-center flex flex-col items-center justify-center p-8 bg-slate-50 rounded-3xl border border-slate-200/60 shadow-sm max-w-3xl mx-auto">
                    <h4 className="text-lg font-bold text-[#1F2D3D] mb-1">
                        Vous souhaitez d'abord découvrir la plateforme et échanger avec un conseiller ?
                    </h4>
                    <p className="text-slate-500 text-sm mb-6 max-w-xl">
                        Un expert Gainable.fr effectue une démonstration gratuite et personnalisée sans engagement.
                    </p>
                    <DemoModal
                        buttonText="Demander une démo gratuite"
                        buttonClassName="bg-[#1F2D3D] hover:bg-slate-800 text-white text-base px-8 py-6 rounded-2xl font-bold shadow-xl border-2 border-[#D59B2B]/40 hover:scale-105 transition-all"
                    />
                </div>
            </div>

            {/* --- SECTION 2: FORMULAIRE + RECAP (Visible ONLY if plan selected) --- */}
            {selectedPlan && (
                <div ref={formRef} className="max-w-7xl mx-auto px-4 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="grid lg:grid-cols-12 gap-12">

                        {/* LEFT COLUMN: THE FORM IN 2 QUICK STEPS (7 cols) */}
                        <div className="lg:col-span-7 space-y-8">

                            {/* BANDEAU INSCRIPTION EN 2 ÉTAPES + ACCOMPAGNEMENT CONSEILLER */}
                            <div className="bg-gradient-to-r from-[#1F2D3D] to-slate-800 text-white p-5 md:p-6 rounded-2xl shadow-md border border-slate-700 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-[#D59B2B]/20 border border-[#D59B2B]/40 flex items-center justify-center shrink-0">
                                    <PhoneCall className="w-6 h-6 text-[#D59B2B]" />
                                </div>
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="bg-[#D59B2B] text-white text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                                            Inscription rapide en 2 étapes
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-200 leading-relaxed pt-0.5">
                                        Finalisez votre inscription en moins de 2 minutes : <strong className="text-white">l&apos;un de nos conseillers vous appellera</strong> ensuite pour s&apos;occuper de la <strong className="text-[#D59B2B]">rédaction complète de votre fiche</strong> et compléter toutes vos <strong className="text-[#D59B2B]">informations professionnelles</strong>.
                                    </p>
                                </div>
                            </div>

                            {/* BLOCK A: ÉTAPE 1/2 IDENTITÉ */}
                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100">
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-2xl font-bold text-[#1F2D3D] flex items-center gap-2.5">
                                        <span className="w-8 h-8 rounded-full bg-[#1F2D3D] text-white flex items-center justify-center text-sm font-bold">1</span>
                                        Vos informations
                                    </h2>
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
                                        Étape 1 / 2
                                    </span>
                                </div>
                                <div className="grid gap-5">
                                    <div className="space-y-2">
                                        <Label>Nom et Prénom du représentant <span className="text-red-500">*</span></Label>
                                        <Input name="representativeName" value={formData.representativeName} onChange={handleCommonChange} placeholder="Ex: Jean Dupont" className={showErrors && !formData.representativeName ? "border-red-500" : ""} />
                                    </div>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Email professionnel <span className="text-red-500">*</span></Label>
                                            <Input name="email" type="email" value={formData.email} onChange={handleCommonChange} placeholder="contact@entreprise.com" className={showErrors && !formData.email ? "border-red-500" : ""} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Téléphone <span className="text-red-500">*</span></Label>
                                            <Input name="telephone" type="tel" value={formData.telephone} onChange={handleCommonChange} placeholder="06 12 34 56 78" className={showErrors && !formData.telephone ? "border-red-500" : ""} />
                                        </div>
                                    </div>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Mot de passe <span className="text-red-500">*</span></Label>
                                            <div className="relative">
                                                <Input name="password" type={formData.showPassword ? "text" : "password"} value={formData.password} onChange={handleCommonChange} className={showErrors && !formData.password ? "border-red-500" : ""} />
                                                <button type="button" onClick={() => setFormData(prev => ({ ...prev, showPassword: !prev.showPassword }))} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                                                    {formData.showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Confirmation <span className="text-red-500">*</span></Label>
                                            <Input name="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleCommonChange} className={showErrors && !formData.confirmPassword ? "border-red-500" : ""} />
                                        </div>
                                    </div>

                                </div>
                            </div>

                            {/* BLOCK B: ÉTAPE 2/2 ENTREPRISE */}
                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100">
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-2xl font-bold text-[#1F2D3D] flex items-center gap-2.5">
                                        <span className="w-8 h-8 rounded-full bg-[#1F2D3D] text-white flex items-center justify-center text-sm font-bold">2</span>
                                        Votre Entreprise
                                    </h2>
                                    <span className="text-xs font-bold uppercase tracking-wider text-[#D59B2B] bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                                        Étape 2 / 2
                                    </span>
                                </div>

                                <div className="space-y-6">
                                    {/* Country & SIRET / ICE */}
                                    <div className="grid md:grid-cols-2 gap-4">
                                        {isMaroc ? (
                                            <div className="space-y-2">
                                                <Label>Pays d'implantation <span className="text-red-500">*</span></Label>
                                                <div className="flex items-center gap-2 p-2.5 bg-amber-50 border border-amber-300 rounded-lg text-slate-900 font-semibold text-sm">
                                                    <span>🇲🇦 Maroc (Réservé aux sociétés basées au Maroc)</span>
                                                </div>
                                                <p className="text-[11px] text-slate-500">
                                                    L'adhésion Gainable.ma est strictement réservée aux entreprises installées au Maroc.
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <Label>Pays <span className="text-red-500">*</span></Label>
                                                <Select value={formData.pays} onValueChange={(val) => setFormData(prev => ({ ...prev, pays: val }))}>
                                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="France">France 🇫🇷</SelectItem>
                                                        <SelectItem value="Suisse">Suisse 🇨🇭</SelectItem>
                                                        <SelectItem value="Belgique">Belgique 🇧🇪</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}
                                        <div className="space-y-2">
                                            <Label>
                                                {isMaroc
                                                    ? "Identifiant Entreprise Maroc (ICE / RC)"
                                                    : (formData.pays === 'France' ? 'SIRET (France)' : 'Identifiant (IDE/BCE)')} <span className="text-red-500">*</span>
                                            </Label>
                                            <div className="flex gap-2">
                                                <Input
                                                    placeholder={isMaroc ? "Ex: 001524856000088 (ICE 15 chiffres)" : (formData.pays === 'France' ? "14 chiffres" : "ID Officiel")}
                                                    value={siretInput}
                                                    onChange={(e) => {
                                                        setSiretInput(e.target.value);
                                                        if (formData.pays !== 'France' || hasDifferentApe || isMaroc) {
                                                            setFormData(prev => ({ ...prev, siret: e.target.value }));
                                                        }
                                                    }}
                                                    className={showErrors && !formData.siret ? "border-red-500" : ""}
                                                />
                                                {!isMaroc && formData.pays === 'France' && !hasDifferentApe && (
                                                    <Button type="button" variant="outline" onClick={checkSiret} disabled={isLoadingSiret}>
                                                        {isLoadingSiret ? "..." : "Vérifier"}
                                                    </Button>
                                                )}
                                            </div>
                                            {isMaroc && (
                                                <p className="text-[11px] text-slate-500">
                                                    Identifiant Commun de l'Entreprise (15 chiffres) ou Registre du Commerce.
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Auto-filled details */}
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Nom de l'entreprise <span className="text-red-500">*</span></Label>
                                            <Input 
                                                name="nomEntreprise" 
                                                value={formData.nomEntreprise} 
                                                onChange={handleCommonChange} 
                                                disabled={!isMaroc && formData.pays === 'France' && !hasDifferentApe} 
                                                className={!isMaroc && formData.pays === 'France' && !hasDifferentApe ? 'bg-slate-50' : ''} 
                                                placeholder={isMaroc ? "Ex: Clim & Génie Maroc SARL" : "Nom de la société"}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>{isMaroc ? "Spécialité / Agrément" : "Code APE"}</Label>
                                            <Input 
                                                name="codeApe" 
                                                value={formData.codeApe} 
                                                onChange={handleCommonChange} 
                                                disabled={!isMaroc && formData.pays === 'France' && !hasDifferentApe} 
                                                className={!isMaroc && formData.pays === 'France' && !hasDifferentApe ? 'bg-slate-50' : ''} 
                                                placeholder={isMaroc ? "Ex: Génie Climatique / Froid commercial" : "XXXXX"} 
                                            />
                                            {selectedPlan === 'societe' && formData.pays === 'France' && (
                                                <div className="mt-3 space-y-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                                                    <div className="flex items-start space-x-2">
                                                        <Checkbox 
                                                            id="differentApe" 
                                                            checked={hasDifferentApe} 
                                                            onCheckedChange={(checked) => {
                                                                const isChecked = !!checked;
                                                                setHasDifferentApe(isChecked);
                                                                if (isChecked && siretInput) {
                                                                    setFormData(prev => ({ ...prev, siret: siretInput }));
                                                                }
                                                            }} 
                                                            className="mt-1" 
                                                        />
                                                        <label htmlFor="differentApe" className="text-sm font-medium text-slate-700 leading-snug cursor-pointer">
                                                            Mon code APE n'est pas lié au CVC (ex: Électricien) mais je possède une attestation de capacité fluide frigorigène
                                                        </label>
                                                    </div>
                                                    {hasDifferentApe && (
                                                        <div className="space-y-2 pt-1 pl-6">
                                                            <Label>Numéro d'attestation de capacité <span className="text-red-500">*</span></Label>
                                                            <Input value={attestationCapacite} onChange={(e) => setAttestationCapacite(e.target.value)} placeholder="Ex: 1234567" className="bg-white" />
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Adresse <span className="text-red-500">*</span></Label>
                                        <Input 
                                            name="adresse" 
                                            value={formData.adresse} 
                                            onChange={handleCommonChange} 
                                            disabled={!isMaroc && formData.pays === 'France' && !hasDifferentApe} 
                                            className={!isMaroc && formData.pays === 'France' && !hasDifferentApe ? 'bg-slate-50' : ''} 
                                            placeholder={isMaroc ? "Ex: Boulevard Zerktouni, Quartier Gauthier" : "Adresse complète"}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <Label className="text-xs text-slate-500">Code Postal</Label>
                                            <Input 
                                                name="codePostal" 
                                                placeholder={isMaroc ? "Ex: 20000" : "Code Postal"} 
                                                value={formData.codePostal} 
                                                onChange={handleCommonChange} 
                                                disabled={!isMaroc && formData.pays === 'France' && !hasDifferentApe} 
                                                className={!isMaroc && formData.pays === 'France' && !hasDifferentApe ? 'bg-slate-50' : ''} 
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs text-slate-500">Ville <span className="text-red-500">*</span></Label>
                                            <Input 
                                                name="ville" 
                                                placeholder={isMaroc ? "Ex: Casablanca, Rabat, Marrakech..." : "Ville"} 
                                                value={formData.ville} 
                                                onChange={handleCommonChange} 
                                                disabled={!isMaroc && formData.pays === 'France' && !hasDifferentApe} 
                                                className={!isMaroc && formData.pays === 'France' && !hasDifferentApe ? 'bg-slate-50' : ''} 
                                            />
                                        </div>
                                    </div>

                                    {/* Encadré rassurant Rappel Conseiller (sans champ Description) */}
                                    <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/90 flex items-start gap-3">
                                        <PhoneCall className="w-5 h-5 text-[#D59B2B] shrink-0 mt-0.5" />
                                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                                            <strong className="text-[#1F2D3D]">Accompagnement dédié inclus :</strong> dès votre inscription finalisée, <strong>l&apos;un de nos conseillers vous appellera</strong> pour la <strong>rédaction complète de votre présentation</strong> et la mise en place de toutes vos <strong>informations techniques</strong>.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT COLUMN: STICKY SIDEBAR (5 cols) */}
                        <div className="lg:col-span-5">
                            <div className="sticky top-24">
                                <div className="bg-[#1F2D3D] text-white rounded-2xl shadow-xl overflow-hidden">
                                    <div className="p-6 md:p-8">
                                        <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                                            <Lock className="w-5 h-5 text-[#D59B2B]" />
                                            Récapitulatif
                                        </h3>

                                        <div className="space-y-6">
                                            <div className="pb-6 border-b border-slate-700">
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <div className="text-slate-400 text-sm mb-1">Offre sélectionnée</div>
                                                        <div className="font-bold text-lg text-[#D59B2B]">{getPlanName(selectedPlan)}</div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="font-bold text-xl">{getPlanPrice(selectedPlan)}</div>
                                                    </div>
                                                </div>
                                                {isDiag100Active && (
                                                    <div className="bg-emerald-900/40 border border-emerald-400/50 rounded-xl p-4 text-sm space-y-1.5">
                                                        <div className="font-extrabold text-emerald-300 flex items-center justify-between">
                                                            <span>🎁 Offre DIAG100 Activée</span>
                                                            <span className="line-through text-slate-400 text-xs">750 € HT/an</span>
                                                        </div>
                                                        <div className="text-xs text-emerald-100 leading-relaxed">
                                                            Abonnement <strong>100 % Offert SANS Carte Bancaire</strong> avec l&apos;intégralité des fonctionnalités Premium ({diag100Remaining}/100 places disponibles).
                                                        </div>
                                                    </div>
                                                )}
                                                {/* TTC breakdown for paid plans */}
                                                {getTTCPrice(selectedPlan) && (() => {
                                                    const prices = getTTCPrice(selectedPlan)!;
                                                    return (
                                                        <div className="bg-slate-800/60 rounded-xl p-4 text-sm space-y-2">
                                                            {prices.discountLabel && (
                                                                <>
                                                                    <div className="flex justify-between text-slate-400">
                                                                        <span>Tarif de base HT</span>
                                                                        <span className="line-through">{prices.baseHt}</span>
                                                                    </div>
                                                                    <div className="flex justify-between text-emerald-400 font-semibold">
                                                                        <span>Remise Code Promo</span>
                                                                        <span>{prices.discountLabel}</span>
                                                                    </div>
                                                                </>
                                                            )}
                                                            <div className="flex justify-between text-slate-300">
                                                                <span>Sous-total HT</span>
                                                                <span>{prices.ht}</span>
                                                            </div>
                                                            <div className="flex justify-between text-slate-400">
                                                                <span>TVA 20%</span>
                                                                <span>+ {prices.tva}</span>
                                                            </div>
                                                            <div className="flex justify-between font-bold text-white border-t border-slate-600 pt-2">
                                                                <span>Total TTC</span>
                                                                <span className="text-[#D59B2B]">{prices.ttc} {prices.period}</span>
                                                            </div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>

                                            <ul className="space-y-3">
                                                 <li className="flex gap-3 text-sm text-slate-300">
                                                     <CheckCircle2 className="w-5 h-5 text-[#D59B2B] shrink-0" />
                                                     <span>Pas de reconduction tacite masquée</span>
                                                 </li>
                                                 <li className="flex gap-3 text-sm text-slate-300">
                                                     <CheckCircle2 className="w-5 h-5 text-[#D59B2B] shrink-0" />
                                                     <span>Visibilité immédiate dès validation</span>
                                                 </li>
                                                 <li className="flex gap-3 text-sm text-slate-300">
                                                     <CheckCircle2 className="w-5 h-5 text-[#D59B2B] shrink-0" />
                                                     <span>Appel d&apos;un conseiller dédié pour la rédaction et vos informations</span>
                                                 </li>
                                                 <li className="flex gap-3 text-sm text-slate-300">
                                                     <CheckCircle2 className="w-5 h-5 text-[#D59B2B] shrink-0" />
                                                     <span>Support technique inclus</span>
                                                 </li>
                                             </ul>

                                             {/* Code Partenaire Commercial */}
                                             <div className="pt-4 border-t border-slate-700 space-y-2">
                                                 <label className="text-xs text-slate-400 font-semibold block">Code Partenaire / Promo (Optionnel)</label>
                                                 <div className="flex gap-2">
                                                     <Input
                                                         name="promoCode"
                                                         placeholder={selectedPlan === 'diagnostiqueur' ? "Ex: DIAG100 ou Code -5% / -10%" : "Ex: Code Promo -5% ou -10%"}
                                                         value={formData.promoCode}
                                                         onChange={(e) => setFormData(prev => ({ ...prev, promoCode: e.target.value.toUpperCase() }))}
                                                         className="bg-slate-800 border-slate-600 text-white font-mono text-sm uppercase tracking-wider"
                                                     />
                                                 </div>
                                                 {formData.promoCode && (
                                                     <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                                                         <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />{" "}
                                                         {isDiag100Active
                                                             ? `Code DIAG100 validé — Abonnement Premium 100 % Offert sans CB (${diag100Remaining}/100 places)`
                                                             : commercialPromoDiscount > 0
                                                             ? `Code promo validé : -${commercialPromoDiscount}% de remise immédiate appliquée (${formData.promoCode})`
                                                             : commercialPromoValid
                                                             ? `Code partenaire validé (${formData.promoCode})`
                                                             : `Code saisi : ${formData.promoCode}`}
                                                     </div>
                                                 )}
                                             </div>

                                            <div className="pt-6">
                                                <Button
                                                    onClick={handleRegister}
                                                    disabled={isSubmitting}
                                                    className="w-full bg-[#D59B2B] hover:bg-[#b88622] text-white py-6 text-lg font-bold rounded-xl shadow-lg transition-transform hover:scale-[1.02]"
                                                >
                                                    {isSubmitting ? "Chargement..." : (
                                                        <span className="flex items-center gap-2">
                                                            {(selectedPlan === 'bureau_etude' || isDiag100Active)
                                                                ? 'Valider mon abonnement offert (Sans CB)'
                                                                : 'Payer et Valider'}
                                                            <ArrowRight className="w-5 h-5" />
                                                        </span>
                                                    )}
                                                </Button>
                                                <p className="text-center text-xs text-slate-400 mt-4 flex items-center justify-center gap-2">
                                                    <Lock className="w-3 h-3" />{" "}
                                                    {(selectedPlan === 'bureau_etude' || isDiag100Active)
                                                        ? "Aucune Carte Bancaire demandée • Activation immédiate"
                                                        : "Paiement sécurisé via Stripe"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-slate-800 p-4 text-center text-xs text-slate-400">
                                        En cliquant sur valider, vous acceptez nos CGV et notre politique de confidentialité.
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}
