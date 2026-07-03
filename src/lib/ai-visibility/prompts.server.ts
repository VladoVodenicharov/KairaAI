/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "zod";
import { runAIText } from "../ai-runner.server";

const PromptListSchema = z.object({
  prompts: z.array(z.object({
    prompt: z.string().min(8),
    intent_category: z.string().optional().default("general"),
  })).min(6).max(20),
});

export type GeneratedPrompt = { prompt: string; intent_category: string };

function extractJSON(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]+?)\s*```/i);
  const candidate = fenced ? fenced[1] : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model did not return JSON");
  return JSON.parse(candidate.slice(start, end + 1));
}

export async function generateBuyerIntentPrompts(business: any): Promise<GeneratedPrompt[]> {
  const brand = business?.name ?? "the brand";
  const industry = business?.industry ?? "(unspecified)";
  const products = business?.products_services ?? business?.products ?? "(unspecified)";
  const audience = business?.target_audience ?? "(unspecified)";
  const country = business?.country ?? business?.priority_markets?.[0] ?? "(unspecified)";
  const competitors = Array.isArray(business?.competitors) ? business.competitors.join(", ")
    : Array.isArray(business?.competitor_profiles) ? business.competitor_profiles.map((c: any) => c?.name).filter(Boolean).join(", ")
    : "(none listed)";

  const system = `You generate REALISTIC buyer-intent search prompts that a person would type into ChatGPT, Gemini, Claude, or Perplexity when researching products in this category.
Rules:
- The prompts are what a CUSTOMER would ask — never include the brand name unless asking "is X legit".
- Cover a mix of: category discovery ("best X for Y"), competitor alternatives, problem-solving, comparison, local/market specific, and one direct brand-reputation query.
- Be specific. Include audience traits, use-cases, geography, and the current year (2026) where natural.
- Return ONLY a JSON object: { "prompts": [{"prompt": "...", "intent_category": "discovery|comparison|alternative|problem|brand_reputation|local"}] }
- 12 prompts total. No markdown, no commentary.`;

  const prompt = `Brand: ${brand}
Industry: ${industry}
Products/services: ${products}
Target audience: ${audience}
Primary market/country: ${country}
Known competitors: ${competitors}

Generate the 12 prompts now.`;

  const { text } = await runAIText({
    jobName: "aiVisibilityPrompts",
    system,
    prompt,
    temperature: 0.6,
    maxOutputTokens: 1800,
  });

  const parsed = PromptListSchema.parse(extractJSON(text));
  return parsed.prompts.map((p) => ({ prompt: p.prompt, intent_category: p.intent_category ?? "general" }));
}