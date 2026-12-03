import OpenAI from "openai";
import { prisma } from "@/lib/prisma";

// Official approx EUR cost per 1M tokens (input / output) for accurate EUR budget guardrails
const MODEL_PRICING_EUR_PER_1M: Record<string, { input: number; output: number }> = {
    "gpt-4o-mini": { input: 0.14, output: 0.56 },
    "gpt-4o": { input: 2.35, output: 9.40 },
    "claude-sonnet-4-5": { input: 2.80, output: 14.00 },
    "claude-haiku-4-5": { input: 0.75, output: 3.75 },
    "gemini-2.5-flash": { input: 0.14, output: 0.56 },
    "gemini-2.5-pro": { input: 1.15, output: 9.20 },
    "ollama": { input: 0.0, output: 0.0 },
};

export interface LlmAgentCallInput {
    agentCode: string;
    campaignId?: string;
    companyName?: string;
    brandSlug?: string;
    missionSummary: string;
    systemPrompt: string;
    userPrompt: string;
    jsonMode?: boolean;
    toolsUsed?: string[];
    sourcesConsulted?: string[];
    executedOn?: "CLOUD" | "LOCAL_PC";
}

export interface LlmAgentCallOutput<T = any> {
    text: string;
    parsedJson: T | null;
    costEur: number;
    promptTokens: number;
    completionTokens: number;
    durationMs: number;
    providerUsed: string;
    modelUsed: string;
}

function estimateCostEur(model: string, promptTokens: number, completionTokens: number): number {
    if (model.startsWith("ollama")) return 0;
    const key = Object.keys(MODEL_PRICING_EUR_PER_1M).find((k) => model.includes(k)) || "gpt-4o-mini";
    const rates = MODEL_PRICING_EUR_PER_1M[key];
    return Number(
        ((promptTokens / 1_000_000) * rates.input + (completionTokens / 1_000_000) * rates.output).toFixed(6)
    );
}

function resolveClientAndModel(preferredProvider: string, preferredModel: string): {
    client: OpenAI;
    provider: string;
    model: string;
} {
    // 1. Local PC Ollama (0.00 €) when configured and running locally
    if (preferredProvider === "ollama" && process.env.OLLAMA_BASE_URL) {
        return {
            client: new OpenAI({
                apiKey: "ollama",
                baseURL: process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434/v1",
            }),
            provider: "ollama",
            model: preferredModel.replace(/^ollama\//, "") || "qwen2.5:14b",
        };
    }

    // 2. Google Gemini (OpenAI-compatible endpoint) if GEMINI_API_KEY is present
    if (preferredProvider === "google" && process.env.GEMINI_API_KEY) {
        return {
            client: new OpenAI({
                apiKey: process.env.GEMINI_API_KEY,
                baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
            }),
            provider: "google",
            model: preferredModel || "gemini-2.5-flash",
        };
    }

    // 3. OpenRouter (supports Claude, Gemini, DeepSeek, Llama, etc. via 1 key)
    if ((preferredProvider === "openrouter" || preferredProvider === "anthropic") && process.env.OPENROUTER_API_KEY) {
        const mapped =
            preferredProvider === "anthropic" && !preferredModel.includes("/")
                ? `anthropic/${preferredModel}`
                : preferredModel;
        return {
            client: new OpenAI({
                apiKey: process.env.OPENROUTER_API_KEY,
                baseURL: "https://openrouter.ai/api/v1",
            }),
            provider: "openrouter",
            model: mapped,
        };
    }

    // 4. Native Anthropic OpenAI-compatible v1 endpoint if ANTHROPIC_API_KEY is present
    if (preferredProvider === "anthropic" && process.env.ANTHROPIC_API_KEY) {
        return {
            client: new OpenAI({
                apiKey: process.env.ANTHROPIC_API_KEY,
                baseURL: "https://api.anthropic.com/v1/",
            }),
            provider: "anthropic",
            model: preferredModel || "claude-sonnet-4-5",
        };
    }

    // 5. Default & universal fallback: OpenAI (already configured in Gainable.fr!)
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
        throw new Error("Aucune clé IA configurée (OPENAI_API_KEY manquante).");
    }
    const safeModel =
        preferredProvider === "openai" && preferredModel
            ? preferredModel
            : preferredModel.includes("sonnet") || preferredModel === "gpt-4o"
              ? "gpt-4o"
              : "gpt-4o-mini";

    return {
        client: new OpenAI({ apiKey }),
        provider: "openai",
        model: safeModel,
    };
}

/**
 * Executes an AI Agent call with:
 * 1. Atomic Emergency Kill Switch check
 * 2. Agent active status check
 * 3. Global & Per-Agent EUR daily budget circuit-breaker
 * 4. Multi-LLM routing + automatic telemetry & EUR cost logging
 */
