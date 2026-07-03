/* eslint-disable @typescript-eslint/no-explicit-any */
// Server-only Marketing Channel Strategy engine.
// Analyses a business and produces a ranked, weighted set of recommended
// marketing channels with cadence, content types, and rationale.

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asStr = (v: unknown, fb = "") => (typeof v === "string" && v.trim() ? v.trim() : fb);
const asStrArr = (v: unknown): string[] =>
  asArr(v)
    .map((x) => (typeof x === "string" ? x.trim() : isRecord(x) ? asStr(x.name ?? x.title ?? x.label ?? x.value, "") : ""))
    .filter(Boolean);
function clampInt(v: unknown, min: number, max: number, fb: number): number {
  const n = typeof v === "number" ? v : Number.parseInt(String(v ?? "").replace(/[^0-9-]/g, ""), 10);
  if (!Number.isFinite(n)) return fb;
  return Math.min(max, Math.max(min, Math.round(n)));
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
    maxOutputTokens: opts.maxOutputTokens ?? 5000,
    maxRetries: 1,
  });
  return extractJSON(text);
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type MarketingChannelRow = {
  channel: string;            // canonical slug-ish name
  display_name: string;
  priority: number;           // 1-5 stars
  effort_pct: number;         // 0-100, sums to ~100 across active channels
  rationale: string;
  business_impact: string;
  impact_level: "Low" | "Medium" | "High";
  time_to_results: string;    // "1-3 months", etc.
  objective: string;
  status: "core" | "supporting" | "deprioritized";
  cadence: { frequency: string; unit: string; notes?: string };
  content_types: string[];
  order: number;
};

export type ChannelStrategyPayload = {
  summary: string;
  channels: MarketingChannelRow[];
};

// ---------------------------------------------------------------------------
// Normalisation
// ---------------------------------------------------------------------------
const CANONICAL_CHANNELS = [
  "Blog", "LinkedIn", "Instagram", "TikTok", "YouTube", "Facebook",
  "Email", "Newsletter", "Podcast", "PR", "SEO", "AI Search",
  "Paid Search", "Paid Social", "Pinterest", "Twitter / X", "Community",
  "Partnerships", "Events", "Affiliate", "Influencer", "Reddit",
];
function canonicalChannel(name: string): string {
  const n = name.trim();
  if (!n) return n;
  const lower = n.toLowerCase();
  const hit = CANONICAL_CHANNELS.find((c) => c.toLowerCase() === lower);
  return hit ?? n.replace(/\s+/g, " ").trim();
}
function normalizeStatus(v: unknown, priority: number): MarketingChannelRow["status"] {
  const s = asStr(v).toLowerCase();
  if (s === "core" || s === "supporting" || s === "deprioritized" || s === "deprioritised") {
    return s === "deprioritised" ? "deprioritized" : (s as MarketingChannelRow["status"]);
  }
  if (priority >= 4) return "core";
  if (priority >= 2) return "supporting";
  return "deprioritized";
}
function normalizeImpactLevel(v: unknown, priority: number): MarketingChannelRow["impact_level"] {
  const s = asStr(v).toLowerCase();
  if (s.startsWith("h")) return "High";
  if (s.startsWith("m")) return "Medium";
  if (s.startsWith("l")) return "Low";
  return priority >= 4 ? "High" : priority >= 2 ? "Medium" : "Low";
}

