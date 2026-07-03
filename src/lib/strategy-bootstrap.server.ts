/* eslint-disable @typescript-eslint/no-explicit-any */
// Server-only helpers shared by completeOnboarding and regenerateStrategy.
// Wraps the strategy engine + a small AI visibility generator so app.functions
// stays free of the heavy strategy logic.

import { inferContentFormat, inferTaskKind, resolveContentFormat } from "./content-formats";

// ---------------- shared utils ----------------
const TASK_KINDS = ["content", "implementation", "research"] as const;
const CATEGORIES = ["strategy", "authority", "ai_visibility", "content", "trust"] as const;
const DEFAULT_THEMES = ["Foundation", "Growth", "Scale", "Optimization"];

type TaskKind = (typeof TASK_KINDS)[number];
type Category = (typeof CATEGORIES)[number];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asStr = (v: unknown, fb = "") => (typeof v === "string" && v.trim() ? v.trim() : fb);
const asStrArr = (v: unknown): string[] =>
  asArr(v)
    .map((x) => (typeof x === "string" ? x.trim() : isRecord(x) ? asStr(x.title ?? x.label ?? x.name ?? x.value, "") : ""))
    .filter(Boolean);
function clampInt(v: unknown, min: number, max: number, fb: number): number {
  const n = typeof v === "number" ? v : Number.parseInt(String(v ?? "").replace(/[^0-9-]/g, ""), 10);
  if (!Number.isFinite(n)) return fb;
  return Math.min(max, Math.max(min, Math.round(n)));
}
function normalizeCategory(v: unknown): Category {
  const slug = String(v ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "_");
  if ((CATEGORIES as readonly string[]).includes(slug)) return slug as Category;
  if (slug.includes("visibility") || slug.includes("seo")) return "ai_visibility";
  if (slug.includes("authority") || slug.includes("pr") || slug.includes("backlink")) return "authority";
  if (slug.includes("content") || slug.includes("blog")) return "content";
  if (slug.includes("trust") || slug.includes("review")) return "trust";
  return "strategy";
}
function normalizeKind(v: unknown, title: string, desc: string): TaskKind {
  const slug = String(v ?? "").toLowerCase().trim();
  if ((TASK_KINDS as readonly string[]).includes(slug)) return slug as TaskKind;
  return inferTaskKind(title, desc);
}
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

function toISO(d: Date) { return d.toISOString().slice(0, 10); }
function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function effortToDays(effort: string | null | undefined) {
  const e = (effort ?? "").toLowerCase();
  if (e.includes("week")) return 10;
  if (e.includes("month")) return 21;
  if (e.includes("day")) return 7;
  if (e.includes("hour")) return 3;
  return 3;
}
function quarterWindow(quarter: number, idx: number, total: number, effort: string | null | undefined) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const qStart = addDays(today, (quarter - 1) * 90);
  const stride = total > 0 ? Math.max(3, Math.floor(85 / total)) : 7;
  const start = addDays(qStart, idx * stride);
  const due = addDays(start, Math.max(effortToDays(effort), 2));
  return { start_date: toISO(start), due_date: toISO(due) };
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
    maxOutputTokens: opts.maxOutputTokens ?? 14000,
    maxRetries: 1,
  });
  return extractJSON(text);
}

type BusinessRow = any;

function businessContextBlock(b: BusinessRow) {
  const f: Array<[string, string | null | undefined]> = [
    ["Business", b.name],
    ["Website", b.website ?? ""],
    ["Business type", b.business_type],
    ["Industry", b.industry],
    ["Country", b.country],
    ["Products / services", b.products_services],
    ["Target audience", b.target_audience],
    ["Brand positioning", b.brand_positioning],
    ["Primary goals", (b.goals ?? []).join(", ")],
    ["Existing channels", (b.channels ?? []).join(", ")],
    ["Marketing budget", b.budget],
    ["Team size", b.team_size],
    ["Marketing maturity", b.marketing_maturity],
    ["Website quality (self-rated)", b.website_quality],
    ["SEO maturity", b.seo_maturity],
    ["AI search opportunities the owner sees", b.ai_search_opportunities],
    ["Existing content footprint", b.existing_content],
    ["Current challenges", (b.current_challenges ?? []).join("; ")],
    ["Competitors", (b.competitors ?? []).join(", ")],
  ];
  return f.filter(([, v]) => v && String(v).trim()).map(([k, v]) => `${k}: ${v}`).join("\n");
}

