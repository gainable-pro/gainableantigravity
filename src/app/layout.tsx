import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

export const viewport = {
  themeColor: '#1F2D3D',
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const host = (headerList.get("host") || "").toLowerCase();
  const isMaroc = host.includes("gainable.ma");
  const isSuisse = host.includes("gainable.ch");
  const isBelgique = host.includes("gainable.be");
  const baseUrl = isMaroc
    ? 'https://www.gainable.ma'
    : isSuisse
      ? 'https://www.gainable.ch'
      : isBelgique
        ? 'https://www.gainable.be'
        : 'https://www.gainable.fr';
  const siteName = isMaroc
    ? 'Gainable.ma'
    : isSuisse
      ? 'Gainable.ch'
      : isBelgique
        ? 'Gainable.be'
        : 'Gainable.fr';

  return {
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: siteName,
    },
    metadataBase: new URL(baseUrl),
    title: {
      default: isMaroc
        ? "Gainable.ma - Trouvez votre Installateur de Climatisation Gainable & VRV au Maroc"
        : "Gainable.fr - Trouvez votre Installateur de Climatisation Gainable & VRV",
      template: isMaroc ? "%s | Gainable.ma" : "%s | Gainable.fr"
    },
    description: isMaroc
      ? "La première plateforme de mise en relation d'experts en climatisation gainable, VRV et pompes à chaleur au Maroc. Trouvez un installateur certifié pour villas, riads et tertiaire."
      : "La première plateforme de mise en relation d'experts en climatisation gainable & VRV. Trouvez un installateur, un bureau d'étude ou un diagnostiqueur certifié.",
    alternates: {
      canonical: './',
      languages: {
        'fr-FR': 'https://www.gainable.fr',
        'fr-CH': 'https://www.gainable.ch',
        'fr-BE': 'https://www.gainable.be',
        'fr-MA': 'https://www.gainable.ma',
        'ar-MA': 'https://www.gainable.ma?lang=ar',
      }
    },
    openGraph: {
      type: 'website',
      locale: isMaroc ? 'fr_MA' : isSuisse ? 'fr_CH' : isBelgique ? 'fr_BE' : 'fr_FR',
      url: baseUrl,
      siteName: siteName,
      images: [{ url: '/assets/logo-share.png', width: 1200, height: 630, alt: `${siteName} - Plateforme Climatisation Gainable & Pompes à Chaleur` }],
    },
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
      shortcut: '/favicon.ico',
      apple: [
        { url: '/icon-512.png', sizes: '180x180', type: 'image/png' },
      ],
    },
    verification: {
      google: [
        "N7eNofZ3dnrFYXk25IifYUbpEfWQ3WacFoGmmNFABSo",
        "N7eNofZ3dnrFYXk25IIYUbpEIWQ3WacFoGn",
        "7CpozW1B0HyKKwPSynXwVeV6-y7CK65t7Lb6MpMINgE",
      ],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

import { CookieBanner } from "@/components/layout/CookieBanner";
import { PWAInstall } from "@/components/pwa/PWAInstall";
import { OrganizationJsonLd } from "@/components/seo/JsonLd";
import { headers } from "next/headers";
import { VercelAnalytics } from "@/components/analytics/VercelAnalytics";
import { CountryProvider, SiteCountry } from "@/components/layout/country-provider";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerList = await headers();
  const host = (headerList.get("host") || "").toLowerCase();
  let initialCountry: SiteCountry = "FR";
  if (host.includes("gainable.ma")) initialCountry = "MA";
  else if (host.includes("gainable.ch")) initialCountry = "CH";
  else if (host.includes("gainable.be")) initialCountry = "BE";

  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href={
            initialCountry === "MA"
              ? "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Cairo:wght@500;600;700;800&family=Tajawal:wght@400;500;700&display=swap"
              : "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          }
          rel="stylesheet"
        />
        <OrganizationJsonLd host={host} country={initialCountry} />
      </head>
      <body className="font-sans">
        <CountryProvider initialCountry={initialCountry}>
          <Header />
          <main className="min-h-screen">
            {children}
          </main>
          <Footer />
          <CookieBanner />
          <PWAInstall />
          <VercelAnalytics />
        </CountryProvider>
      </body>
    </html>
  );
}
