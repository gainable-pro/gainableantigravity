import { Resend } from "resend";
import { prisma } from "@/lib/prisma";

export function computeWarmupPerDomainCap(isoDate: string): {
    perDomainDaily: number;
    phaseLabel: string;
} {
    if (isoDate <= "2026-12-20") {
        return { perDomainDaily: 220, phaseLabel: "Chauffage Semaine 1 (220/domaine/jour)" };
    }
    if (isoDate <= "2026-12-27") {
        return { perDomainDaily: 380, phaseLabel: "Chauffage Semaine 2 (380/domaine/jour)" };
    }
    if (isoDate <= "2027-01-04") {
        return { perDomainDaily: 550, phaseLabel: "Chauffage Semaine 3 (550/domaine/jour)" };
    }
    if (isoDate <= "2027-01-18") {
        return { perDomainDaily: 850, phaseLabel: "Montée en puissance Janvier (850/domaine/jour)" };
    }
    return { perDomainDaily: 1250, phaseLabel: "Pleine cadence Hiver (1 250/domaine/jour)" };
}

export async function isCloudAutopilotEnabled(): Promise<boolean> {
    const frBrand = await prisma.aiSalesBrand.findUnique({
        where: { slug: "gainable-fr" },
        select: { toneRules: true },
    });
    const rules = (frBrand?.toneRules as Record<string, any>) || {};
    if (typeof rules.cloudProgramAutopilot === "boolean") {
        return rules.cloudProgramAutopilot;
    }
    return true;
}

const PROTECTED_PRIMARY_DOMAINS = new Set([
    "gainable.fr",
    "www.gainable.fr",
    "gainable.ma",
    "www.gainable.ma",
    "ductedexpert.com",
    "www.ductedexpert.com",
]);

let cachedDomains: { domains: string[]; fetchedAt: number } | null = null;

export async function getVerifiedOutreachDomains(): Promise<string[]> {
    const outreachKey = process.env.RESEND_OUTREACH_API_KEY;
    if (!outreachKey) return [];

    const now = Date.now();
    if (cachedDomains && now - cachedDomains.fetchedAt < 90_000) {
        return cachedDomains.domains;
    }

    try {
        const res = await fetch("https://api.resend.com/domains", {
            headers: { Authorization: `Bearer ${outreachKey}` },
            signal: AbortSignal.timeout(4500),
        });
        if (!res.ok) return cachedDomains?.domains || [];
        const json = await res.json();
        const verified = (json?.data || [])
            .filter(
                (d: any) =>
                    d?.status === "verified" &&
                    typeof d?.name === "string" &&
                    !PROTECTED_PRIMARY_DOMAINS.has(d.name.toLowerCase())
            )
            .map((d: any) => String(d.name).toLowerCase());

        cachedDomains = { domains: verified, fetchedAt: now };
        return verified;
    } catch {
        return cachedDomains?.domains || [];
    }
}

export async function getOutreachResendStatus() {
    const isolatedAccount = Boolean(process.env.RESEND_OUTREACH_API_KEY);
    const verifiedDomains = await getVerifiedOutreachDomains();
    return {
        isolatedAccount,
        verifiedDomains,
        webhookProtected: Boolean(process.env.RESEND_OUTREACH_WEBHOOK_SECRET),
        recommendedSafeDailyCap: Math.max(30, verifiedDomains.length * 60),
    };
}

export async function pickRotatingOutreachSender(params: {
    brandSlug: string;
    brandFromName: string;
    fallbackFromEmail: string;
    defaultReplyTo: string;
    countryCode: string;
    rotationIndex: number;
}): Promise<{ fromHeader: string; fromEmail: string; replyTo: string; domainUsed: string }> {
    const verifiedDomains = await getVerifiedOutreachDomains();

    if (verifiedDomains.length === 0) {
        return {
            fromHeader: `${params.brandFromName} <${params.fallbackFromEmail}>`,
            fromEmail: params.fallbackFromEmail,
            replyTo: params.defaultReplyTo,
            domainUsed: params.fallbackFromEmail.split("@")[1] || "default",
        };
    }

    const isDuctedBrand = params.brandSlug === "ductedexpert";
    const ductedDomains = verifiedDomains.filter((d) => d.includes("ducted"));
    const gainableDomains = verifiedDomains.filter((d) => d.includes("gainable"));

    let candidateDomains = isDuctedBrand
        ? ductedDomains.length > 0
            ? ductedDomains
            : verifiedDomains
        : gainableDomains.length > 0
          ? gainableDomains
          : verifiedDomains;

    // Country-affinity bonus while still rotating when multiple domains exist
    const idx = Math.abs(params.rotationIndex);
    const chosenDomain = candidateDomains[idx % candidateDomains.length];

    const prefixes = isDuctedBrand
        ? ["partners", "network", "contact", "team"]
        : ["contact", "reseau", "partenaires", "equipe"];

    const chosenPrefix = prefixes[Math.floor(idx / candidateDomains.length) % prefixes.length];
    const fromEmail = `${chosenPrefix}@${chosenDomain}`;

    const replyTo = isDuctedBrand
        ? params.defaultReplyTo || "contact@ductedexpert.com"
        : params.defaultReplyTo || "contact@gainable.fr";

    return {
        fromHeader: `${params.brandFromName} <${fromEmail}>`,
        fromEmail,
        replyTo,
        domainUsed: chosenDomain,
    };
}

export function getOutreachResendClient(): Resend {
    const apiKey = process.env.RESEND_OUTREACH_API_KEY || process.env.RESEND_API_KEY;
    if (!apiKey) {
        throw new Error("Aucune clé RESEND_OUTREACH_API_KEY ou RESEND_API_KEY configurée.");
    }
    return new Resend(apiKey);
}