function normalizeChannels(raw: unknown): ChannelStrategyPayload {
  const root = isRecord(raw) ? raw : {};
  const summary = asStr(root.summary ?? root.overview, "");
  const rows = asArr(root.channels ?? root.recommendations).map((c, i): MarketingChannelRow | null => {
    if (!isRecord(c)) return null;
    const name = asStr(c.channel ?? c.name ?? c.display_name, "");
    if (!name) return null;
    const channel = canonicalChannel(name);
    const priority = clampInt(c.priority ?? c.stars ?? c.score, 1, 5, 3);
    const cadenceRaw = isRecord(c.cadence) ? c.cadence : isRecord(c.frequency) ? c.frequency : {};
    const freq = asStr(
      (cadenceRaw as any).frequency ?? (cadenceRaw as any).value ?? c.publishing_frequency ?? c.frequency,
      "",
    );
    const unit = asStr((cadenceRaw as any).unit ?? c.cadence_unit, "per_week");
    const notes = asStr((cadenceRaw as any).notes ?? c.cadence_notes, "");
    return {
      channel,
      display_name: name,
      priority,
      effort_pct: clampInt(c.effort_pct ?? c.effort ?? c.allocation, 0, 100, 0),
      rationale: asStr(c.rationale ?? c.why ?? c.reason, ""),
      business_impact: asStr(c.business_impact ?? c.impact_description ?? c.impact, ""),
      impact_level: normalizeImpactLevel(c.impact_level ?? c.impact, priority),
      time_to_results: asStr(c.time_to_results ?? c.timeline ?? c.expected_results, ""),
      objective: asStr(c.objective ?? c.primary_objective, ""),
      status: normalizeStatus(c.status, priority),
      cadence: { frequency: freq, unit, notes },
      content_types: asStrArr(c.content_types ?? c.formats ?? c.recommended_content),
      order: i,
    };
  }).filter((r): r is MarketingChannelRow => !!r);

  // Re-balance effort so active channels sum to ~100.
  const active = rows.filter((r) => r.status !== "deprioritized");
  const sum = active.reduce((acc, r) => acc + r.effort_pct, 0);
  if (sum === 0 && active.length > 0) {
    // distribute by priority
    const totalPrio = active.reduce((a, r) => a + r.priority, 0) || 1;
    active.forEach((r) => { r.effort_pct = Math.round((r.priority / totalPrio) * 100); });
  } else if (sum > 0 && Math.abs(sum - 100) > 5) {
    active.forEach((r) => { r.effort_pct = Math.max(1, Math.round((r.effort_pct / sum) * 100)); });
  }
  // Sort by priority desc then effort desc
  rows.sort((a, b) => (b.priority - a.priority) || (b.effort_pct - a.effort_pct));
  rows.forEach((r, i) => { r.order = i; });

  return { summary: summary || "Channels prioritised by fit with the business goals, audience and team capacity.", channels: rows };
}

