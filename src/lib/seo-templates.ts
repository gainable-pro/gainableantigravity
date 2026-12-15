import { getDepartmentFromZip } from "./departments";

export interface ExpertSEOData {
    nomEntreprise: string;
    ville: string;
    codePostal: string;
    description?: string | null;
    expertType?: string | null;
}

export function cleanCompanyDisplayName(raw: string): string {
    if (!raw) return "";
    // Deduplicate repeated parenthetical suffixes like "GBR FRANCE (GBR FRANCE)" -> "GBR FRANCE"
    let cleaned = raw.replace(/(\([^)]+\))(\s*\1)+/gi, "$1").trim();
    const m = cleaned.match(/^(.+?)\s*\(([^)]+)\)$/);
    if (m && m[1].trim().toLowerCase() === m[2].trim().toLowerCase()) {
        cleaned = m[1].trim();
    }
    return cleaned;
}

export function normalizeCityAndZip(ville?: string | null, codePostal?: string | null): { city: string; zip: string } {
    const v = (ville || "").trim();
    const cp = (codePostal || "").trim();
    // Handle swapped fields like ville="45650", code_postal="Saint Jean le Blanc"
    if (/^\d{4,5}$/.test(v) && cp && !/^\d{4,5}$/.test(cp)) {
        return { city: cp, zip: v };
    }
    return { city: v, zip: cp };
}

export function generateExpertMetaTitle(data: ExpertSEOData): string {
    const { city, zip } = normalizeCityAndZip(data.ville, data.codePostal);
    const dept = getDepartmentFromZip(zip);
    const zipOrDept = zip ? ` (${zip})` : dept ? ` (${dept})` : "";
    const company = cleanCompanyDisplayName(data.nomEntreprise);

    if (data.expertType === "diagnostics_dpe") {
        let title = `${company} – Diagnostic Immobilier & DPE à ${city}${zipOrDept}`;
        if (title.length > 68) {
            title = `${company} – Diagnostic & DPE à ${city}${zipOrDept}`;
        }
        if (title.length > 68) {
            title = `${company} — Diagnostic Immobilier à ${city}`;
        }
        return title;
    }

    if (data.expertType === "bureau_detude") {
        let title = `${company} – Bureau d'Études Thermiques & CVC à ${city}${zipOrDept}`;
        if (title.length > 68) {
            title = `${company} – Bureau d'Études Thermiques à ${city}${zipOrDept}`;
        }
        if (title.length > 68) {
            title = `${company} — Études Thermiques & CVC à ${city}`;
        }
        return title;
    }

    let title = `${company} – Climatisation Gainable & Pompe à Chaleur à ${city}${zipOrDept}`;

    if (title.length > 68) {
        title = `${company} – Climatisation & PAC Gainable à ${city}${zipOrDept}`;
    }

    if (title.length > 68) {
        title = `${company} — Climatisation & PAC à ${city}`;
    }

    return title;
}

export function generateExpertMetaDescription(data: ExpertSEOData): string {
    const company = cleanCompanyDisplayName(data.nomEntreprise);
    const { city, zip: rawZip } = normalizeCityAndZip(data.ville, data.codePostal);
    const zip = rawZip ? ` (${rawZip})` : "";

    if (data.expertType === "diagnostics_dpe") {
        let desc = `${company} à ${city}${zip} : diagnostiqueur immobilier certifié (DPE, audit énergétique, amiante, gaz, électricité). Contact direct et devis gratuit.`;
        if (desc.length > 160) {
            desc = `${company} à ${city}${zip} : cabinet de diagnostic immobilier certifié et DPE. Contactez cet expert vérifié en direct.`;
        }
        return desc.substring(0, 160);
    }

    if (data.expertType === "bureau_detude") {
        let desc = `${company} à ${city}${zip} : bureau d'études thermiques et fluides (études réglementaires, dimensionnement CVC, audit énergétique). Contact direct.`;
        if (desc.length > 160) {
            desc = `${company} à ${city}${zip} : bureau d'études thermiques, génie climatique et audit énergétique. Demandez votre devis en direct.`;
        }
        return desc.substring(0, 160);
    }

    let desc = `${company} à ${city}${zip} : entreprise spécialisée en installation, entretien et dépannage de climatisation gainable et pompe à chaleur réversible. Devis gratuit.`;

    if (desc.length > 160) {
        desc = `${company} à ${city}${zip} : spécialiste climatisation réversible, gainable et pompe à chaleur. Demandez votre devis gratuit en ligne.`;
    }

    return desc.substring(0, 160);
}