// ---------------- normalization ----------------
type StrategyTask = {
  title: string; description: string; why: string; impact: number; effort: string;
  category: Category; checklist: string[]; task_kind: TaskKind;
  content_format: string | null; channel: string; difficulty: string; estimated_time: string;
};
type StrategyInitiative = { title: string; description: string; tasks: StrategyTask[] };
type StrategyObjective = { title: string; outcome: string; quarter: number; initiatives: StrategyInitiative[] };
type StrategyPillar = {
  name: string; why_it_matters: string; current_maturity: number; priority: number;
  expected_impact: string; objectives: StrategyObjective[];
};
type StrategyQuarter = {
  quarter: number; theme: string; narrative: string; expected_outcomes: string[];
  key_initiatives: string[]; success_metrics: string[]; estimated_impact: string;
};
type StrategyPayload = {
  goal_headline: string; goal_metric: string; strategy_summary: string;
  current_stage: string; estimated_timeline: string;
  pillars: StrategyPillar[]; quarters: StrategyQuarter[];
};

function fallbackStrategy(b: BusinessRow): StrategyPayload {
  const industry = b.industry || "your category";
  const mkTask = (title: string, why: string, kind: TaskKind, effort: string, impact: number): StrategyTask => ({
    title, description: title, why, impact, effort,
    category: kind === "content" ? "content" : kind === "research" ? "ai_visibility" : "strategy",
    checklist: ["Define scope", "Draft", "Review", "Ship"],
    task_kind: kind, content_format: kind === "content" ? "blog_post" : null,
    channel: kind === "content" ? "Website" : kind === "research" ? "Research" : "Implementation",
    difficulty: "Medium", estimated_time: effort,
  });
  return {
    goal_headline: `${b.name}: grow ${industry} revenue`,
    goal_metric: "Sustainable growth over the next 12 months",
    strategy_summary: `Build a citable, trusted presence in ${industry} so ${b.name} becomes the default choice across search and AI assistants.`,
    current_stage: "Foundation",
    estimated_timeline: "12 months",
    pillars: [
      { name: "Foundation & Technical SEO", why_it_matters: "Without a healthy site, nothing else compounds.", current_maturity: 2, priority: 5, expected_impact: "Lifts all downstream channels.", objectives: [
        { title: "Fix highest-impact technical gaps", outcome: "Clean, indexable site.", quarter: 1, initiatives: [
          { title: "Site & metadata audit", description: "Find and fix the most-cited SEO issues.", tasks: [
            mkTask("Audit titles, descriptions and headings", "AI assistants need clear signals.", "research", "2 hours", 5),
            mkTask("Add product / article schema", "Structured data improves citation.", "implementation", "Half day", 4),
          ] },
        ] },
      ] },
      { name: "Content & AI Visibility", why_it_matters: "Citable content compounds.", current_maturity: 1, priority: 5, expected_impact: "Recurring AI + organic traffic.", objectives: [
        { title: "Become topically authoritative", outcome: "Pillar buying guide + FAQs.", quarter: 2, initiatives: [
          { title: "Pillar buying guide", description: "One in-depth, citable guide.", tasks: [
            mkTask(`Write the ${industry} buying guide`, "Definitive guides are the most cited.", "content", "1 day", 5),
          ] },
        ] },
      ] },
      { name: "Authority & PR", why_it_matters: "Third-party trust accelerates everything.", current_maturity: 1, priority: 4, expected_impact: "Brand mentions and backlinks.", objectives: [
        { title: "Land first credibility wins", outcome: "3 podcast or press features.", quarter: 3, initiatives: [
          { title: "Podcast outreach", description: "Targeted, personal outreach.", tasks: [
            mkTask("Build a 30-podcast target list", "Focused list is step one.", "research", "2 hours", 4),
          ] },
        ] },
      ] },
      { name: "Conversion & Retention", why_it_matters: "Traffic only matters if it converts.", current_maturity: 2, priority: 4, expected_impact: "Higher revenue per visitor.", objectives: [
        { title: "Lift checkout conversion", outcome: "Measurable CR uplift.", quarter: 4, initiatives: [
          { title: "PDP + checkout polish", description: "Tighten the conversion path.", tasks: [
            mkTask("Rewrite the top product page promise", "First-screen clarity drives CR.", "content", "1 hour", 5),
          ] },
        ] },
      ] },
    ],
    quarters: DEFAULT_THEMES.map((theme, i) => ({
      quarter: i + 1, theme, narrative: `${theme} phase for ${b.name}.`,
      expected_outcomes: [], key_initiatives: [], success_metrics: [], estimated_impact: "",
    })),
  };
}

