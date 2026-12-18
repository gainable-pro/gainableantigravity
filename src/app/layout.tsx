import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CookieBanner } from "@/components/layout/CookieBanner";
import { PWAInstall } from "@/components/pwa/PWAInstall";
import { OrganizationJsonLd } from "@/components/seo/JsonLd";
import { VercelAnalytics } from "@/components/analytics/VercelAnalytics";
import { CountryProvider } from "@/components/layout/country-provider";
import { resolveGainableBrand } from "@/lib/seo-directory";

export const viewport = {
  themeColor: '#1F2D3D',
  width: 'device-width',
  initialScale: 1,
};

async function getSafeRequestHost(): Promise<string> {
  try {
    const h = await headers();
    return (h.get("x-forwarded-host") || h.get("host") || "").toLowerCase();
  } catch {
    return "";
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const host = await getSafeRequestHost();
  const brand = resolveGainableBrand(host);
  const isMaroc = brand.country === "MA";

  const defaultTitle = isMaroc
    ? "Gainable.ma - Installateurs Climatisation Gainable & VRV au Maroc"
    : "Gainable.fr - Trouvez votre Installateur de Climatisation Gainable & VRV";

  const defaultDescription = isMaroc
    ? "La plateforme de référence des experts en climatisation gainable, VRV/DRV et bureaux d'études CVC vérifiés au Maroc (Casablanca, Rabat, Marrakech, Tanger, Agadir, Fès)."
    : "La première plateforme de mise en relation d'experts en climatisation gainable & VRV. Trouvez un installateur, un bureau d'étude ou un diagnostiqueur certifié.";

  return {
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: brand.siteName,
    },
    metadataBase: new URL(brand.baseUrl),
    title: {
      default: defaultTitle,
      template: `%s | ${brand.siteName}`,
    },
    description: defaultDescription,
    alternates: {
      canonical: "./",
      languages: {
        "fr-FR": "https://www.gainable.fr/",
        "fr-MA": "https://www.gainable.ma/",
        "x-default": "https://www.gainable.fr/",
      },
    },
    openGraph: {
      type: "website",
      locale: isMaroc ? "fr_MA" : "fr_FR",
      url: brand.baseUrl,
      siteName: brand.siteName,
      images: [
        {
          url: "/assets/logo-share.png",
          width: 1200,
          height: 630,
          alt: `${brand.siteName} - Plateforme Climatisation Gainable & Génie Climatique`,
        },
      ],
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      shortcut: "/favicon.ico",
      apple: [{ url: "/icon-512.png", sizes: "180x180", type: "image/png" }],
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
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const host = await getSafeRequestHost();
  const brand = resolveGainableBrand(host);
  const initialCountry = brand.country === "MA" ? "MA" : "FR";

  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <OrganizationJsonLd country={initialCountry} host={host} />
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
