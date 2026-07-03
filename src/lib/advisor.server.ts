/* eslint-disable @typescript-eslint/no-explicit-any */
// Server-only AI Strategy Advisor generation.
// Batched generation for pillars / objectives / initiatives / tasks / campaigns / suggestions.
// Falls back gracefully so persistence is never blocked by AI failures.

import { normalizeAdvisor, fallbackAdvisor, type Advisor } from "./advisor.shared";

function extractJSON(raw: string): unknown {
  let s = raw.replace(/^```json\s*/im, "").replace(/^```\s*/im, "").replace(/```\s*$/im, "").trim();
  if (!s.startsWith("{") && !s.startsWith("[")) {
    const o = s.indexOf("{"); const a = s.indexOf("[");
    const isArr = a !== -1 && (o === -1 || a < o);
    const start = isArr ? a : o;
    const end = isArr ? s.lastIndexOf("]") : s.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("No JSON in AI response");
    s = s.slice(start, end + 1);
  }
  try { return JSON.parse(s); }
  catch { return JSON.parse(s.replace(/,\s*([}\]])/g, "$1")); }
}

async function callGemini(opts: { system: string; prompt: string; maxOutputTokens?: number; temperature?: number }) {
  const { generateText } = await import("ai");
  const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");
  const gateway = createLovableAiGatewayProvider(key);
  const { text } = await generateText({
    model: gateway("google/gemini-3-flash-preview"),
    system: opts.system,
    prompt: opts.prompt,
    temperature: opts.temperature ?? 0.4,
    maxOutputTokens: opts.maxOutputTokens ?? 8000,
    maxRetries: 1,
  });
  return extractJSON(text);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function businessSummary(b: any): string {
  const parts = [
    `Business: ${b?.name ?? "(unnamed)"}`,
    b?.industry ? `Industry: ${b.industry}` : "",
    b?.country ? `Country: ${b.country}` : "",
    b?.target_audience ? `Audience: ${b.target_audience}` : "",
    b?.brand_positioning ? `Positioning: ${b.brand_positioning}` : "",
    b?.business_type ? `Type: ${b.business_type}` : "",
    (b?.goals?.length ? `Goals: ${b.goals.join(", ")}` : ""),
    (b?.channels?.length ? `Channels in use: ${b.channels.join(", ")}` : ""),
    b?.marketing_maturity ? `Marketing maturity: ${b.marketing_maturity}` : "",
    b?.seo_maturity ? `SEO maturity: ${b.seo_maturity}` : "",
    b?.team_size ? `Team size: ${b.team_size}` : "",
    b?.budget ? `Budget: ${b.budget}` : "",
    (b?.competitors?.length ? `Competitors: ${b.competitors.join(", ")}` : ""),
    (b?.current_challenges?.length ? `Challenges: ${b.current_challenges.join("; ")}` : ""),
  ].filter(Boolean);
  return parts.join("\n");
}

const ADVISOR_SHAPE = `{
  "why_matters": "2-3 sentences. Reference business goals, industry, audience or maturity. No generic boilerplate.",
  "why_now": "1-2 sentences. Why this is the priority right now in their strategy.",
  "impact": { "revenue": 1-5, "traffic": 1-5, "authority": 1-5, "leads": 1-5, "trust": 1-5 },
  "time_to_results": "Immediate | 2–4 Weeks | 1–3 Months | 3–6 Months",
  "effort": "Low | Medium | High",
  "effort_reason": "1 sentence explaining the effort estimate.",
  "confidence": 0-100,
  "confidence_reason": "1 sentence explaining what drives the confidence number.",
  "alternatives": [{ "title": "Alternative approach", "why_not": "Why the recommended option was chosen over this." }],
  "skip_cost": "1-2 sentences on the opportunity cost of delaying this.",
  "ask_kaira": "3-5 sentences in the voice of a senior CMO explaining the full reasoning in plain business language."
}`;

const SYSTEM = `You are a senior Chief Marketing Officer at a top growth agency. Every recommendation you make is explained with the same rigour you would use in a board meeting: why it matters for THIS specific business, why now, expected business impact, alternatives, and the opportunity cost of skipping it. You write in calm, confident, plain business language — never marketing fluff, never hype.`;

// ---------------------------------------------------------------------------
// Batched generation: produce one Advisor per item by index.
// items: { id, title, context } — context can include scope (pillar/objective/etc) + parent info.
// ---------------------------------------------------------------------------
export type AdvisorBatchItem = {
  id: string;
  scope: "pillar" | "objective" | "initiative" | "task" | "campaign" | "suggestion";
  title: string;
  description?: string;
  why?: string;
  parent_path?: string; // e.g. "Pillar > Objective > Initiative"
};

export async function generateAdvisorBatch(
  business: any,
  items: AdvisorBatchItem[],
  opts: { temperature?: number } = {},
): Promise<Map<string, Advisor>> {
  const out = new Map<string, Advisor>();
  if (!items.length) return out;

  // Generate in chunks of 6 to keep prompts focused & token budgets safe.
  const CHUNK = 6;
  for (let i = 0; i < items.length; i += CHUNK) {
    const slice = items.slice(i, i + CHUNK);
    const itemsList = slice
      .map((it, idx) => {
        return [
          `--- ITEM ${idx + 1} (id: ${it.id}, type: ${it.scope}) ---`,
          `Title: ${it.title}`,
          it.parent_path ? `Strategic path: ${it.parent_path}` : "",
          it.description ? `Description: ${it.description}` : "",
          it.why ? `Why it matters (existing): ${it.why}` : "",
        ].filter(Boolean).join("\n");
      })
      .join("\n\n");

    const prompt = `You are advising this business as their CMO.

${businessSummary(business)}

For each ITEM below, produce a JSON object using EXACTLY this shape:
${ADVISOR_SHAPE}

Return a single JSON object: { "advisors": [ { "id": "<item id>", "advisor": {<shape>} }, ... ] } — one entry per ITEM, in the same order, using the exact item id provided.

ITEMS:
${itemsList}

Rules:
- Be specific to this business — reference industry, audience, goals, maturity or competitors where relevant.
- Vary confidence scores realistically (60-95).
- Provide 1-2 alternatives per item, never generic.
- Return ONLY valid JSON, no markdown.`;

    try {
      const raw = await callGemini({
        system: SYSTEM,
        prompt,
        temperature: opts.temperature ?? 0.45,
        maxOutputTokens: 7000,
      });
      const root = isRecord(raw) ? raw : {};
      const rows = Array.isArray((root as any).advisors)
        ? (root as any).advisors
        : Array.isArray((root as any).items) ? (root as any).items : [];
      rows.forEach((row: any, idx: number) => {
        const target = slice[idx];
        if (!target) return;
        const id = (isRecord(row) && typeof row.id === "string" && row.id) ? row.id : target.id;
        const advisorRaw = isRecord(row) ? (row.advisor ?? row) : row;
        out.set(id, normalizeAdvisor(advisorRaw, {
          why_matters: target.why ?? "",
        }));
      });
    } catch (err) {
      console.warn("Advisor batch AI failed, using fallback:", err instanceof Error ? err.message : err);
    }

    // Anything still missing → fallback
    for (const it of slice) {
      if (!out.has(it.id)) {
        out.set(it.id, fallbackAdvisor({ title: it.title, business, why: it.why }));
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Strategy-wide attach: after the strategy has been persisted, generate
// advisors for pillars, objectives, initiatives and tasks.
// ---------------------------------------------------------------------------
export async function attachAdvisorToActiveStrategy(supabase: any, business: any, strategyId: string) {
  const [{ data: pillars }, { data: objectives }, { data: initiatives }, { data: tasks }] = await Promise.all([
    supabase.from("strategy_pillars").select("id,name,why_it_matters,expected_impact,advisor").eq("strategy_id", strategyId),
    supabase.from("strategy_objectives").select("id,title,outcome,pillar_id,quarter,advisor").eq("business_id", business.id),
    supabase.from("strategy_initiatives").select("id,title,description,objective_id,advisor").eq("business_id", business.id),
    supabase.from("tasks").select("id,title,description,why,initiative_id,pillar_id,advisor").eq("business_id", business.id),
  ]);

  const pillarById = new Map((pillars ?? []).map((p: any) => [p.id, p]));
  const objectiveById = new Map((objectives ?? []).map((o: any) => [o.id, o]));
  const initiativeById = new Map((initiatives ?? []).map((i: any) => [i.id, i]));

  // PILLARS
  const pillarItems: AdvisorBatchItem[] = (pillars ?? [])
    .filter((p: any) => !p.advisor)
    .map((p: any) => ({
      id: p.id, scope: "pillar", title: p.name,
      description: p.expected_impact ?? "",
      why: p.why_it_matters ?? "",
    }));
  const pillarAdvisors = await generateAdvisorBatch(business, pillarItems);
  for (const [id, advisor] of pillarAdvisors) {
    await supabase.from("strategy_pillars").update({ advisor }).eq("id", id);
  }

  // OBJECTIVES (path includes pillar)
  const objectiveItems: AdvisorBatchItem[] = (objectives ?? [])
    .filter((o: any) => !o.advisor)
    .map((o: any) => {
      const p: any = pillarById.get(o.pillar_id);
      return {
        id: o.id, scope: "objective", title: o.title,
        description: o.outcome ?? "",
        parent_path: p?.name ? `${p.name} (Q${o.quarter ?? "?"})` : `Q${o.quarter ?? "?"}`,
      };
    });
  const objectiveAdvisors = await generateAdvisorBatch(business, objectiveItems);
  for (const [id, advisor] of objectiveAdvisors) {
    await supabase.from("strategy_objectives").update({ advisor }).eq("id", id);
  }

  // INITIATIVES
  const initiativeItems: AdvisorBatchItem[] = (initiatives ?? [])
    .filter((i: any) => !i.advisor)
    .map((i: any) => {
      const o: any = objectiveById.get(i.objective_id);
      const p: any = o ? pillarById.get(o.pillar_id) : null;
      const path = [p?.name, o?.title].filter(Boolean).join(" › ");
      return {
        id: i.id, scope: "initiative", title: i.title,
        description: i.description ?? "",
        parent_path: path,
      };
    });
  const initiativeAdvisors = await generateAdvisorBatch(business, initiativeItems);
  for (const [id, advisor] of initiativeAdvisors) {
    await supabase.from("strategy_initiatives").update({ advisor }).eq("id", id);
  }

  // TASKS
  const taskItems: AdvisorBatchItem[] = (tasks ?? [])
    .filter((t: any) => !t.advisor)
    .map((t: any) => {
      const ini: any = initiativeById.get(t.initiative_id);
      const o: any = ini ? objectiveById.get(ini.objective_id) : null;
      const p: any = o ? pillarById.get(o.pillar_id) : pillarById.get(t.pillar_id);
      const path = [p?.name, o?.title, ini?.title].filter(Boolean).join(" › ");
      return {
        id: t.id, scope: "task", title: t.title,
        description: t.description ?? "",
        why: t.why ?? "",
        parent_path: path,
      };
    });
  const taskAdvisors = await generateAdvisorBatch(business, taskItems);
  for (const [id, advisor] of taskAdvisors) {
    await supabase.from("tasks").update({ advisor }).eq("id", id);
  }
}

// ---------------------------------------------------------------------------
// Single-item ensure: generate (and persist) an advisor for any record on demand.
// ---------------------------------------------------------------------------
export async function ensureAdvisorForRecord(
  supabase: any,
  business: any,
  table: "strategy_pillars" | "strategy_objectives" | "strategy_initiatives" | "campaigns" | "tasks" | "mission_suggestions",
  record: any,
  scope: AdvisorBatchItem["scope"],
  parentPath?: string,
): Promise<Advisor> {
  if (record?.advisor && typeof record.advisor === "object") return record.advisor as Advisor;
  const title = record?.title ?? record?.name ?? "Recommendation";
  const map = await generateAdvisorBatch(business, [{
    id: record.id, scope, title,
    description: record?.description ?? record?.outcome ?? record?.goal ?? "",
    why: record?.why ?? record?.why_it_matters ?? "",
    parent_path: parentPath,
  }]);
  const advisor = map.get(record.id) ?? fallbackAdvisor({ title, business, why: record?.why });
  await supabase.from(table).update({ advisor }).eq("id", record.id);
  return advisor;
}

// ---------------------------------------------------------------------------
// Campaign advisor: when a campaign is seeded, inherit advisor from its initiative
// if available, otherwise generate a fresh one. Cheap + consistent.
// ---------------------------------------------------------------------------
export async function inheritCampaignAdvisor(
  supabase: any,
  business: any,
  campaign: any,
): Promise<Advisor | null> {
  if (campaign.advisor) return campaign.advisor as Advisor;
  let inherited: Advisor | null = null;
  if (campaign.initiative_id) {
    const { data: ini } = await supabase
      .from("strategy_initiatives")
      .select("advisor,title,description")
      .eq("id", campaign.initiative_id)
      .maybeSingle();
    if (ini?.advisor) inherited = ini.advisor as Advisor;
  }
  if (!inherited) {
    inherited = fallbackAdvisor({ title: campaign.title, business });
  }
  await supabase.from("campaigns").update({ advisor: inherited }).eq("id", campaign.id);
  return inherited;
}