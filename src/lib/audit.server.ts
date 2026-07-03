/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Business Audit engine — server-only.
 *
 * Generates a comprehensive audit row using Gemini Flash via the shared
 * `ai-runner` and persists it. Designed for the modular Executive
 * Dashboard. Inputs are gathered from existing tables; nothing is
 * fabricated — missing fields surface as `data_available=false` on the
 * affected category.
 */
import { z } from "zod";
import { runAIText } from "./ai-runner.server";
import { requireActiveBusiness } from "./business.server";

export const AUDIT_CATEGORIES = [
  { key: "brand", label: "Brand" },
  { key: "website", label: "Website" },
  { key: "seo", label: "SEO" },
  { key: "ai_visibility", label: "AI Visibility" },
  { key: "content", label: "Content" },
  { key: "social_media", label: "Social Media" },
  { key: "conversion", label: "Conversion" },
  { key: "trust_authority", label: "Trust & Authority" },
  { key: "customer_journey", label: "Customer Journey" },
  { key: "marketing_foundation", label: "Marketing Foundation" },
] as const;

const CategorySchema = z.object({
  key: z.string(),
  label: z.string(),
  score: z.number(),
  status: z.string(),
  priority: z.string(),
  explanation: z.string(),
  impact_if_improved: z.string(),
  data_available: z.boolean(),
});

const StrengthSchema = z.object({
  id: z.string(),
  title: z.string(),
  why: z.string(),
  impact: z.string(),
});

const OpportunitySchema = z.object({
  id: z.string(),
  title: z.string(),
  category_key: z.string(),
  impact: z.string(),
  effort: z.string(),
  time_to_results: z.string(),
  difficulty: z.string(),
  first_action: z.string(),
  priority: z.number(),
});

const PriorityActionSchema = z.object({
  title: z.string(),
  rationale: z.string().optional().default(""),
  opportunity_id: z.string().nullable().optional().default(null),
});

const GrowthPointSchema = z.object({
  month_offset: z.number(),
  projected_score: z.number(),
  label: z.string(),
});

const NextStepSchema = z.object({
  label: z.string(),
  route: z.string(),
  reason: z.string(),
});

export const AuditPayloadSchema = z.object({
  overall_score: z.number(),
  growth_potential_score: z.number(),
  confidence: z.enum(["low", "medium", "high"]),
  summary: z.string(),
  categories: z.array(CategorySchema),
  strengths: z.array(StrengthSchema),
  opportunities: z.array(OpportunitySchema),
  priority_actions: z.array(PriorityActionSchema),
  growth_projection: z.array(GrowthPointSchema),
  recommended_next_step: NextStepSchema,
});

export type AuditPayload = z.infer<typeof AuditPayloadSchema>;

/**
 * Minimal audit snapshot used as additional context by every downstream
 * AI generator (strategy, channel strategy, AI visibility, campaigns,
 * missions). Returns `null` when no ready audit exists yet — generators
 * fall back to their existing behaviour.
 */
export type LatestAuditContext = {
  auditId: string;
  generatedAt: string;
  promptBlock: string;
};

