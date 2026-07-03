/* eslint-disable @typescript-eslint/no-explicit-any */
import { runAIText } from "../ai-runner.server";
import { aggregateScore, classifyResponse, confidenceFor, scoreEngine, type EngineScore } from "./detector";
import { generateBuyerIntentPrompts } from "./prompts.server";
import { availableEngines, probe, type EngineId } from "./probes.server";

const CONCURRENCY = 3;

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, idx: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function competitorsFromBusiness(business: any): string[] {
  const a = Array.isArray(business?.competitors) ? business.competitors : [];
  const b = Array.isArray(business?.competitor_profiles)
    ? business.competitor_profiles.map((c: any) => c?.name).filter(Boolean)
    : [];
  return Array.from(new Set([...a, ...b])).filter(Boolean);
}

/**
 * Run the full AI Visibility probe pipeline for a business.
 * Writes a run row, prompts, per-engine responses, and updates ai_visibility.
 */
export async function runAIVisibilityProbe(
  supabase: any,
  userId: string,
  businessId: string,
  options: { auditId?: string | null } = {},
): Promise<{ runId: string }> {
  const engines = availableEngines();

  const { data: runRow, error: runErr } = await supabase
    .from("ai_visibility_runs")
    .insert({
      business_id: businessId,
      user_id: userId,
      status: "running",
      audit_id: options.auditId ?? null,
      engines_requested: engines,
    })
    .select("id")
    .single();
  if (runErr) throw new Error(runErr.message);
  const runId = runRow.id as string;

  try {
    const { data: business, error: bErr } = await supabase
      .from("businesses").select("*").eq("id", businessId).maybeSingle();
    if (bErr) throw new Error(bErr.message);
    if (!business) throw new Error("Business not found");

    if (engines.length === 0) {
      await supabase.from("ai_visibility_runs").update({
        status: "failed",
        error: "No engine API keys configured (OPENAI_API_KEY, ANTHROPIC_API_KEY, PERPLEXITY_API_KEY, GEMINI_API_KEY).",
        finished_at: new Date().toISOString(),
      }).eq("id", runId);
      throw new Error("No AI engine API keys are configured.");
    }

    const prompts = await generateBuyerIntentPrompts(business);
    const promptRows = prompts.map((p, i) => ({
      run_id: runId,
      business_id: businessId,
      prompt: p.prompt,
      intent_category: p.intent_category,
      position: i,
    }));
    const { data: insertedPrompts, error: pErr } = await supabase
      .from("ai_visibility_prompts").insert(promptRows).select("id,prompt,intent_category,position");
    if (pErr) throw new Error(pErr.message);

    const competitors = competitorsFromBusiness(business);
    const brandName = business.name ?? "";
    const brandDomain = business.website ?? null;

    const engineScores: EngineScore[] = [];
    const completed: EngineId[] = [];

    for (const engine of engines) {
      const detResults = await mapLimit(insertedPrompts as any[], CONCURRENCY, async (row: any) => {
        try {
          const r = await probe(engine, row.prompt);
          const det = classifyResponse({
            answer: r.answer,
            citations: r.citations,
            brandName,
            brandDomain,
            competitors,
          });
          await supabase.from("ai_visibility_responses").insert({
            run_id: runId,
            prompt_id: row.id,
            business_id: businessId,
            engine,
            classification: det.classification,
            raw_answer: r.answer?.slice(0, 8000) ?? "",
            citations: r.citations,
            competitors_found: det.competitorsFound,
            latency_ms: r.latencyMs,
          });
          return det;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          await supabase.from("ai_visibility_responses").insert({
            run_id: runId,
            prompt_id: row.id,
            business_id: businessId,
            engine,
            error: msg.slice(0, 500),
          });
          return null;
        }
      });
      const ok = detResults.filter(Boolean) as any[];
      if (ok.length > 0) {
        engineScores.push(scoreEngine(engine, ok));
        completed.push(engine);
      }
    }

    const overall = aggregateScore(engineScores);
    const confidence = confidenceFor(completed.length);

    // Build summary + priorities from the actual results
    const { summary, priorities } = await synthesizeNarrative({
      brandName,
      engineScores,
      sampleResponses: await loadSampleResponses(supabase, runId),
    });

    const now = new Date();
    const next = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Upsert ai_visibility row for this business
    const { data: existing } = await supabase
      .from("ai_visibility").select("id").eq("business_id", businessId).maybeSingle();
    const payload = {
      business_id: businessId,
      score: overall,
      summary,
      priorities,
      last_run_id: runId,
      engine_scores: Object.fromEntries(engineScores.map((e) => [e.engine, e])),
      confidence,
      last_probed_at: now.toISOString(),
      next_refresh_at: next.toISOString(),
      data_source: "real_probe",
    };
    if (existing?.id) {
      await supabase.from("ai_visibility").update(payload).eq("id", existing.id);
    } else {
      await supabase.from("ai_visibility").insert(payload);
    }

    await supabase.from("ai_visibility_runs").update({
      status: "ready",
      engines_completed: completed,
      score: overall,
      confidence,
      finished_at: now.toISOString(),
    }).eq("id", runId);

    return { runId };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    await supabase.from("ai_visibility_runs").update({
      status: "failed",
      error: msg.slice(0, 1000),
      finished_at: new Date().toISOString(),
    }).eq("id", runId);
    throw error;
  }
}