function fallbackChannels(b: any): ChannelStrategyPayload {
  const isB2B = String(b.business_type ?? "").toLowerCase().includes("b2b") ||
    String(b.business_type ?? "").toLowerCase().includes("saas");
  const rows: MarketingChannelRow[] = [
    {
      channel: "Blog", display_name: "Blog",
      priority: 5, effort_pct: 35,
      rationale: "Long-form educational content compounds for SEO and AI search visibility.",
      business_impact: "Drives organic traffic and qualified discovery over time.",
      impact_level: "High", time_to_results: "3-6 months",
      objective: "Authority and discovery",
      status: "core",
      cadence: { frequency: "2-4", unit: "per_month", notes: "Quality over volume." },
      content_types: ["Buying guides", "Comparison pages", "Educational articles", "Customer stories"],
      order: 0,
    },
    {
      channel: isB2B ? "LinkedIn" : "Instagram", display_name: isB2B ? "LinkedIn" : "Instagram",
      priority: 4, effort_pct: 25,
      rationale: isB2B
        ? "Your buyers research on LinkedIn; consistent POV builds authority."
        : "Visual storytelling for product discovery and brand affinity.",
      business_impact: "Top-of-funnel reach and warm-up for nurture channels.",
      impact_level: "High", time_to_results: "1-3 months",
      objective: "Awareness and authority",
      status: "core",
      cadence: { frequency: isB2B ? "3" : "4", unit: "per_week" },
      content_types: isB2B
        ? ["Thought leadership", "Carousels", "Short videos", "Customer wins"]
        : ["Product showcases", "Reels", "Carousels", "Behind-the-scenes"],
      order: 1,
    },
    {
      channel: "Email", display_name: "Email",
      priority: 4, effort_pct: 20,
      rationale: "Owned channel with the highest conversion rate of any surface.",
      business_impact: "Direct revenue and retention lift.",
      impact_level: "High", time_to_results: "1-2 months",
      objective: "Nurture and conversion",
      status: "core",
      cadence: { frequency: "2-4", unit: "per_month" },
      content_types: ["Newsletters", "Promotions", "Educational emails", "Customer stories"],
      order: 2,
    },
    {
      channel: "YouTube", display_name: "YouTube",
      priority: 3, effort_pct: 10,
      rationale: "Long-form video compounds for SEO and AI search citations.",
      business_impact: "Authority and evergreen discovery.",
      impact_level: "Medium", time_to_results: "3-6 months",
      objective: "Discovery and authority",
      status: "supporting",
      cadence: { frequency: "2", unit: "per_month" },
      content_types: ["Tutorials", "Explainers", "Case studies"],
      order: 3,
    },
    {
      channel: "PR", display_name: "PR",
      priority: 3, effort_pct: 10,
      rationale: "Earned mentions accelerate authority and citations in AI answers.",
      business_impact: "Trust signals and referral traffic.",
      impact_level: "Medium", time_to_results: "2-4 months",
      objective: "Authority and trust",
      status: "supporting",
      cadence: { frequency: "1-2", unit: "per_month" },
      content_types: ["Pitches", "Expert commentary", "Data stories"],
      order: 4,
    },
    {
      channel: "TikTok", display_name: "TikTok",
      priority: 1, effort_pct: 0,
      rationale: "Audience overlap is low for this business; revisit when capacity allows.",
      business_impact: "Limited near-term ROI.",
      impact_level: "Low", time_to_results: "6+ months",
      objective: "Optional experiment",
      status: "deprioritized",
      cadence: { frequency: "0", unit: "per_week" },
      content_types: [],
      order: 5,
    },
  ];
  return {
    summary: "Default channel mix while we tailor the strategy to your business signals.",
    channels: rows,
  };
}

function businessContextBlock(b: any): string {
  return [
    ["Business", b.name],
    ["Website", b.website],
    ["Business type", b.business_type],
    ["Industry", b.industry],
    ["Country", b.country],
    ["Stage", b.stage],
    ["Products / services", Array.isArray(b.products) ? b.products.join(", ") : b.products],
    ["Target audience", b.target_audience],
    ["Customer journey", b.customer_journey],
    ["Brand positioning", b.brand_positioning],
    ["Goals", Array.isArray(b.goals) ? b.goals.join(", ") : b.goals],
    ["Existing channels", Array.isArray(b.channels) ? b.channels.join(", ") : b.channels],
    ["Team size", b.team_size],
    ["Available resources", b.resources],
    ["Marketing maturity", b.marketing_maturity],
    ["Budget", b.budget],
    ["Website maturity", b.website_maturity],
    ["SEO maturity", b.seo_maturity],
    ["AI search opportunities", b.ai_search_opportunities],
    ["Biggest challenge", b.biggest_challenge],
  ]
    .filter(([, v]) => v != null && String(v).trim().length > 0)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join("\n");
}