export async function loadLatestAuditContext(
  supabase: any,
  businessId: string,
): Promise<LatestAuditContext | null> {
  const { data: audit } = await supabase
    .from("business_audits")
    .select("id,generated_at,overall_score,summary,categories,opportunities,priority_actions")
    .eq("business_id", businessId)
    .eq("status", "ready")
    .order("generated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!audit?.id) return null;

  const cats = Array.isArray(audit.categories) ? audit.categories : [];
  const weakest = [...cats]
    .filter((c: any) => c?.data_available !== false)
    .sort((a: any, b: any) => (Number(a?.score ?? 50) - Number(b?.score ?? 50)))
    .slice(0, 4)
    .map((c: any) => `${c.label ?? c.key} (${c.score ?? "?"} / 100 — ${c.status ?? ""})`);
  const opps = (Array.isArray(audit.opportunities) ? audit.opportunities : [])
    .slice(0, 5)
    .map((o: any) => `- ${o.title} [impact ${o.impact ?? "?"} · effort ${o.effort ?? "?"}]: ${o.first_action ?? ""}`);
  const actions = (Array.isArray(audit.priority_actions) ? audit.priority_actions : [])
    .slice(0, 3)
    .map((a: any) => `- ${a.title}: ${a.rationale ?? ""}`);

  const promptBlock = `LATEST BUSINESS AUDIT (use as the source of truth — tailor recommendations to address these findings):
Overall score: ${audit.overall_score ?? "?"} / 100
Summary: ${audit.summary ?? "(none)"}
Weakest categories:
${weakest.map((w) => `- ${w}`).join("\n") || "- (none flagged)"}
Top opportunities:
${opps.join("\n") || "- (none)"}
Priority actions:
${actions.join("\n") || "- (none)"}`;

  return {
    auditId: audit.id as string,
    generatedAt: audit.generated_at as string,
    promptBlock,
  };
}

function extractJSON(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]+?)\s*```/i);
  const candidate = fenced ? fenced[1] : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model did not return a JSON object");
  return JSON.parse(candidate.slice(start, end + 1));
}

type Inputs = {
  business: any;
  aiVisibility: any | null;
  strategy: any | null;
  pillars: any[];
  channelStrategy: any | null;
  campaignsCount: number;
  activeMissionsCount: number;
  completedMissionsCount: number;
};

async function gatherInputs(supabase: any, businessId: string): Promise<Inputs> {
  const [{ data: business }, { data: aiVisibility }, { data: strategy }, { data: channelStrategy }] =
    await Promise.all([
      supabase.from("businesses").select("*").eq("id", businessId).maybeSingle(),
      supabase.from("ai_visibility").select("*").eq("business_id", businessId).maybeSingle(),
      supabase
        .from("strategies")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("marketing_channel_strategies")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  let pillars: any[] = [];
  if (strategy?.id) {
    const { data } = await supabase
      .from("strategy_pillars")
      .select("title,description,priority")
      .eq("strategy_id", strategy.id);
    pillars = data ?? [];
  }

  const [{ count: campaignsCount }, { count: activeMissionsCount }, { count: completedMissionsCount }] =
    await Promise.all([
      supabase.from("campaigns").select("id", { count: "exact", head: true }).eq("business_id", businessId),
      supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("business_id", businessId)
        .eq("status", "active"),
      supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("business_id", businessId)
        .eq("status", "completed"),
    ]);

  return {
    business,
    aiVisibility: aiVisibility ?? null,
    strategy: strategy ?? null,
    pillars,
    channelStrategy: channelStrategy ?? null,
    campaignsCount: campaignsCount ?? 0,
    activeMissionsCount: activeMissionsCount ?? 0,
    completedMissionsCount: completedMissionsCount ?? 0,
  };
}

function buildPrompt(inputs: Inputs): { system: string; prompt: string } {
  const b = inputs.business ?? {};
  const categoriesList = AUDIT_CATEGORIES.map((c) => `- ${c.key} ("${c.label}")`).join("\n");

  const system = `You are a senior fractional CMO conducting a Business Audit for an ecommerce/DTC brand.

You will produce a structured JSON audit only — no prose, no preamble, no markdown fences.

RULES:
- Be specific and grounded. Use ONLY the inputs provided.
- If a category's data is missing or thin, set data_available=false, score=null becomes score=0, and write explanation="Not enough data — complete the business profile to evaluate." Never invent metrics, traffic numbers, channel performance, or customer counts.
- Scores are 0–100. Status is one of: "Strong", "Healthy", "Needs Attention", "At Risk".
- Priority is one of: "Low", "Medium", "High", "Critical".
- Impact, Effort, Difficulty are one of: "Low", "Medium", "High".
- time_to_results uses short labels like "2 weeks", "1 month", "3 months".
- Opportunities priority is an integer 1 (highest) – 10.
- Provide exactly ${AUDIT_CATEGORIES.length} category entries matching these keys, in this order:
${categoriesList}
- 3–5 strengths, 4–8 opportunities, exactly 3 priority_actions, 6 growth_projection points (month_offset 0..6).
- summary is at most 3 short sentences, plain prose.
- recommended_next_step.route MUST be one of: "/strategy", "/campaigns", "/tasks", "/ai-visibility".

Return one JSON object that matches the schema. No commentary.`;

  const prompt = `BUSINESS PROFILE
Name: ${b.name ?? "(unknown)"}
Website: ${b.website ?? "(none)"}
Industry: ${b.industry ?? "(unknown)"}
Country: ${b.country ?? "(unknown)"}
Business type: ${b.business_type ?? "(unspecified)"}
Products/services: ${b.products_services ?? "(unspecified)"}
Target audience: ${b.target_audience ?? "(unspecified)"}
Brand positioning: ${b.brand_positioning ?? "(unspecified)"}
Goals: ${(b.goals ?? []).join(", ") || "(none)"}
Channels in use: ${(b.channels ?? []).join(", ") || "(none reported)"}
Budget: ${b.budget ?? "(unspecified)"}
Team size: ${b.team_size ?? "(unspecified)"}
Marketing maturity: ${b.marketing_maturity ?? "(unspecified)"}
Website quality (self-reported): ${b.website_quality ?? "(unspecified)"}
SEO maturity (self-reported): ${b.seo_maturity ?? "(unspecified)"}
Existing content: ${b.existing_content ?? "(unspecified)"}
Current challenges: ${(b.current_challenges ?? []).join(", ") || "(none reported)"}
Competitors: ${(b.competitors ?? []).join(", ") || "(none reported)"}
AI search opportunities: ${b.ai_search_opportunities ?? "(unspecified)"}

