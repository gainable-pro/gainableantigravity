import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CookieBanner } from "@/components/layout/CookieBanner";
import { PWAInstall } from "@/components/pwa/PWAInstall";
import { OrganizationJsonLd } from "@/components/seo/JsonLd";
import { VercelAnalytics } from "@/components/analytics/VercelAnalytics";
import { CountryProvider } from "@/components/layout/country-provider";

export const viewport = {
  themeColor: '#1F2D3D',
  width: 'device-width',
  initialScale: 1,
};

const defaultBaseUrl =
  process.env.NEXT_PUBLIC_SITE_URL && process.env.NEXT_PUBLIC_SITE_URL.startsWith('http')
    ? process.env.NEXT_PUBLIC_SITE_URL
    : 'https://www.gainable.fr';

export const metadata: Metadata = {
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Gainable.fr",
  },
  metadataBase: new URL(defaultBaseUrl),
  title: {
    default: "Gainable.fr - Trouvez votre Installateur de Climatisation Gainable & VRV",
    template: "%s | Gainable.fr",
  },
  description:
    "La première plateforme de mise en relation d'experts en climatisation gainable & VRV. Trouvez un installateur, un bureau d'étude ou un diagnostiqueur certifié.",
  alternates: {
    canonical: './',
    languages: {
      'fr-FR': 'https://www.gainable.fr/',
      'fr-MA': 'https://www.gainable.ma/',
      'x-default': 'https://www.gainable.fr/',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: 'https://www.gainable.fr',
    siteName: 'Gainable.fr',
    images: [
      {
        url: '/assets/logo-share.png',
        width: 1200,
        height: 630,
        alt: 'Gainable.fr - Plateforme Climatisation Gainable & Pompes à Chaleur',
      },
    ],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/icon-512.png', sizes: '180x180', type: 'image/png' }],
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <OrganizationJsonLd country="FR" />
      </head>
      <body className="font-sans">
        <CountryProvider initialCountry="FR">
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