function normalizeStrategy(raw: unknown, b: BusinessRow): StrategyPayload {
  if (!isRecord(raw)) return fallbackStrategy(b);
  const pillars = asArr(raw.pillars).map((p, pi) => {
    const pr = isRecord(p) ? p : {};
    const objectives = asArr(pr.objectives).map((o) => {
      const or = isRecord(o) ? o : {};
      const initiatives = asArr(or.initiatives).map((ini) => {
        const ir = isRecord(ini) ? ini : {};
        const tasks = asArr(ir.tasks).map((t) => {
          const tr = isRecord(t) ? t : {};
          const title = asStr(tr.title ?? tr.name, "Untitled task");
          const description = asStr(tr.description ?? tr.summary, title);
          const kind = normalizeKind(tr.task_kind ?? tr.kind, title, description);
          const cf = kind === "content"
            ? (asStr(tr.content_format ?? tr.format, "") || inferContentFormat(title, description))
            : null;
          const channel = asStr(tr.channel, kind === "content" ? resolveContentFormat(cf).channel : kind === "research" ? "Research" : "Implementation");
          return {
            title, description,
            why: asStr(tr.why ?? tr.reason, "Supports this initiative."),
            impact: clampInt(tr.impact, 1, 5, 3),
            effort: asStr(tr.effort ?? tr.time, "2 hours"),
            category: normalizeCategory(tr.category),
            checklist: asStrArr(tr.checklist ?? tr.steps).slice(0, 7),
            task_kind: kind,
            content_format: cf,
            channel,
            difficulty: asStr(tr.difficulty, "Medium"),
            estimated_time: asStr(tr.estimated_time, asStr(tr.effort, "2 hours")),
          } as StrategyTask;
        });
        return {
          title: asStr(ir.title ?? ir.name, "Initiative"),
          description: asStr(ir.description ?? ir.summary, ""),
          tasks,
        } as StrategyInitiative;
      });
      return {
        title: asStr(or.title ?? or.name, "Objective"),
        outcome: asStr(or.outcome ?? or.result, ""),
        quarter: clampInt(or.quarter, 1, 4, ((pi) % 4) + 1),
        initiatives,
      } as StrategyObjective;
    });
    return {
      name: asStr(pr.name ?? pr.title, `Pillar ${pi + 1}`),
      why_it_matters: asStr(pr.why_it_matters ?? pr.why, ""),
      current_maturity: clampInt(pr.current_maturity ?? pr.maturity, 1, 5, 2),
      priority: clampInt(pr.priority, 1, 5, 3),
      expected_impact: asStr(pr.expected_impact ?? pr.impact, ""),
      objectives,
    } as StrategyPillar;
  });

  const quartersFromAI = asArr(raw.quarters).map((q) => {
    const qr = isRecord(q) ? q : {};
    const qn = clampInt(qr.quarter ?? qr.q, 1, 4, 1);
    return {
      quarter: qn,
      theme: asStr(qr.theme ?? qr.name, DEFAULT_THEMES[qn - 1]),
      narrative: asStr(qr.narrative ?? qr.description, ""),
      expected_outcomes: asStrArr(qr.expected_outcomes ?? qr.outcomes),
      key_initiatives: asStrArr(qr.key_initiatives ?? qr.initiatives),
      success_metrics: asStrArr(qr.success_metrics ?? qr.metrics),
      estimated_impact: asStr(qr.estimated_impact ?? qr.impact, ""),
    } as StrategyQuarter;
  });
  const quarters = [1, 2, 3, 4].map((q) => quartersFromAI.find((x) => x.quarter === q) ?? {
    quarter: q, theme: DEFAULT_THEMES[q - 1], narrative: "",
    expected_outcomes: [], key_initiatives: [], success_metrics: [], estimated_impact: "",
  });

  if (pillars.length === 0) return fallbackStrategy(b);

  return {
    goal_headline: asStr(raw.goal_headline ?? raw.goal, `${b.name}: marketing growth strategy`),
    goal_metric: asStr(raw.goal_metric ?? raw.metric, ""),
    strategy_summary: asStr(raw.strategy_summary ?? raw.summary, fallbackStrategy(b).strategy_summary),
    current_stage: asStr(raw.current_stage ?? raw.stage, "Foundation"),
    estimated_timeline: asStr(raw.estimated_timeline ?? raw.timeline, "12 months"),
    pillars, quarters,
  };
}