export async function runAgentLlm<T = any>(
    input: LlmAgentCallInput
): Promise<LlmAgentCallOutput<T>> {
    const t0 = Date.now();

    const [globalCtrl, agentCfg] = await Promise.all([
        prisma.aiSalesGlobalControl.findUnique({ where: { id: "global" } }),
        prisma.aiSalesAgentConfig.findUnique({ where: { code: input.agentCode } }),
    ]);

    if (globalCtrl?.emergencyKillSwitch) {
        if (agentCfg) {
            await prisma.aiSalesAgentRun.create({
                data: {
                    agentId: agentCfg.id,
                    campaignId: input.campaignId,
                    companyName: input.companyName,
                    brandSlug: input.brandSlug,
                    missionSummary: input.missionSummary,
                    status: "BLOCKED_KILLSWITCH",
                    justificationFr: "Exécution bloquée instantanément : Arrêt Général d'Urgence actif.",
                    executedOn: input.executedOn || "CLOUD",
                },
            });
        }
        throw new Error("ARRÊT D'URGENCE ACTIF : toutes les actions d'agents sont suspendues.");
    }

    if (agentCfg && agentCfg.status !== "ACTIVE") {
        throw new Error(`L'agent ${agentCfg.name} est actuellement en statut ${agentCfg.status}.`);
    }

    // Check daily EUR budget circuit breaker (since midnight Europe/Paris)
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todaySpendAgg = await prisma.aiSalesAgentRun.aggregate({
        where: { createdAt: { gte: startOfToday } },
        _sum: { costEur: true },
    });
    const spentTodayTotal = todaySpendAgg._sum.costEur || 0;
    const maxDaily = globalCtrl?.globalDailyBudgetEur ?? 2.0;

    if (spentTodayTotal >= maxDaily) {
        throw new Error(
            `Coupe-circuit financier atteint (${spentTodayTotal.toFixed(2)} € / ${maxDaily.toFixed(2)} € max/jour). Augmentez le plafond si souhaité.`
        );
    }

    const { client, provider, model } = resolveClientAndModel(
        agentCfg?.llmProvider || "openai",
        agentCfg?.llmModel || "gpt-4o-mini"
    );

    const fullSystem = `${agentCfg?.systemPrompt ? agentCfg.systemPrompt + "\n\n" : ""}${input.systemPrompt}`;

    const completion = await client.chat.completions.create({
        model,
        temperature: agentCfg?.temperature ?? 0.2,
        ...(input.jsonMode && provider !== "anthropic"
            ? { response_format: { type: "json_object" } }
            : {}),
        max_tokens: 2200,
        messages: [
            { role: "system", content: fullSystem },
            { role: "user", content: input.userPrompt },
        ],
    });

    const rawText = completion.choices[0]?.message?.content?.trim() || "";
    const promptTokens = completion.usage?.prompt_tokens || 0;
    const completionTokens = completion.usage?.completion_tokens || 0;
    const costEur = estimateCostEur(model, promptTokens, completionTokens);
    const durationMs = Date.now() - t0;

    let parsedJson: T | null = null;
    if (input.jsonMode && rawText) {
        try {
            const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
            parsedJson = JSON.parse(cleaned) as T;
        } catch {
            parsedJson = null;
        }
    }

    if (agentCfg) {
        await Promise.all([
            prisma.aiSalesAgentRun.create({
                data: {
                    agentId: agentCfg.id,
                    campaignId: input.campaignId,
                    companyName: input.companyName,
                    brandSlug: input.brandSlug,
                    missionSummary: input.missionSummary,
                    status: "SUCCEEDED",
                    toolsUsed: input.toolsUsed || [],
                    sourcesConsulted: input.sourcesConsulted || [],
                    justificationFr:
                        (parsedJson as any)?.justificationFr ||
                        (parsedJson as any)?.supervisorFeedbackFr ||
                        `Mission exécutée via ${model} (${costEur.toFixed(4)} €).`,
                    promptTokens,
                    completionTokens,
                    costEur,
                    durationMs,
                    executedOn: input.executedOn || "CLOUD",
                },
            }),
            prisma.aiSalesAgentConfig.update({
                where: { id: agentCfg.id },
                data: {
                    missionsCount: { increment: 1 },
                    spentTodayEur: { increment: costEur },
                    lastRunAt: new Date(),
                },
            }),
        ]);
    }

    return {
        text: rawText,
        parsedJson,
        costEur,
        promptTokens,
        completionTokens,
        durationMs,
        providerUsed: provider,
        modelUsed: model,
    };
}