export async function generateChannelStrategyPayload(business: any, auditBlock: string | null = null): Promise<ChannelStrategyPayload> {
  const ctx = businessContextBlock(business);

  const system = `You are a senior marketing strategist. You DO NOT recommend the same set of channels to every business. You analyse business type, audience, customer journey, goals, team size, budget and existing channels, then recommend the channels with the highest probability of moving the business goals — and explicitly DEPRIORITISE channels that are poor fits.

Bias: small businesses should focus on 3-5 core channels they can sustain. Quality over volume.`;

  const prompt = `Analyse the business and produce a Marketing Channel Strategy.

BUSINESS CONTEXT
${ctx || "(limited context — make sensible defaults)"}
${auditBlock ? `\n${auditBlock}\n` : ""}
Return JSON:
{
  "summary": "2-3 sentence overview of the channel strategy and where to focus.",
  "channels": [
    {
      "channel": "LinkedIn",
      "priority": 5,
      "status": "core | supporting | deprioritized",
      "effort_pct": 30,
      "rationale": "Why this channel for THIS business (1-2 sentences).",
      "business_impact": "Concrete expected impact on the business goals.",
      "impact_level": "Low | Medium | High",
      "time_to_results": "1-3 months",
      "objective": "Primary objective this channel serves",
      "cadence": { "frequency": "3", "unit": "per_week", "notes": "+1 carousel weekly, 1 video / 2 weeks" },
      "content_types": ["Thought leadership", "Carousels", "Short videos"]
    }
  ]
}

Rules:
- Cover 6-10 channels in total: include the most relevant ones AND a few you explicitly mark as "deprioritized" with reasoning. Do NOT include every possible channel — only those worth a position.
- core channels = top 2-4 channels. supporting = 2-4 channels. deprioritized = 1-3 channels with effort_pct = 0.
- effort_pct: across non-deprioritized channels, must sum to ~100.
- cadence.unit: "per_week" or "per_month". Use realistic cadence for the team size and maturity.
- content_types: 3-6 concrete formats best suited to THIS business.
- Never recommend volume the team cannot sustain.
- Return ONLY JSON, no markdown.`;

  try {
    const raw = await callGemini({ system, prompt, maxOutputTokens: 5500, temperature: 0.45 });
    const normalized = normalizeChannels(raw);
    if (normalized.channels.length < 3) throw new Error("Too few channels");
    return normalized;
  } catch (err) {
    console.warn("Channel strategy AI failed, using fallback:", err instanceof Error ? err.message : err);
    return fallbackChannels(business);
  }
}

export async function persistChannelStrategy(
  supabase: any,
  business: any,
  strategyId: string | null,
  payload: ChannelStrategyPayload,
  auditId: string | null = null,
) {
  // Deactivate previous strategies and remove their channels (cascade).
  await supabase.from("marketing_channel_strategies").delete().eq("business_id", business.id);

  const { data: mcs, error: mcsErr } = await supabase
    .from("marketing_channel_strategies")
    .insert({
      business_id: business.id,
      strategy_id: strategyId,
      summary: payload.summary,
      version: 1,
      is_active: true,
      last_generated_at: new Date().toISOString(),
      audit_id: auditId,
    })
    .select()
    .single();
  if (mcsErr || !mcs) throw new Error(mcsErr?.message ?? "Failed to create channel strategy");

  const rows = payload.channels.map((c) => ({
    strategy_id: mcs.id,
    business_id: business.id,
    channel: c.channel,
    display_name: c.display_name,
    priority: c.priority,
    effort_pct: c.effort_pct,
    rationale: c.rationale,
    business_impact: c.business_impact,
    impact_level: c.impact_level,
    time_to_results: c.time_to_results,
    objective: c.objective,
    status: c.status,
    cadence: c.cadence,
    content_types: c.content_types,
    order: c.order,
  }));
  if (rows.length > 0) {
    const { error } = await supabase.from("marketing_channels").insert(rows);
    if (error) throw new Error(error.message);
  }

  return mcs.id as string;
}

export async function buildChannelStrategyForBusiness(
  supabase: any,
  business: any,
  strategyId: string | null,
) {
  const { loadLatestAuditContext } = await import("./audit.server");
  const auditCtx = await loadLatestAuditContext(supabase, business.id);
  const payload = await generateChannelStrategyPayload(business, auditCtx?.promptBlock ?? null);
  return persistChannelStrategy(supabase, business, strategyId, payload, auditCtx?.auditId ?? null);
}

export async function loadActiveChannelStrategy(supabase: any, business_id: string) {
  const { data: mcs } = await supabase
    .from("marketing_channel_strategies")
    .select("*")
    .eq("business_id", business_id)
    .eq("is_active", true)
    .order("last_generated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!mcs) return { strategy: null, channels: [] as any[] };
  const { data: channels } = await supabase
    .from("marketing_channels")
    .select("*")
    .eq("strategy_id", mcs.id)
    .order("order");
  return { strategy: mcs, channels: channels ?? [] };
}