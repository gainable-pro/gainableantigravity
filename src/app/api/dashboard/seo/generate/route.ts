
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import OpenAI from "openai";

import { getJwtSecret } from "@/lib/jwt-secret";
import { checkRateLimit } from "@/lib/rate-limit";

// HELPER: Verify User
async function getUserIdFromToken() {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;
    if (!token) return null;
    try {
        const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };
        return decoded.userId;
    } catch (error) {
        return null;
    }
}

export async function POST(req: Request) {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const limit = checkRateLimit(req, "openai-seo-gen", 20, 60 * 60 * 1000);
    if (!limit.allowed) {
        return NextResponse.json(
            { message: "Limite horaire de génération SEO atteinte. Réessayez plus tard." },
            { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
        );
    }

    if (!process.env.OPENAI_API_KEY) {
        return NextResponse.json({ message: "Configuration serveur manquante" }, { status: 500 });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    try {
        // Fetch full expert profile for context
        const expert = await prisma.expert.findUnique({
            where: { user_id: userId },
            include: {
                technologies: true,
                interventions_clim: true,
            }
        });

        if (!expert) return NextResponse.json({ message: "Expert not found" }, { status: 404 });

        // Construct Prompt
        const systemPrompt = `You are an SEO expert specialized in HVAC (Chauffage, Ventilation, Climatisation).
Your goal is to write a highly optimized Meta Title and Meta Description for a French HVAC company listed on 'Gainable.fr'.
Constraints:
- Language: French
- Tone: Professional, reassuring, expert.
- Highlighting: "Entreprise Vérifiée", "Expert Gainable", Local Presence.
- Meta Title Max Length: 60 characters (strict).
- Meta Description Max Length: 160 characters (strict).
- Format: Return JSON only { "metaTitle": "...", "metaDesc": "..." }`;

        const userPrompt = `Company Name: ${expert.nom_entreprise}
City: ${expert.ville} (${expert.code_postal})
Description provided: ${expert.description || "N/A"}
Technologies: ${expert.technologies.map(t => t.value).join(', ')}
Interventions: ${expert.interventions_clim.map(t => t.value).join(', ')}

Please generate an optimized Meta Title and Meta Description.
Focus on "Climatisation Réversible", "Gainable", and the city.
Mention "Vérifié Gainable.fr" in the description if possible within limits.`;

        try {
            const completion = await openai.chat.completions.create({
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                model: "gpt-4o-mini",
                response_format: { type: "json_object" },
            });

            const result = JSON.parse(completion.choices[0].message.content || "{}");

            if (!result.metaTitle || !result.metaDesc) {
                throw new Error("Invalid AI response format");
            }

            return NextResponse.json({
                message: "SEO Generated",
                data: result
            });
        } catch (openAiErr: any) {
            console.warn("[AI SEO Gen] OpenAI fallback triggered:", openAiErr?.status || openAiErr?.message);
            const isDiag = expert.expert_type === "diagnostics_dpe";
            const isBet = expert.expert_type === "bureau_detude";
            const roleLabel = isDiag
                ? "Diagnostic Immobilier & DPE"
                : isBet
                  ? "Bureau d'Études Thermiques CVC"
                  : "Climatisation Gainable & PAC";
            const fallbackTitle = `${expert.nom_entreprise} — ${roleLabel} à ${expert.ville}`.slice(0, 60);
            const fallbackDesc = `${expert.nom_entreprise}, expert vérifié Gainable.fr à ${expert.ville} (${expert.code_postal || ""}) : ${roleLabel}. Contact et devis en direct, 0% commission.`.slice(0, 158);

            return NextResponse.json({
                message: "SEO Generated",
                data: {
                    metaTitle: fallbackTitle,
                    metaDesc: fallbackDesc,
                },
            });
        }

    } catch (error: any) {
        console.error("AI SEO Gen Error:", error);
        return NextResponse.json(
            { message: "Génération SEO momentanément indisponible. Réessayez dans un instant." },
            { status: 500 }
        );
    }
}