AI VISIBILITY SIGNALS
${inputs.aiVisibility
      ? `Score: ${inputs.aiVisibility.score ?? "?"} / 100
Summary: ${inputs.aiVisibility.summary ?? "(none)"}`
      : "No AI visibility data yet."}

STRATEGY SIGNALS
${inputs.strategy
      ? `Active strategy present with ${inputs.pillars.length} pillars: ${inputs.pillars
          .map((p: any) => p.title)
          .join("; ") || "(none)"}`
      : "No strategy generated yet."}

CHANNEL STRATEGY: ${inputs.channelStrategy ? "Present." : "Not generated yet."}

EXECUTION SIGNALS
- Active missions: ${inputs.activeMissionsCount}
- Completed missions: ${inputs.completedMissionsCount}
- Campaigns: ${inputs.campaignsCount}

OUTPUT: a single JSON object with these top-level fields:
overall_score (int 0–100), growth_potential_score (int 0–100),
confidence ("low"|"medium"|"high"), summary (string, ≤3 sentences),
categories (array of ${AUDIT_CATEGORIES.length} objects with keys: key, label, score, status, priority, explanation, impact_if_improved, data_available),
strengths (array of 3–5 objects: id, title, why, impact),
opportunities (array of 4–8 objects: id, title, category_key, impact, effort, time_to_results, difficulty, first_action, priority),
priority_actions (array of exactly 3 objects: title, rationale, opportunity_id),
growth_projection (array of 6 objects: month_offset 1..6, projected_score 0..100, label),
recommended_next_step ({ label, route, reason }).`;

  return { system, prompt };
}

/**
 * Generate and persist a new audit for the given business.
 * Writes a `business_audit_runs` row throughout; on success, inserts a
 * fresh `business_audits` row with the next monotonic version.
 */
export async function generateBusinessAudit(
  supabase: any,
  userId: string,
  businessId: string,
): Promise<{ runId: string; auditId: string }> {
  const business = await requireActiveBusiness(supabase, userId);
  if (business.id !== businessId) {
    throw new Error("Business mismatch for audit generation");
  }

  const { data: runRow, error: runError } = await supabase
    .from("business_audit_runs")
    .insert({ business_id: businessId, status: "generating" })
    .select("id")
    .single();
  if (runError) throw new Error(runError.message);
  const runId = runRow.id as string;

  try {
    const inputs = await gatherInputs(supabase, businessId);
    const { system, prompt } = buildPrompt(inputs);

    const { text } = await runAIText({
      jobName: "generateBusinessAudit",
      system,
      prompt,
      temperature: 0.35,
      maxOutputTokens: 7000,
      throwOnTruncation: true,
    });

    const json = extractJSON(text);
    const parsed = AuditPayloadSchema.parse(json);

    const { data: latest } = await supabase
      .from("business_audits")
      .select("version")
      .eq("business_id", businessId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextVersion = (latest?.version ?? 0) + 1;

    const { data: audit, error: auditError } = await supabase
      .from("business_audits")
      .insert({
        business_id: businessId,
        user_id: userId,
        status: "ready",
        version: nextVersion,
        overall_score: clamp(parsed.overall_score, 0, 100),
        growth_potential_score: clamp(parsed.growth_potential_score, 0, 100),
        confidence: parsed.confidence,
        summary: parsed.summary,
        categories: parsed.categories,
        strengths: parsed.strengths,
        opportunities: parsed.opportunities,
        priority_actions: parsed.priority_actions,
        growth_projection: parsed.growth_projection,
        recommended_next_step: parsed.recommended_next_step,
        inputs_snapshot: {
          ai_visibility: inputs.aiVisibility ? { score: inputs.aiVisibility.score } : null,
          strategy_present: Boolean(inputs.strategy),
          pillar_count: inputs.pillars.length,
          channel_strategy_present: Boolean(inputs.channelStrategy),
          campaigns_count: inputs.campaignsCount,
          active_missions_count: inputs.activeMissionsCount,
          completed_missions_count: inputs.completedMissionsCount,
        },
      })
      .select("id")
      .single();
    if (auditError) throw new Error(auditError.message);

    await supabase
      .from("business_audit_runs")
      .update({ status: "ready", audit_id: audit.id, finished_at: new Date().toISOString() })
      .eq("id", runId);

    return { runId, auditId: audit.id as string };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await supabase
      .from("business_audit_runs")
      .update({ status: "failed", error: message.slice(0, 1000), finished_at: new Date().toISOString() })
      .eq("id", runId);
    throw error;
  }
}

function clamp(n: number, lo: number, hi: number): number {
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}