async function loadSampleResponses(supabase: any, runId: string) {
  const { data } = await supabase
    .from("ai_visibility_responses")
    .select("engine,classification,raw_answer,citations")
    .eq("run_id", runId)
    .limit(40);
  return data ?? [];
}

async function synthesizeNarrative(args: {
  brandName: string;
  engineScores: EngineScore[];
  sampleResponses: any[];
}): Promise<{ summary: string; priorities: Array<{ title: string; description: string }> }> {
  const breakdown = args.engineScores.map((e) =>
    `- ${e.engine}: score ${e.score}/100 (citations ${(e.citationRate * 100).toFixed(0)}%, recommended ${(e.recommendationRate * 100).toFixed(0)}%, mentioned ${(e.mentionRate * 100).toFixed(0)}%)`
  ).join("\n") || "(no engines probed)";

  const samples = args.sampleResponses.slice(0, 12).map((r, i) =>
    `#${i + 1} [${r.engine} → ${r.classification}] ${(r.raw_answer ?? "").slice(0, 280)}`
  ).join("\n");

  const system = `You write a plain-English AI Visibility summary based on REAL probe results.
Rules: no hype, no invented metrics, ground every statement in the breakdown and samples.
Return ONLY JSON: { "summary": "1-3 sentence plain-language summary", "priorities": [{"title":"...","description":"..."}, ...] }
Priorities: 4–6 items, each actionable and tied to the weakest engines or missing citation patterns.`;

  const prompt = `Brand: ${args.brandName}
Per-engine breakdown:
${breakdown}

Sample responses (truncated):
${samples || "(none)"}
`;

  try {
    const { text } = await runAIText({
      jobName: "aiVisibilityNarrative",
      system,
      prompt,
      temperature: 0.3,
      maxOutputTokens: 1400,
    });
    const fenced = text.match(/```(?:json)?\s*([\s\S]+?)\s*```/i);
    const candidate = fenced ? fenced[1] : text;
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return {
      summary: String(parsed.summary ?? "").slice(0, 600),
      priorities: Array.isArray(parsed.priorities)
        ? parsed.priorities.slice(0, 6).map((p: any) => ({
            title: String(p.title ?? "").slice(0, 120),
            description: String(p.description ?? "").slice(0, 400),
          }))
        : [],
    };
  } catch {
    return {
      summary: `Probed ${args.engineScores.length} AI assistant(s). See per-engine breakdown for detail.`,
      priorities: [],
    };
  }
}