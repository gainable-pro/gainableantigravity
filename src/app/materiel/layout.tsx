import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Achat & Pose Climatisation : Tarifs Matériel + Installation | Gainable",
  description:
    "Consultez les tarifs publics officiels (HT et TTC) et fiches techniques de 389 modèles de climatiseurs et PAC (Daikin, Mitsubishi Electric, Heiwa, Airzone). Passez par votre installateur pour une tarification négociée fournisseur.",
  keywords: [
    "climatisation",
    "pompe à chaleur",
    "fiche technique climatisation",
    "Daikin",
    "Mitsubishi Electric",
    "Heiwa",
    "split mural",
    "gainable",
    "console",
    "groupe extérieur",
    "SEER",
    "SCOP",
    "R32",
    "R410A",
    "installation climatisation",
    "CVC",
    "génie climatique",
    "artisan RGE",
    "installateur certifié",
    "tarif climatisation",
    "prix climatiseur",
    "catalogue matériel",
    "fournisseur climatisation France",
    "grossiste CVC",
    "Sonepar",
    "Andrety",
    "Clim+",
    "CEDEO",
  ].join(", "),
  openGraph: {
    title: "Achat & Pose Climatisation : Tarifs Matériel + Installation | Gainable",
    description:
      "Consultez les tarifs publics officiels (HT et TTC) et fiches techniques de 389 modèles de climatiseurs et PAC (Daikin, Mitsubishi Electric, Heiwa, Airzone). Passez par votre installateur pour une tarification négociée fournisseur.",
    type: "website",
    url: "https://www.gainable.fr/materiel",
  },
  alternates: {
    canonical: "https://www.gainable.fr/materiel",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
};

export default function MaterielLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
