import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { insertDeliveryEvent } from "@/lib/email-tracking-db";

export const dynamic = "force-dynamic";

function verifySvixSignature(rawBody: string, headers: Headers, secret: string): boolean {
    const svixId = headers.get("svix-id");
    const svixTimestamp = headers.get("svix-timestamp");
    const svixSignature = headers.get("svix-signature");
    if (!svixId || !svixTimestamp || !svixSignature) return false;

    const tsNum = Number(svixTimestamp);
    if (!Number.isFinite(tsNum) || Math.abs(Date.now() / 1000 - tsNum) > 300) {
        return false;
    }

    const base64Secret = secret.startsWith("whsec_") ? secret.slice(6) : secret;
    const keyBytes = Buffer.from(base64Secret, "base64");
    const signedContent = `${svixId}.${svixTimestamp}.${rawBody}`;
    const expectedSig = crypto.createHmac("sha256", keyBytes).update(signedContent).digest("base64");

    const signatures = svixSignature.split(" ").map((part) => part.replace(/^v1,/, "").trim());
    return signatures.some((sig) => {
        try {
            const a = Buffer.from(sig);
            const b = Buffer.from(expectedSig);
            return a.length === b.length && crypto.timingSafeEqual(a, b);
        } catch {
            return false;
        }
    });
}

export async function POST(req: Request) {
    const rawBody = await req.text();
    const webhookSecret = process.env.RESEND_OUTREACH_WEBHOOK_SECRET;

    if (!webhookSecret) {
        return NextResponse.json({ error: "Webhook secret non configuré" }, { status: 503 });
    }

    if (!verifySvixSignature(rawBody, req.headers, webhookSecret)) {
        return NextResponse.json({ error: "Signature Svix invalide" }, { status: 401 });
    }

    let payload: any;
    try {
        payload = JSON.parse(rawBody);
    } catch {
        return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
    }

    const eventType: string = payload?.type || "";
    const rawFrom: string = String(payload?.data?.from || "");
    const senderDomainMatch = rawFrom.match(/@([a-zA-Z0-9.-]+)/);
    const senderDomain = senderDomainMatch ? senderDomainMatch[1].toLowerCase() : null;
    const subjectLine: string = String(payload?.data?.subject || "");
    const toList: string[] = Array.isArray(payload?.data?.to)
        ? payload.data.to
        : typeof payload?.data?.to === "string"
          ? [payload.data.to]
          : [];

    // Log every delivery / bounce / complaint / delay event in Supabase for the Full Tracking Center
    for (const rawEmail of toList) {
        const cleanEmail = String(rawEmail || "").trim().toLowerCase();
        if (cleanEmail && cleanEmail.includes("@")) {
            await insertDeliveryEvent({
                eventType,
                recipientEmail: cleanEmail,
                senderDomain,
                subject: subjectLine,
            });
        }
    }

    if (eventType === "email.bounced" || eventType === "email.complained") {
        const reason =
            eventType === "email.complained" ? "PLAINTE_SPAM_AUTO_RESEND" : "REBOND_BOUNCE_AUTO_RESEND";

        for (const rawEmail of toList) {
            const cleanEmail = String(rawEmail || "").trim().toLowerCase();
            if (!cleanEmail || !cleanEmail.includes("@")) continue;

            // 1. Add to permanent global suppression list
            const existingSup = await prisma.aiSalesSuppressionEntry.findFirst({
                where: { email: cleanEmail },
            });
            if (!existingSup) {
                await prisma.aiSalesSuppressionEntry.create({
                    data: {
                        email: cleanEmail,
                        reason,
                    },
                });
            }

            // 2. Flag company as doNotContact + emailVerified=false on bounce
            const companies = await prisma.aiSalesCompany.findMany({
                where: { email: { equals: cleanEmail, mode: "insensitive" } },
                select: { id: true },
            });

            if (companies.length > 0) {
                const companyIds = companies.map((c) => c.id);
                await prisma.aiSalesCompany.updateMany({
                    where: { id: { in: companyIds } },
                    data: {
                        doNotContact: true,
                        ...(eventType === "email.bounced" ? { emailVerified: false } : {}),
                    },
                });

                await prisma.aiSalesProspect.updateMany({
                    where: { companyId: { in: companyIds } },
                    data: {
                        stage: "EXCLUDED",
                        nextFollowupAt: null,
                    },
                });
            }
        }
    }

    return NextResponse.json({ received: true, type: eventType });
}