async function generateStrategyPayload(b: BusinessRow, auditBlock: string | null): Promise<StrategyPayload> {
  const system = `You are a senior ecommerce growth strategist with 15+ years advising DTC brands. You design 12-month marketing strategies that become the brand's roadmap — never random task lists.

Your output is the BRAIN of the platform. Tasks always come from a strategic pillar; never invent isolated tasks.

Rules:
- Tailor everything to the specific business profile. No generic boilerplate.
- Recommend 4-6 strategic Pillars (e.g. Technical SEO, Content & AI Visibility, Authority & PR, Email & Retention, Conversion Optimization, Social Authority, Partnerships). Pick what fits THIS business.
- Each pillar has 1-3 Objectives. Each objective belongs to a quarter (1-4). Each objective has 1-3 Initiatives. Each initiative has 2-5 concrete Tasks.
- Quarter themes default to Foundation / Growth / Scale / Optimization but you MAY rename them when better.
- Classify every task: "content" (produces marketing asset), "implementation" (technical/setup change), or "research" (discovery work).
- For content tasks set content_format (blog_post, linkedin_post, instagram_caption, email_newsletter, buying_guide, comparison_page, faq_page, landing_page, product_page, case_study, press_release, tiktok_script, youtube_short, etc.) and channel.
- Be concrete, store-specific, and reflect real ecommerce playbooks (SEO, GEO/AI search, PR, podcasts, influencers, reviews, comparisons).
- Tone: confident, practical, calm. No fluff.`;
  const prompt = `Design a complete 12-month marketing strategy for this business.

${businessContextBlock(b)}
${auditBlock ? `\n${auditBlock}\n` : ""}
Return ONE JSON object:
{
  "goal_headline": "...", "goal_metric": "...", "strategy_summary": "...",
  "current_stage": "Foundation|Growing|Scaling|Optimizing", "estimated_timeline": "12 months",
  "pillars": [{ "name": "...", "why_it_matters": "...", "current_maturity": 1, "priority": 5, "expected_impact": "...",
    "objectives": [{ "title": "...", "outcome": "...", "quarter": 1,
      "initiatives": [{ "title": "...", "description": "...",
        "tasks": [{ "title": "...", "description": "...", "why": "...", "impact": 5, "effort": "1 hour",
          "category": "strategy|authority|ai_visibility|content|trust", "checklist": ["..."],
          "task_kind": "content|implementation|research", "content_format": "blog_post or null",
          "channel": "Website|Email|LinkedIn|Implementation|Research", "difficulty": "Easy|Medium|Hard", "estimated_time": "1 hour"
        }]
      }]
    }]
  }],
  "quarters": [{ "quarter": 1, "theme": "Foundation", "narrative": "...", "expected_outcomes": ["..."],
    "key_initiatives": ["..."], "success_metrics": ["..."], "estimated_impact": "..." }]
}

Distribute objectives across all 4 quarters. Return ONLY valid JSON, no markdown.`;
  try {
    const raw = await callGemini({ system, prompt, maxOutputTokens: 14000, temperature: 0.45 });
    return normalizeStrategy(raw, b);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const low = msg.toLowerCase();
    if (low.includes("credit") || low.includes("402")) throw new Error("Lovable AI credits are exhausted. Add credits, then regenerate.");
    if (low.includes("rate limit") || low.includes("429")) throw new Error("Lovable AI is rate limited. Try again shortly.");
    console.warn("Strategy AI failed, falling back:", msg);
    return fallbackStrategy(b);
  }
}

// ---------------- persistence ----------------
async function clearActive(supabase: any, business_id: string) {
  // Clear orchestration artefacts that hang off the old strategy.
  await supabase.from("publishing_plan_items").delete().eq("business_id", business_id);
  await supabase.from("mission_suggestions").delete().eq("business_id", business_id);
  await supabase.from("campaigns").delete().eq("business_id", business_id);
  await supabase.from("tasks").update({ initiative_id: null, pillar_id: null }).eq("business_id", business_id).eq("status", "completed");
  await supabase.from("tasks").delete().eq("business_id", business_id).eq("status", "active");
  await supabase.from("strategies").delete().eq("business_id", business_id);
  await supabase.from("strategy_items").delete().eq("business_id", business_id);
  // Marketing Channel Strategy (channels cascade via FK)
  await supabase.from("marketing_channel_strategies").delete().eq("business_id", business_id);
}

