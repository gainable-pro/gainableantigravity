import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

export const viewport = {
  themeColor: '#1F2D3D',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Gainable.fr",
  },
  metadataBase: new URL('https://www.gainable.fr'),
  title: {
    default: "Gainable.fr - Trouvez votre Installateur de Climatisation Gainable & VRV",
    template: "%s"
  },
  description: "La première plateforme de mise en relation d'experts en climatisation gainable & VRV. Trouvez un installateur, un bureau d'étude ou un diagnostiqueur certifié.",
  alternates: {
    canonical: './',
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: 'https://www.gainable.fr',
    siteName: 'Gainable.fr',
    images: [{ url: '/assets/logo-share.png', width: 1200, height: 630, alt: 'Gainable.fr - Plateforme Nationale Climatisation Gainable & Pompes à Chaleur RGE' }],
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
    <html lang="fr">
      <head>
        <OrganizationJsonLd />
      </head>
      <body className={`${montserrat.variable} font-sans`}>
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
