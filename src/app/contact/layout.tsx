import { Metadata } from 'next';
import { headers } from 'next/headers';
import { resolveGainableBrand } from '@/lib/seo-directory';

export async function generateMetadata(): Promise<Metadata> {
    const headerList = await headers();
    const brand = resolveGainableBrand(headerList.get('x-forwarded-host') || headerList.get('host'));
    const isMaroc = brand.country === 'MA';

    const title = isMaroc
        ? 'Contactez Gainable.ma — Devis Climatisation Gainable & Partenariats CVC au Maroc'
        : 'Contactez Gainable.fr — Assistance Projet Climatisation & Partenariats CVC';

    const description = isMaroc
        ? "Une question sur votre projet de climatisation gainable ou votre référencement professionnel au Maroc ? Contactez l'équipe Gainable.ma."
        : "Une question sur votre projet de climatisation gainable, pompe à chaleur ou votre inscription professionnelle ? Contactez l'équipe Gainable.fr.";

    return {
        title: {
            absolute: title,
        },
        description,
        alternates: {
            canonical: `${brand.baseUrl}/contact`,
        },
        openGraph: {
            title,
            description,
            url: `${brand.baseUrl}/contact`,
            siteName: brand.siteName,
            locale: isMaroc ? 'fr_MA' : 'fr_FR',
        },
    };
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