async function persist(supabase: any, business: BusinessRow, payload: StrategyPayload, auditId: string | null) {
  await supabase.from("strategies").update({ is_active: false }).eq("business_id", business.id);
  const { data: strategy, error: sErr } = await supabase.from("strategies").insert({
    business_id: business.id,
    goal_headline: payload.goal_headline,
    goal_metric: payload.goal_metric,
    strategy_summary: payload.strategy_summary,
    current_stage: payload.current_stage,
    estimated_timeline: payload.estimated_timeline,
    is_active: true,
    audit_id: auditId,
  }).select().single();
  if (sErr || !strategy) throw new Error(sErr?.message ?? "Failed to create strategy");

  const quarterRows = payload.quarters.map((q, i) => ({
    strategy_id: strategy.id, business_id: business.id,
    quarter: q.quarter, theme: q.theme, narrative: q.narrative,
    expected_outcomes: q.expected_outcomes, key_initiatives: q.key_initiatives,
    success_metrics: q.success_metrics, estimated_impact: q.estimated_impact, order: i,
  }));
  if (quarterRows.length) await supabase.from("strategy_quarters").insert(quarterRows);

  const allTasks: Array<{ row: Record<string, unknown>; pillarPriority: number }> = [];

  for (let pi = 0; pi < payload.pillars.length; pi++) {
    const p = payload.pillars[pi];
    const { data: pillar } = await supabase.from("strategy_pillars").insert({
      strategy_id: strategy.id, business_id: business.id,
      name: p.name, why_it_matters: p.why_it_matters,
      current_maturity: p.current_maturity, priority: p.priority,
      expected_impact: p.expected_impact, order: pi,
    }).select().single();
    if (!pillar) continue;

    for (let oi = 0; oi < p.objectives.length; oi++) {
      const o = p.objectives[oi];
      const { data: objective } = await supabase.from("strategy_objectives").insert({
        pillar_id: pillar.id, business_id: business.id,
        quarter: o.quarter, title: o.title, outcome: o.outcome, order: oi,
      }).select().single();
      if (!objective) continue;

      for (let ii = 0; ii < o.initiatives.length; ii++) {
        const ini = o.initiatives[ii];
        const { data: initiative } = await supabase.from("strategy_initiatives").insert({
          objective_id: objective.id, business_id: business.id,
          title: ini.title, description: ini.description, order: ii,
        }).select().single();
        if (!initiative) continue;

        for (const t of ini.tasks) {
          allTasks.push({
            pillarPriority: p.priority,
            row: {
              business_id: business.id,
              title: t.title, description: t.description, why: t.why,
              impact: t.impact, effort: t.effort, category: t.category,
              checklist: t.checklist.map((label) => ({ label, done: false })),
              resource_type: null,
              task_kind: t.task_kind, content_format: t.content_format,
              channel: t.channel, difficulty: t.difficulty, estimated_time: t.estimated_time,
              initiative_id: initiative.id, pillar_id: pillar.id, quarter: o.quarter,
            },
          });
        }
      }
    }
  }

  const byQuarter = new Map<number, typeof allTasks>();
  for (const t of allTasks) {
    const q = Number(t.row.quarter) || 1;
    if (!byQuarter.has(q)) byQuarter.set(q, []);
    byQuarter.get(q)!.push(t);
  }
  const finalRows: Record<string, unknown>[] = [];
  for (const [q, group] of byQuarter) {
    group.sort((a, b) => (Number(b.row.impact) - Number(a.row.impact)) || (b.pillarPriority - a.pillarPriority));
    group.forEach((t, idx) => {
      const w = quarterWindow(q, idx, group.length, t.row.effort as string);
      finalRows.push({ ...t.row, start_date: w.start_date, due_date: w.due_date, priority: 100 - idx });
    });
  }
  if (finalRows.length) await supabase.from("tasks").insert(finalRows);
  return strategy.id as string;
}

