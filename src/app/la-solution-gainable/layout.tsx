import { Metadata } from 'next';
import { headers } from 'next/headers';
import { resolveGainableBrand } from '@/lib/seo-directory';

export async function generateMetadata(): Promise<Metadata> {
    const headerList = await headers();
    const brand = resolveGainableBrand(headerList.get('host'));

    return {
        title: {
            absolute: `Climatisation Gainable & Réversible : Tout sur la Solution Invisible | ${brand.siteName}`,
        },
        description: "Découvrez la climatisation gainable : fonctionnement, esthétique, silence et performance. Trouvez un installateur expert pour votre projet de clim réversible.",
        alternates: {
            canonical: `${brand.baseUrl}/la-solution-gainable`,
        },
        openGraph: {
            title: "La Solution Climatisation Gainable : Le Confort Absolu",
            description: "Esthétique, silence et performance. Découvrez pourquoi le gainable est le standard du confort moderne.",
            url: `${brand.baseUrl}/la-solution-gainable`,
            siteName: brand.siteName,
            images: ['/assets/images/solution/gainable_unit_attic.png'],
        }
    };
}

export default function SolutionLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
