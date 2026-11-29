import { Suspense } from "react";
import { SignUpForm } from "@/components/auth/signup-form";
import { Metadata } from 'next';
import { headers } from 'next/headers';
import { VisionSection } from "@/components/features/inscription/vision-section";

export async function generateMetadata(): Promise<Metadata> {
    const headerList = await headers();
    const host = (headerList.get('host') || '').toLowerCase();
    const isMorocco = host.includes('gainable.ma');
    const baseUrl = isMorocco ? 'https://www.gainable.ma' : 'https://www.gainable.fr';
    const siteName = isMorocco ? 'Gainable.ma' : 'Gainable.fr';

    const title = isMorocco
        ? "Inscription Pro Maroc - Rejoignez le réseau Gainable.ma | Experts CVC"
        : "Inscription Pro - Rejoignez le réseau Gainable.fr | Climatisation & RGE";

    const description = isMorocco
        ? "Devenez partenaire Gainable.ma. Développez votre activité d'installateur CVC et bureau d'étude au Maroc avec des clients qualifiés et une visibilité premium."
        : "Devenez partenaire Gainable.fr. Développez votre activité d'installateur CVC, bureau d'étude ou diagnostiqueur avec des clients qualifiés et une visibilité premium.";

    return {
        title,
        description,
        openGraph: {
            title,
            description,
            type: 'website',
            siteName,
            locale: isMorocco ? 'fr_MA' : 'fr_FR'
        },
        robots: {
            index: false,
            follow: true,
        },
        alternates: {
            canonical: `${baseUrl}/inscription`,
        },
    };
}

export default function InscriptionPage() {
    return (
        <div className="min-h-screen bg-slate-50 font-sans flex flex-col">

            {/* NEW: Vision Section (Full Width) */}
            <VisionSection />

            <main className="flex-1 container mx-auto px-4 py-8" id="offres">
                <Suspense fallback={<div className="p-8 text-center text-slate-500 font-medium">Chargement du formulaire d'inscription...</div>}>
                    <SignUpForm />
                </Suspense>
            </main>
        </div>
    );
}