export async function buildStrategyForBusiness(supabase: any, business: BusinessRow) {
  const { loadLatestAuditContext } = await import("./audit.server");
  const auditCtx = await loadLatestAuditContext(supabase, business.id);
  const payload = await generateStrategyPayload(business, auditCtx?.promptBlock ?? null);
  await clearActive(supabase, business.id);
  const strategyId = await persist(supabase, business, payload, auditCtx?.auditId ?? null);
  // Build the Marketing Channel Strategy BEFORE seeding campaigns so campaigns
  // can be aligned with high-priority channels.
  try {
    const { buildChannelStrategyForBusiness } = await import("./channel-strategy.server");
    await buildChannelStrategyForBusiness(supabase, business, strategyId);
  } catch (e) {
    console.warn("buildChannelStrategyForBusiness failed:", e instanceof Error ? e.message : e);
  }
  try {
    const { seedCampaignsForInitiatives } = await import("./workflow-engine.server");
    await seedCampaignsForInitiatives(supabase, business, strategyId);
  } catch (e) {
    console.warn("seedCampaignsForInitiatives failed:", e instanceof Error ? e.message : e);
  }
  // Attach AI Strategy Advisor explanations to pillars / objectives / initiatives / tasks.
  // Runs after campaigns so campaigns can inherit initiative advisors.
  try {
    const { attachAdvisorToActiveStrategy } = await import("./advisor.server");
    await attachAdvisorToActiveStrategy(supabase, business, strategyId);
  } catch (e) {
    console.warn("attachAdvisorToActiveStrategy failed:", e instanceof Error ? e.message : e);
  }
  // After advisors exist on initiatives, propagate to campaigns lacking one.
  try {
    const { inheritCampaignAdvisor } = await import("./advisor.server");
    const { data: camps } = await supabase
      .from("campaigns")
      .select("id,title,initiative_id,advisor")
      .eq("business_id", business.id)
      .is("advisor", null);
    for (const c of camps ?? []) {
      await inheritCampaignAdvisor(supabase, business, c);
    }
  } catch (e) {
    console.warn("campaign advisor inheritance failed:", e instanceof Error ? e.message : e);
  }
  return strategyId;
}

// ---------------- AI visibility (small standalone generator) ----------------
export async function buildAiVisibilityForBusiness(supabase: any, business: BusinessRow) {
  const { loadLatestAuditContext } = await import("./audit.server");
  const auditCtx = await loadLatestAuditContext(supabase, business.id);
  const system = `You are an expert in Generative Engine Optimization (GEO) and AI Search visibility. You produce concise, founder-friendly assessments.`;
  const prompt = `Assess this ecommerce business' likely visibility inside AI assistants (ChatGPT, Perplexity, Google AI Overviews, Gemini, Claude) and return JSON.

${businessContextBlock(business)}
${auditCtx?.promptBlock ? `\n${auditCtx.promptBlock}\n` : ""}
Return ONLY JSON:
{
  "score": 0-100 integer estimate of current AI visibility,
  "summary": "2-3 sentence plain-English assessment",
  "priorities": [ { "title": "Short fix", "description": "1-2 sentences" } ]  // 3-5 priorities
}`;
  let payload: { score: number; summary: string; priorities: Array<{ title: string; description: string }> };
  try {
    const raw = await callGemini({ system, prompt, maxOutputTokens: 2000, temperature: 0.4 });
    const r = isRecord(raw) ? raw : {};
    payload = {
      score: clampInt(r.score, 0, 100, 25),
      summary: asStr(r.summary, `${business.name} has limited measurable AI visibility today — improving schema, FAQs and citable content will compound quickly.`),
      priorities: asArr(r.priorities).slice(0, 5).map((p) => {
        const pr = isRecord(p) ? p : {};
        return { title: asStr(pr.title ?? pr.name, "Improve AI visibility"), description: asStr(pr.description ?? pr.detail, "") };
      }),
    };
    if (!payload.priorities.length) payload.priorities = [
      { title: "Add FAQ schema to top pages", description: "AI assistants prefer answer-style content with structured data." },
      { title: "Publish a citable buying guide", description: "Definitive guides are quoted by ChatGPT and Perplexity." },
      { title: "Earn 3 third-party mentions", description: "AI models trust entities that show up across sources." },
    ];
  } catch {
    payload = {
      score: 20,
      summary: `${business.name} has limited measurable AI visibility today. Improving schema, FAQs and citable content will compound quickly.`,
      priorities: [
        { title: "Add FAQ schema to top pages", description: "AI assistants prefer answer-style content with structured data." },
        { title: "Publish a citable buying guide", description: "Definitive guides are quoted by ChatGPT and Perplexity." },
        { title: "Earn 3 third-party mentions", description: "AI models trust entities that show up across sources." },
      ],
    };
  }
  await supabase.from("ai_visibility").upsert({
    business_id: business.id,
    score: payload.score, summary: payload.summary, priorities: payload.priorities,
    updated_at: new Date().toISOString(),
    last_generated_at: new Date().toISOString(),
    audit_id: auditCtx?.auditId ?? null,
  }, { onConflict: "business_id" });
}