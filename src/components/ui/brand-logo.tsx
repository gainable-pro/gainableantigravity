import Image from "next/image";

// Map brand names to their asset filenames in /public/assets/brands/
const BRAND_LOGOS: Record<string, string> = {
    "Daikin": "daikin.png",
    "Mitsubishi": "mitsubishi.png",
    "Toshiba": "toshiba.png",
    "Gree": "gree.png",
    "Green": "green.png",
    "LG": "lg.png",
    "Panasonic": "panasonic.png",
    "Atlantic": "atlantic.png",
    "Airzone": "airzone.png",
    "Koolnova": "koolnova.png",
    "Midea": "midea.png",
    "Samsung": "samsung.png",
    "Saunier Duval": "saunier_duval.png"
};

export const BrandLogo = ({ brand, size = 40 }: { brand: string; size?: number }) => {
    if (!brand || brand === "Autre") {
        return (
            <span
                className="inline-flex items-center justify-center px-2.5 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200/80 rounded-md"
                style={{ height: size }}
            >
                Autre
            </span>
        );
    }

    // Handle full URL or path if passed
    if (brand.startsWith('http') || brand.startsWith('/')) {
        return (
            <div className="relative flex items-center justify-center px-1.5 bg-white border border-slate-200/80 rounded-md overflow-hidden" style={{ width: size * 2.6, height: size }}>
                <img src={brand} alt="Logo marque" className="w-full h-full object-contain p-0.5" />
            </div>
        );
    }

    const logoFile = BRAND_LOGOS[brand];

    if (!logoFile) {
        return (
            <span
                className="inline-flex items-center justify-center px-2.5 text-[11px] font-semibold text-slate-700 bg-slate-50 border border-slate-200/80 rounded-md"
                style={{ height: size }}
            >
                {brand}
            </span>
        );
    }

    const boxWidth = Math.round(size * 2.5);
    return (
        <div
            className="flex items-center justify-center px-1.5 bg-white border border-slate-200/80 rounded-md overflow-hidden"
            style={{ width: boxWidth, height: size }}
        >
            <Image
                src={`/assets/brands/${logoFile}`}
                alt={`${brand} logo`}
                width={Math.max(48, boxWidth - 12)}
                height={Math.max(20, size - 6)}
                className="object-contain max-h-full w-auto"
                sizes="80px"
            />
        </div>
    );
};
