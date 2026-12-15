import { prisma } from "@/lib/prisma";

const SYSTEM_SLUGS = ["gainable-fr", "redaction-gainable", "gainable-redaction", "bureau-etude-gainable"];

export function normClientPhone(p?: string | null): string {
    if (!p) return "";
    const digits = String(p).replace(/\D/g, "");
    if (digits.length >= 9) return digits.slice(-9);
    return digits;
}

export function normClientDomain(u?: string | null): string {
    if (!u) return "";
    try {
        const clean = u.trim().startsWith("http") ? u.trim() : `https://${u.trim()}`;
        const host = new URL(clean).hostname.toLowerCase().replace(/^www\./, "");
        if (["facebook.com", "web.facebook.com", "instagram.com", "linkedin.com", "google.com"].includes(host)) {
            return "";
        }
        return host;
    } catch {
        return "";
    }
}

export function normClientName(n?: string | null): string {
    return (n || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, "");
}

export interface ExistingClientsIndex {
    isAlreadyClient: (candidate: {
        existingExpertId?: string | null;
        exclusionReason?: string | null;
        siret?: string | null;
        siren?: string | null;
        email?: string | null;
        phone?: string | null;
        website?: string | null;
        name?: string | null;
    }) => boolean;
}

export async function loadExistingClientsIndex(): Promise<ExistingClientsIndex> {
    const experts = await prisma.expert.findMany({
        where: {
            slug: { notIn: SYSTEM_SLUGS },
        },
        select: {
            id: true,
            nom_entreprise: true,
            siret: true,
            telephone: true,
            site_web: true,
            user: {
                select: { email: true },
            },
        },
    });

    const ids = new Set<string>();
    const sirets = new Set<string>();
    const emails = new Set<string>();
    const phones = new Set<string>();
    const domains = new Set<string>();
    const names = new Set<string>();

    for (const e of experts) {
        ids.add(e.id);
        const sir = (e.siret || "").replace(/\D/g, "");
        if (sir.length >= 9) {
            sirets.add(sir);
            sirets.add(sir.slice(0, 9));
        }
        const em = (e.user?.email || "").trim().toLowerCase();
        if (em && !em.endsWith("@gainable.ma") && !em.endsWith("@gainable.fr")) {
            emails.add(em);
        }
        const ph = normClientPhone(e.telephone);
        if (ph.length >= 9) phones.add(ph);
        const dom = normClientDomain(e.site_web);
        if (dom) domains.add(dom);
        const nm = normClientName(e.nom_entreprise);
        if (nm.length >= 4) names.add(nm);
    }

    return {
        isAlreadyClient(candidate) {
            if (candidate.existingExpertId && ids.has(candidate.existingExpertId)) return true;
            if (candidate.exclusionReason === "DEJA_CLIENT") return true;

            const sir = (candidate.siret || candidate.siren || "").replace(/\D/g, "");
            if (sir.length >= 9 && (sirets.has(sir) || sirets.has(sir.slice(0, 9)))) return true;

            const em = (candidate.email || "").trim().toLowerCase();
            if (em && emails.has(em)) return true;

            const dom = normClientDomain(candidate.website);
            if (dom && domains.has(dom)) return true;

            const ph = normClientPhone(candidate.phone);
            if (ph.length >= 9 && phones.has(ph)) return true;

            const nm = normClientName(candidate.name);
            if (nm.length >= 4 && names.has(nm)) return true;

            return false;
        },
    };
}
