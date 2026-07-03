/* eslint-disable @typescript-eslint/no-explicit-any */
// Server-only Marketing Workflow Engine.
// Thinks in campaigns, not isolated tasks. Generates AI repurpose suggestions,
// next-mission recommendations, publishing schedules, and platform cadence.

import { inferContentFormat, inferTaskKind, resolveContentFormat } from "./content-formats";
import { normalizeAdvisor, fallbackAdvisor, type Advisor } from "./advisor.shared";

// -------------------------------------------------------------------------
// shared helpers
// -------------------------------------------------------------------------
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asStr = (v: unknown, fb = "") => (typeof v === "string" && v.trim() ? v.trim() : fb);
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
    temperature: opts.temperature ?? 0.45,
    maxOutputTokens: opts.maxOutputTokens ?? 4000,
    maxRetries: 1,
  });
  return extractJSON(text);
}

function toISO(d: Date) { return d.toISOString().slice(0, 10); }
function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }

// -------------------------------------------------------------------------
// Mission lineage (Goal → Pillar → Objective → Initiative → Mission)
// -------------------------------------------------------------------------
export async function loadMissionLineage(supabase: any, task: any) {
  const out = {
    strategy: null as any,
    pillar: null as any,
    objective: null as any,
    initiative: null as any,
    campaign: null as any,
  };
  if (task?.campaign_id) {
    const { data: camp } = await supabase
      .from("campaigns")
      .select("id,title,goal,business_impact,expected_outcome,key_message,positioning,target_channels,phase,status")
      .eq("id", task.campaign_id)
      .maybeSingle();
    out.campaign = camp;
  }
  if (task?.initiative_id) {
    const { data: ini } = await supabase
      .from("strategy_initiatives")
      .select("id,title,description,objective_id")
      .eq("id", task.initiative_id)
      .maybeSingle();
    out.initiative = ini;
    if (ini?.objective_id) {
      const { data: obj } = await supabase
        .from("strategy_objectives")
        .select("id,title,outcome,quarter,pillar_id")
        .eq("id", ini.objective_id)
        .maybeSingle();
      out.objective = obj;
      if (obj?.pillar_id) {
        const { data: pill } = await supabase
          .from("strategy_pillars")
          .select("id,name,why_it_matters,strategy_id")
          .eq("id", obj.pillar_id)
          .maybeSingle();
        out.pillar = pill;
        if (pill?.strategy_id) {
          const { data: strat } = await supabase
            .from("strategies")
            .select("id,goal_headline,goal_metric,strategy_summary,current_stage")
            .eq("id", pill.strategy_id)
            .maybeSingle();
          out.strategy = strat;
        }
      }
    }
  } else if (task?.pillar_id) {
    const { data: pill } = await supabase
      .from("strategy_pillars")
      .select("id,name,why_it_matters,strategy_id")
      .eq("id", task.pillar_id)
      .maybeSingle();
    out.pillar = pill;
  }
  return out;
}

// -------------------------------------------------------------------------
// Ensure a campaign exists for a task (a "mission" is a task; a "campaign"
// groups the parent mission with all its repurposes & follow-ups).
// -------------------------------------------------------------------------
export async function ensureCampaignForTask(supabase: any, business: any, task: any) {
  if (task.campaign_id) {
    const { data } = await supabase.from("campaigns").select("*").eq("id", task.campaign_id).maybeSingle();
    if (data) return data;
  }
  const lineage = await loadMissionLineage(supabase, task);
  const goal = lineage.strategy?.goal_headline ?? `Grow ${business.name}`;
  const { data: campaign, error } = await supabase
    .from("campaigns")
    .insert({
      business_id: business.id,
      initiative_id: task.initiative_id ?? null,
      pillar_id: task.pillar_id ?? null,
      objective_id: lineage.objective?.id ?? null,
      quarter: task.quarter ?? lineage.objective?.quarter ?? null,
      title: task.title,
      goal,
      narrative: `Campaign anchored on the mission "${task.title}". Repurpose and follow-up missions roll up to ${lineage.pillar?.name ?? "this pillar"}.`,
      business_impact: lineage.pillar?.expected_impact ?? `Compound progress on ${lineage.pillar?.name ?? "this pillar"}.`,
      expected_outcome: lineage.objective?.outcome ?? lineage.initiative?.description ?? "",
      key_message: lineage.initiative?.title ?? task.title,
      positioning: lineage.pillar?.why_it_matters ?? "",
      target_channels: task.channel ? [task.channel] : [],
      phase: "amplify",
      status: "active",
      started_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await supabase
    .from("tasks")
    .update({ campaign_id: campaign.id, campaign_phase: "anchor" })
    .eq("id", task.id);
  return campaign;
}

// -------------------------------------------------------------------------
// Mission suggestions (repurposes + next-mission)
// -------------------------------------------------------------------------
type RawSuggestion = {
  kind: "repurpose" | "next_mission";
  title: string;
  description: string;
  why: string;
  task_kind: "content" | "implementation" | "research";
  content_format: string | null;
  channel: string;
  impact: number;
  estimated_time: string;
  advisor: Advisor | null;
};

function normalizeSuggestions(raw: unknown): RawSuggestion[] {
  const root = isRecord(raw) ? raw : {};
  const rows = [
    ...asArr(root.repurposes).map((x) => ({ ...((isRecord(x) ? x : {}) as Record<string, unknown>), kind: "repurpose" })),
    ...asArr(root.next_missions).map((x) => ({ ...((isRecord(x) ? x : {}) as Record<string, unknown>), kind: "next_mission" })),
    ...asArr(root.suggestions).map((x) => isRecord(x) ? x : {}),
  ];
  return rows.map((r: Record<string, unknown>) => {
    const title = asStr(r.title ?? r.name, "Untitled action");
    const description = asStr(r.description ?? r.summary, title);
    const kind = (asStr(r.kind, "next_mission") === "repurpose" ? "repurpose" : "next_mission") as RawSuggestion["kind"];
    const taskKind = ((): RawSuggestion["task_kind"] => {
      const slug = asStr(r.task_kind ?? r.type, "").toLowerCase();
      if (slug === "implementation" || slug === "research" || slug === "content") return slug as any;
      return inferTaskKind(title, description);
    })();
    const contentFormat = taskKind === "content"
      ? (asStr(r.content_format ?? r.format, "") || inferContentFormat(title, description))
      : null;
    const channel = asStr(r.channel, taskKind === "content" ? resolveContentFormat(contentFormat).channel : taskKind === "research" ? "Research" : "Implementation");
    const advisorRaw = (r as any).advisor;
    const advisor: Advisor | null = isRecord(advisorRaw) ? normalizeAdvisor(advisorRaw) : null;
    return {
      kind,
      title,
      description,
      why: asStr(r.why ?? r.reason, "Compounds the mission you just completed."),
      task_kind: taskKind,
      content_format: contentFormat,
      channel,
      impact: clampInt(r.impact, 1, 5, 4),
      estimated_time: asStr(r.estimated_time ?? r.time ?? r.effort, "1 hour"),
      advisor,
    };
  }).filter((s) => s.title);
}

function fallbackSuggestions(task: any): RawSuggestion[] {
  const t = task.title ?? "this asset";
  const isContent = (task.task_kind ?? "content") === "content";
  if (!isContent) {
    return [
      { kind: "next_mission", title: `Publish a short update about "${t}"`, description: "Tell customers what changed and what it unlocks.", why: "Closes the loop and turns the work into demand.", task_kind: "content", content_format: "email_newsletter", channel: "Email", impact: 3, estimated_time: "30 min", advisor: null },
    ];
  }
  return [
    { kind: "repurpose", title: `LinkedIn post from "${t}"`, description: "A POV-led post that distils the single sharpest insight.", why: "Reaches buyers and operators where they research.", task_kind: "content", content_format: "linkedin_post", channel: "LinkedIn", impact: 4, estimated_time: "30 min", advisor: null },
    { kind: "repurpose", title: `LinkedIn carousel from "${t}"`, description: "5-7 slide carousel of the key takeaways.", why: "Carousels outperform on LinkedIn reach.", task_kind: "content", content_format: "linkedin_post", channel: "LinkedIn", impact: 4, estimated_time: "1 hour", advisor: null },
    { kind: "repurpose", title: `Instagram carousel from "${t}"`, description: "Visual-first carousel for the brand's IG audience.", why: "Drives saves and shares, key IG signals.", task_kind: "content", content_format: "instagram_carousel", channel: "Instagram", impact: 3, estimated_time: "1 hour", advisor: null },
    { kind: "repurpose", title: `Newsletter edition featuring "${t}"`, description: "A subscriber-only walkthrough with extra context.", why: "Email is the highest-converting channel for the brand.", task_kind: "content", content_format: "email_newsletter", channel: "Email", impact: 4, estimated_time: "1 hour", advisor: null },
    { kind: "repurpose", title: `FAQ block extracted from "${t}"`, description: "Add 5 FAQs to the relevant product/category page.", why: "Boosts AI search and SEO citation.", task_kind: "content", content_format: "faq_page", channel: "Website", impact: 4, estimated_time: "30 min", advisor: null },
    { kind: "next_mission", title: `Internal-link refresh around "${t}"`, description: "Link related product, category and post pages to the new asset.", why: "Distributes authority and improves indexing.", task_kind: "implementation", content_format: null, channel: "Implementation", impact: 3, estimated_time: "30 min", advisor: null },
    { kind: "next_mission", title: `Pitch "${t}" to one podcast or newsletter`, description: "Use the asset as a credibility anchor for outreach.", why: "Earns a third-party citation.", task_kind: "research", content_format: null, channel: "Research", impact: 4, estimated_time: "1 hour", advisor: null },
  ];
}

export async function generateMissionSuggestions(supabase: any, business: any, task: any) {
  // Skip if already generated.
  const { data: existing } = await supabase
    .from("mission_suggestions")
    .select("id")
    .eq("source_task_id", task.id)
    .limit(1);
  if (existing && existing.length > 0) return existing;

  const campaign = await ensureCampaignForTask(supabase, business, task);
  const lineage = await loadMissionLineage(supabase, task);
  const { loadLatestAuditContext } = await import("./audit.server");
  const auditCtx = await loadLatestAuditContext(supabase, business.id);

  const businessCtx = [
    `Business: ${business.name}`,
    `Industry: ${business.industry}`,
    `Country: ${business.country}`,
    business.target_audience ? `Audience: ${business.target_audience}` : "",
    business.brand_positioning ? `Positioning: ${business.brand_positioning}` : "",
    `Goals: ${(business.goals ?? []).join(", ")}`,
    `Channels: ${(business.channels ?? []).join(", ") || "(none reported)"}`,
    business.team_size ? `Team size: ${business.team_size}` : "",
    business.marketing_maturity ? `Marketing maturity: ${business.marketing_maturity}` : "",
  ].filter(Boolean).join("\n");

  const strategicCtx = [
    lineage.strategy?.goal_headline ? `Business goal: ${lineage.strategy.goal_headline}` : "",
    lineage.pillar?.name ? `Strategic pillar: ${lineage.pillar.name}` : "",
    lineage.objective?.title ? `Quarterly objective: ${lineage.objective.title}` : "",
    lineage.initiative?.title ? `Initiative: ${lineage.initiative.title}` : "",
  ].filter(Boolean).join("\n");

  const system = `You are a senior ecommerce growth strategist who thinks in CAMPAIGNS, never isolated content. When a flagship asset ships, you decide:
1) How to REPURPOSE it across channels — each version REWRITTEN for the channel (never duplicated).
2) What NEXT MISSION naturally compounds it (internal linking, outreach, email, etc.).

Tone: confident, calm, specific. No fluff.`;

  const prompt = `A mission was just completed for this business.

${businessCtx}

Strategy context:
${strategicCtx || "(no strategy lineage)"}
${auditCtx?.promptBlock ? `\n${auditCtx.promptBlock}\n` : ""}
Completed mission:
Title: ${task.title}
Description: ${task.description}
Why it mattered: ${task.why}
Task kind: ${task.task_kind ?? "content"}
Content format: ${task.content_format ?? "(n/a)"}

Produce JSON with:
- "repurposes": 6-10 channel-specific repurpose missions of this asset. Tailor channel mix to the business (skip channels the business clearly doesn't use, but DO recommend high-leverage channels they're missing). Each must be a DIFFERENT angle / format / channel — never a duplicate. Use real content formats (linkedin_post, linkedin_post (carousel), linkedin_video, instagram_post, instagram_carousel, instagram_reel, facebook_post, tiktok_script, email_newsletter, promotional_email, faq_page, landing_page, youtube_short, youtube_long_script, podcast_outreach).
- "next_missions": 2-4 follow-up missions that move the strategy forward (internal linking, schema, outreach, email blast, paid amplification, performance review). Mix task_kinds.

Every item MUST also include an "advisor" object — you are acting as a CMO explaining the recommendation:
{
  "why_matters": "2-3 sentences, business-specific",
  "why_now": "1-2 sentences",
  "impact": { "revenue": 1-5, "traffic": 1-5, "authority": 1-5, "leads": 1-5, "trust": 1-5 },
  "time_to_results": "Immediate | 2–4 Weeks | 1–3 Months | 3–6 Months",
  "effort": "Low | Medium | High",
  "effort_reason": "1 sentence",
  "confidence": 0-100,
  "confidence_reason": "1 sentence",
  "alternatives": [{ "title": "", "why_not": "" }],
  "skip_cost": "1-2 sentences",
  "ask_kaira": "3-5 sentence CMO explanation"
}

JSON shape:
{
  "repurposes": [{ "title": "", "description": "", "why": "", "task_kind": "content", "content_format": "linkedin_post", "channel": "LinkedIn", "impact": 4, "estimated_time": "30 min", "advisor": { ... } }],
  "next_missions": [{ "title": "", "description": "", "why": "", "task_kind": "implementation|research|content", "content_format": null, "channel": "", "impact": 4, "estimated_time": "1 hour", "advisor": { ... } }]
}

Return ONLY JSON.`;

  let suggestions: RawSuggestion[] = [];
  try {
    const raw = await callGemini({ system, prompt, maxOutputTokens: 9000, temperature: 0.55 });
    suggestions = normalizeSuggestions(raw);
  } catch (err) {
    console.warn("Mission suggestions AI failed, using fallback:", err instanceof Error ? err.message : err);
    suggestions = fallbackSuggestions(task);
  }
  if (!suggestions.length) suggestions = fallbackSuggestions(task);

  const rows = suggestions.map((s, i) => ({
    business_id: business.id,
    campaign_id: campaign.id,
    source_task_id: task.id,
    audit_id: auditCtx?.auditId ?? null,
    kind: s.kind,
    title: s.title,
    description: s.description,
    why: s.why,
    task_kind: s.task_kind,
    content_format: s.content_format,
    channel: s.channel,
    impact: s.impact,
    estimated_time: s.estimated_time,
    status: "suggested",
    order: i,
    advisor: s.advisor ?? fallbackAdvisor({ title: s.title, business, why: s.why }),
  }));
  const { data: inserted, error } = await supabase
    .from("mission_suggestions")
    .insert(rows)
    .select();
  if (error) throw new Error(error.message);
  return inserted;
}

// -------------------------------------------------------------------------
// Accept suggestion → create real task
// -------------------------------------------------------------------------
export async function acceptSuggestion(supabase: any, business: any, suggestionId: string) {
  const { data: s, error: sErr } = await supabase
    .from("mission_suggestions")
    .select("*")
    .eq("id", suggestionId)
    .single();
  if (sErr || !s) throw new Error(sErr?.message ?? "Suggestion not found");
  if (s.accepted_task_id) {
    const { data: existingTask } = await supabase.from("tasks").select("*").eq("id", s.accepted_task_id).maybeSingle();
    if (existingTask) return existingTask;
  }

  // Inherit campaign + lineage from source task
  const { data: parent } = await supabase
    .from("tasks")
    .select("initiative_id,pillar_id,quarter,campaign_id")
    .eq("id", s.source_task_id)
    .maybeSingle();

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = today;
  const due = addDays(today, s.task_kind === "content" ? 3 : s.task_kind === "research" ? 5 : 4);

  const { data: task, error: tErr } = await supabase
    .from("tasks")
    .insert({
      business_id: business.id,
      title: s.title,
      description: s.description,
      why: s.why,
      impact: s.impact,
      effort: s.estimated_time,
      category: s.task_kind === "content" ? "content" : s.task_kind === "research" ? "ai_visibility" : "strategy",
      checklist: [
        { label: "Open the source asset for reference", done: false },
        { label: "Draft the channel-specific version", done: false },
        { label: "Review for tone and accuracy", done: false },
        { label: "Schedule or publish", done: false },
      ],
      resource_type: null,
      task_kind: s.task_kind,
      content_format: s.content_format,
      channel: s.channel,
      difficulty: "Medium",
      estimated_time: s.estimated_time,
      status: "active",
      priority: 80,
      initiative_id: parent?.initiative_id ?? null,
      pillar_id: parent?.pillar_id ?? null,
      quarter: parent?.quarter ?? null,
      campaign_id: s.campaign_id ?? parent?.campaign_id ?? null,
      campaign_phase: s.kind === "repurpose" ? "amplify" : "compound",
      parent_task_id: s.source_task_id,
      source_suggestion_id: s.id,
      start_date: toISO(start),
      due_date: toISO(due),
      advisor: s.advisor ?? null,
    })
    .select()
    .single();
  if (tErr || !task) throw new Error(tErr?.message ?? "Failed to create task");

  await supabase
    .from("mission_suggestions")
    .update({ status: "accepted", accepted_task_id: task.id })
    .eq("id", s.id);

  return task;
}

// -------------------------------------------------------------------------
// Publishing plan
// -------------------------------------------------------------------------
export async function generatePublishingPlanForCampaign(supabase: any, business: any, campaignId: string) {
  // Replace existing plan
  await supabase.from("publishing_plan_items").delete().eq("campaign_id", campaignId);

  const { data: campaign } = await supabase.from("campaigns").select("*").eq("id", campaignId).maybeSingle();
  if (!campaign) throw new Error("Campaign not found");

  // Gather all related missions: source (parent) + suggestions + accepted children
  const [{ data: rootTask }, { data: childTasks }, { data: suggestions }] = await Promise.all([
    supabase.from("tasks").select("id,title,channel,content_format,task_kind").eq("campaign_id", campaignId).is("parent_task_id", null).maybeSingle(),
    supabase.from("tasks").select("id,title,channel,content_format,task_kind").eq("campaign_id", campaignId).not("parent_task_id", "is", null),
    supabase.from("mission_suggestions").select("id,title,channel,content_format,task_kind,kind,status").eq("campaign_id", campaignId),
  ]);

  const items: Array<{ title: string; channel: string; format: string | null; taskId: string | null; kind?: string }> = [];
  if (rootTask) items.push({ title: rootTask.title, channel: rootTask.channel ?? "Website", format: rootTask.content_format, taskId: rootTask.id });
  (childTasks ?? []).forEach((t: any) => items.push({ title: t.title, channel: t.channel ?? "Website", format: t.content_format, taskId: t.id }));
  (suggestions ?? []).filter((s: any) => s.status === "suggested").forEach((s: any) => items.push({ title: s.title, channel: s.channel ?? "Website", format: s.content_format, taskId: null, kind: s.kind }));

  if (items.length === 0) return [];

  const businessCtx = `Business: ${business.name}\nIndustry: ${business.industry}\nTeam size: ${business.team_size ?? "small"}\nMarketing maturity: ${business.marketing_maturity ?? "early"}\nChannels: ${(business.channels ?? []).join(", ") || "(none reported)"}`;

  const system = `You are a senior content strategist who builds REALISTIC publishing schedules for ecommerce brands. You sequence platforms in the order that maximises compounding reach (anchor first, then push to owned channels, then social, then follow-ups), and respect what the team can realistically ship per week.`;

  const prompt = `Build a publishing schedule starting next Monday for this campaign.

${businessCtx}

Campaign: ${campaign.title}
Campaign goal: ${campaign.goal ?? ""}

Assets to schedule (each must be scheduled exactly once):
${items.map((i, idx) => `${idx + 1}. ${i.title} — channel: ${i.channel}${i.format ? `, format: ${i.format}` : ""}`).join("\n")}

Return JSON:
{
  "schedule": [
    { "index": 1, "day_offset": 0, "weekday": "Mon", "notes": "1-sentence reason" }
  ]
}

Rules:
- day_offset is days from next Monday (0-21). Spread reasonably; avoid same-day clustering of the same channel.
- Anchor heavy content (blog/buying guide/landing page) first; then email; then social; then follow-up amplifications.
- Return ONLY JSON.`;

  let schedule: Array<{ index: number; day_offset: number; weekday: string; notes: string }> = [];
  try {
    const raw = await callGemini({ system, prompt, maxOutputTokens: 2500, temperature: 0.35 });
    const root = isRecord(raw) ? raw : {};
    schedule = asArr(root.schedule).map((s: unknown) => {
      const r = isRecord(s) ? s : {};
      return {
        index: clampInt(r.index, 1, items.length, 1),
        day_offset: clampInt(r.day_offset, 0, 21, 0),
        weekday: asStr(r.weekday, ""),
        notes: asStr(r.notes, ""),
      };
    });
  } catch (err) {
    console.warn("Publishing plan AI failed, using deterministic schedule:", err instanceof Error ? err.message : err);
  }
  if (schedule.length === 0) {
    schedule = items.map((_, i) => ({ index: i + 1, day_offset: Math.min(i * 2, 21), weekday: "", notes: "Auto-scheduled" }));
  }

  // Next Monday
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dow = today.getDay(); // 0=Sun..6=Sat
  const daysToMon = (8 - dow) % 7 || 7;
  const nextMon = addDays(today, daysToMon);

  const seen = new Set<number>();
  const ordered = schedule
    .filter((s) => {
      if (seen.has(s.index)) return false;
      seen.add(s.index);
      return true;
    });
  // Ensure every item appears
  items.forEach((_, idx) => {
    if (!seen.has(idx + 1)) ordered.push({ index: idx + 1, day_offset: Math.min((idx) * 2, 21), weekday: "", notes: "" });
  });

  const rows = ordered
    .sort((a, b) => a.day_offset - b.day_offset)
    .map((s, ord) => {
      const item = items[s.index - 1];
      return {
        business_id: business.id,
        campaign_id: campaign.id,
        task_id: item.taskId,
        channel: item.channel,
        format: item.format,
        title: item.title,
        scheduled_for: toISO(addDays(nextMon, s.day_offset)),
        notes: s.notes,
        status: "planned",
        order: ord,
      };
    });

  const { data: inserted, error } = await supabase.from("publishing_plan_items").insert(rows).select();
  if (error) throw new Error(error.message);
  return inserted;
}

// -------------------------------------------------------------------------
// Platform cadence (per-business recommended posting frequency)
// -------------------------------------------------------------------------
const DEFAULT_CADENCE: Array<{ channel: string; recommended_min: number; recommended_max: number; unit: string; rationale: string }> = [
  { channel: "Blog", recommended_min: 2, recommended_max: 4, unit: "per_month", rationale: "Enough to stay indexed; quality compounds over volume." },
  { channel: "LinkedIn", recommended_min: 2, recommended_max: 4, unit: "per_week", rationale: "Sweet spot for organic reach without burning the team." },
  { channel: "Instagram", recommended_min: 3, recommended_max: 5, unit: "per_week", rationale: "Steady cadence keeps the brand top-of-feed." },
  { channel: "Instagram Reels", recommended_min: 1, recommended_max: 3, unit: "per_week", rationale: "Reels are the highest-reach IG surface." },
  { channel: "Facebook", recommended_min: 2, recommended_max: 3, unit: "per_week", rationale: "Mostly for community + ads-quality signal." },
  { channel: "TikTok", recommended_min: 2, recommended_max: 5, unit: "per_week", rationale: "Volume + watch-time matter more than perfection." },
  { channel: "Newsletter", recommended_min: 2, recommended_max: 4, unit: "per_month", rationale: "Predictable cadence drives open-rate consistency." },
  { channel: "Email Campaigns", recommended_min: 1, recommended_max: 4, unit: "per_month", rationale: "Tied to launches, promos and seasonal moments." },
  { channel: "YouTube", recommended_min: 2, recommended_max: 4, unit: "per_month", rationale: "Long-form compounds for AI search and SEO." },
];

export async function ensurePlatformCadence(supabase: any, business: any) {
  const { data: existing } = await supabase.from("platform_cadence").select("*").eq("business_id", business.id);
  if (existing && existing.length > 0) return existing;

  const businessCtx = `Business: ${business.name}\nIndustry: ${business.industry}\nTeam size: ${business.team_size ?? ""}\nMarketing maturity: ${business.marketing_maturity ?? ""}\nBudget: ${business.budget ?? ""}\nChannels in use: ${(business.channels ?? []).join(", ")}\nGoals: ${(business.goals ?? []).join(", ")}`;

  const system = `You are a senior content strategist. You recommend a REALISTIC posting cadence per channel for a specific ecommerce brand. You account for team size and maturity — never recommend volume the team cannot ship.`;

  const prompt = `Recommend an ongoing posting cadence for this business.

${businessCtx}

Return JSON:
{ "cadence": [ { "channel": "LinkedIn", "recommended_min": 2, "recommended_max": 4, "unit": "per_week", "rationale": "1 sentence" } ] }

Cover: Blog, LinkedIn, Instagram, Instagram Reels, Facebook, TikTok, Newsletter, Email Campaigns, YouTube.
units: "per_week" or "per_month".
If a channel is genuinely not a fit, set min=0, max=0 and explain in rationale.
Return ONLY JSON.`;

  let rows = DEFAULT_CADENCE;
  try {
    const raw = await callGemini({ system, prompt, maxOutputTokens: 2000, temperature: 0.4 });
    const root = isRecord(raw) ? raw : {};
    const parsed = asArr(root.cadence).map((c: unknown) => {
      const r = isRecord(c) ? c : {};
      return {
        channel: asStr(r.channel, ""),
        recommended_min: clampInt(r.recommended_min ?? r.min, 0, 30, 1),
        recommended_max: clampInt(r.recommended_max ?? r.max, 0, 60, 1),
        unit: asStr(r.unit, "per_week") === "per_month" ? "per_month" : "per_week",
        rationale: asStr(r.rationale ?? r.why, ""),
      };
    }).filter((r: any) => r.channel);
    if (parsed.length >= 4) rows = parsed;
  } catch (err) {
    console.warn("Platform cadence AI failed, using defaults:", err instanceof Error ? err.message : err);
  }

  const insertRows = rows.map((r, i) => ({ business_id: business.id, order: i, ...r }));
  const { data: inserted, error } = await supabase
    .from("platform_cadence")
    .upsert(insertRows, { onConflict: "business_id,channel" })
    .select();
  if (error) throw new Error(error.message);
  return inserted;
}

// -------------------------------------------------------------------------
// Completion impact (used on the post-completion screen)
// -------------------------------------------------------------------------
export async function computeCompletionImpact(supabase: any, business: any, task: any) {
  const lineage = await loadMissionLineage(supabase, task);

  // Pillar progress
  let pillarProgress: { total: number; done: number } | null = null;
  if (task.pillar_id) {
    const { data: pillarTasks } = await supabase
      .from("tasks")
      .select("status")
      .eq("business_id", business.id)
      .eq("pillar_id", task.pillar_id);
    const total = (pillarTasks ?? []).length;
    const done = (pillarTasks ?? []).filter((t: any) => t.status === "completed").length;
    pillarProgress = { total, done };
  }

  // Quarter progress
  let quarterProgress: { quarter: number; total: number; done: number } | null = null;
  if (task.quarter) {
    const { data: qTasks } = await supabase
      .from("tasks")
      .select("status")
      .eq("business_id", business.id)
      .eq("quarter", task.quarter);
    quarterProgress = {
      quarter: task.quarter,
      total: (qTasks ?? []).length,
      done: (qTasks ?? []).filter((t: any) => t.status === "completed").length,
    };
  }

  // Strategy progress
  const { data: allTasks } = await supabase
    .from("tasks").select("status").eq("business_id", business.id);
  const strategyProgress = {
    total: (allTasks ?? []).length,
    done: (allTasks ?? []).filter((t: any) => t.status === "completed").length,
  };

  return { lineage, pillarProgress, quarterProgress, strategyProgress };
}

// -------------------------------------------------------------------------
// Strategy → Campaigns: seed one campaign per initiative
// -------------------------------------------------------------------------
export async function seedCampaignsForInitiatives(supabase: any, business: any, strategyId: string) {
  const { loadLatestAuditContext } = await import("./audit.server");
  const auditCtx = await loadLatestAuditContext(supabase, business.id);
  const auditId = auditCtx?.auditId ?? null;
  const { data: pillars } = await supabase
    .from("strategy_pillars")
    .select("id,name,why_it_matters,expected_impact,strategy_id,advisor")
    .eq("strategy_id", strategyId);
  const pillarsById = new Map<string, any>((pillars ?? []).map((p: any) => [p.id, p]));

  const { data: objectives } = await supabase
    .from("strategy_objectives")
    .select("id,title,outcome,quarter,pillar_id,advisor")
    .eq("business_id", business.id);
  const objById = new Map<string, any>((objectives ?? []).map((o: any) => [o.id, o]));

  const { data: initiatives } = await supabase
    .from("strategy_initiatives")
    .select("id,title,description,objective_id,advisor")
    .eq("business_id", business.id);

  // Load active Marketing Channel Strategy so campaigns align with priorities.
  const { loadActiveChannelStrategy } = await import("./channel-strategy.server");
  const { channels: mcsChannels } = await loadActiveChannelStrategy(supabase, business.id);
  const coreChannels: string[] = (mcsChannels ?? [])
    .filter((c: any) => c.status !== "deprioritized")
    .sort((a: any, b: any) => (b.priority - a.priority))
    .map((c: any) => c.channel);
  const deprioritized = new Set(
    (mcsChannels ?? []).filter((c: any) => c.status === "deprioritized").map((c: any) => String(c.channel).toLowerCase()),
  );
  const isAllowedChannel = (ch: string | null | undefined) => {
    if (!ch) return true;
    return !deprioritized.has(String(ch).toLowerCase());
  };

  for (const ini of initiatives ?? []) {
    // Skip if already has a campaign
    const { data: existing } = await supabase
      .from("campaigns")
      .select("id")
      .eq("initiative_id", ini.id)
      .limit(1);
    if (existing && existing.length > 0) continue;

    const obj = objById.get(ini.objective_id);
    const pillar = obj ? pillarsById.get(obj.pillar_id) : null;

    // Tasks for this initiative
    const { data: iniTasks } = await supabase
      .from("tasks")
      .select("id,title,impact,channel,task_kind")
      .eq("business_id", business.id)
      .eq("initiative_id", ini.id)
      .order("impact", { ascending: false });

    const taskChannels = (Array.from(new Set((iniTasks ?? []).map((t: any) => t.channel).filter(Boolean))) as string[])
      .filter((ch) => isAllowedChannel(ch));
    // Merge MCS core channels with channels the seeded tasks already use.
    const channels = Array.from(new Set([...taskChannels, ...coreChannels.slice(0, 3)]));
    const primaryChannel =
      taskChannels.find((c: string) => coreChannels.includes(c)) ??
      coreChannels[0] ??
      taskChannels[0] ??
      null;

    const { data: campaign, error } = await supabase
      .from("campaigns")
      .insert({
        business_id: business.id,
        initiative_id: ini.id,
        pillar_id: pillar?.id ?? null,
        objective_id: obj?.id ?? null,
        quarter: obj?.quarter ?? null,
        title: ini.title,
        goal: ini.description || `Advance "${ini.title}"`,
        narrative: `Campaign anchored on ${ini.title}${pillar?.name ? ` under ${pillar.name}` : ""}.`,
        business_impact: pillar?.expected_impact ?? `Move ${pillar?.name ?? "this pillar"} forward.`,
        expected_outcome: obj?.outcome ?? ini.description ?? "",
        key_message: ini.description || ini.title,
        positioning: pillar?.why_it_matters ?? "",
        target_channels: channels,
        primary_channel: primaryChannel,
        channel_mix: channels,
        phase: "amplify",
        status: "active",
        started_at: new Date().toISOString(),
        advisor: ini.advisor ?? null,
        audit_id: auditId,
      })
      .select()
      .single();
    if (error || !campaign) continue;

    // Tag the highest-impact task as the anchor, the rest as amplify.
    const tasks = iniTasks ?? [];
    const anchorId = tasks[0]?.id;
    if (anchorId) {
      await supabase.from("tasks").update({ campaign_id: campaign.id, campaign_phase: "anchor" }).eq("id", anchorId);
    }
    const rest = tasks.slice(1).map((t: any) => t.id);
    if (rest.length > 0) {
      await supabase.from("tasks").update({ campaign_id: campaign.id, campaign_phase: "amplify" }).in("id", rest);
    }
  }
}

// -------------------------------------------------------------------------
// Campaign listing + detail aggregation
// -------------------------------------------------------------------------
export async function listCampaignsForBusiness(supabase: any, business: any) {
  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("*")
    .eq("business_id", business.id)
    .order("quarter", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id,campaign_id,status,channel,impact,effort,estimated_time,due_date")
    .eq("business_id", business.id)
    .not("campaign_id", "is", null);

  const byCampaign = new Map<string, any[]>();
  for (const t of tasks ?? []) {
    const arr = byCampaign.get(t.campaign_id) ?? [];
    arr.push(t);
    byCampaign.set(t.campaign_id, arr);
  }

  return (campaigns ?? []).map((c: any) => {
    const ts = byCampaign.get(c.id) ?? [];
    const total = ts.length;
    const done = ts.filter((t: any) => t.status === "completed").length;
    const channels = Array.from(new Set([...(c.target_channels ?? []), ...ts.map((t: any) => t.channel).filter(Boolean)]));
    return {
      ...c,
      stats: { total, done, pct: total === 0 ? 0 : Math.round((done / total) * 100) },
      channels,
    };
  });
}

export async function getCampaignDetail(supabase: any, business: any, campaignId: string) {
  const { data: campaign } = await supabase
    .from("campaigns")
    .select("*")
    .eq("id", campaignId)
    .eq("business_id", business.id)
    .maybeSingle();
  if (!campaign) throw new Error("Campaign not found");

  const [{ data: tasks }, { data: plan }, { data: suggestions }] = await Promise.all([
    supabase
      .from("tasks")
      .select("id,title,description,status,channel,content_format,task_kind,impact,due_date,campaign_phase,estimated_time,advisor")
      .eq("campaign_id", campaignId)
      .order("impact", { ascending: false }),
    supabase
      .from("publishing_plan_items")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("scheduled_for"),
    supabase
      .from("mission_suggestions")
      .select("*")
      .eq("campaign_id", campaignId)
      .eq("status", "suggested")
      .order("order"),
  ]);

  // Strategy lineage (objective/pillar/strategy)
  let objective: any = null, pillar: any = null, strategy: any = null;
  if (campaign.objective_id) {
    const r = await supabase.from("strategy_objectives").select("id,title,outcome,quarter,pillar_id").eq("id", campaign.objective_id).maybeSingle();
    objective = r.data;
  }
  if (campaign.pillar_id) {
    const r = await supabase.from("strategy_pillars").select("id,name,why_it_matters,strategy_id").eq("id", campaign.pillar_id).maybeSingle();
    pillar = r.data;
  }
  if (pillar?.strategy_id) {
    const r = await supabase.from("strategies").select("id,goal_headline,strategy_summary,current_stage").eq("id", pillar.strategy_id).maybeSingle();
    strategy = r.data;
  }

  const ts = tasks ?? [];
  const total = ts.length;
  const done = ts.filter((t: any) => t.status === "completed").length;

  return {
    campaign,
    lineage: { strategy, pillar, objective },
    tasks: ts,
    suggestions: suggestions ?? [],
    publishing_plan: plan ?? [],
    stats: { total, done, pct: total === 0 ? 0 : Math.round((done / total) * 100) },
  };
}

// -------------------------------------------------------------------------
// Campaign performance evaluation
// -------------------------------------------------------------------------
export async function evaluateCampaignPerformance(supabase: any, business: any, campaignId: string) {
  const detail = await getCampaignDetail(supabase, business, campaignId);
  const { campaign, tasks } = detail;
  const completed = tasks.filter((t: any) => t.status === "completed");
  const byChannel = new Map<string, { total: number; done: number }>();
  for (const t of tasks) {
    const ch = t.channel || "Other";
    const row = byChannel.get(ch) ?? { total: 0, done: 0 };
    row.total += 1;
    if (t.status === "completed") row.done += 1;
    byChannel.set(ch, row);
  }
  const channelRows = Array.from(byChannel.entries()).map(([channel, v]) => ({ channel, ...v }));

  const system = `You are a senior growth marketer doing a campaign retrospective. Be concise, evidence-based, and practical.`;
  const prompt = `Evaluate this campaign and return JSON.

Business: ${business.name} (${business.industry})
Campaign: ${campaign.title}
Goal: ${campaign.goal ?? ""}
Expected outcome: ${campaign.expected_outcome ?? ""}
Target channels: ${(campaign.target_channels ?? []).join(", ") || "(unspecified)"}

Missions completed (${completed.length} of ${tasks.length}):
${completed.map((t: any) => `- ${t.title} [${t.channel ?? "?"}]`).join("\n") || "(none yet)"}

Channel coverage:
${channelRows.map((r) => `${r.channel}: ${r.done}/${r.total}`).join("\n") || "(no missions)"}

Return ONLY JSON:
{
  "headline": "1 sentence summary of where the campaign stands",
  "wins": ["..."],
  "gaps": ["..."],
  "missed_channels": ["..."],
  "next_moves": [{ "title": "...", "why": "..." }]
}`;

  let payload: any = null;
  try {
    payload = await callGemini({ system, prompt, maxOutputTokens: 1800, temperature: 0.35 });
  } catch (err) {
    console.warn("Campaign performance AI failed:", err instanceof Error ? err.message : err);
  }
  if (!isRecord(payload)) {
    payload = {
      headline: `${completed.length} of ${tasks.length} missions complete.`,
      wins: completed.slice(0, 3).map((t: any) => t.title),
      gaps: tasks.filter((t: any) => t.status !== "completed").slice(0, 3).map((t: any) => t.title),
      missed_channels: (campaign.target_channels ?? []).filter((ch: string) => !channelRows.find((r) => r.channel === ch && r.done > 0)),
      next_moves: [],
    };
  }

  const summary = {
    headline: asStr((payload as any).headline, ""),
    wins: asArr((payload as any).wins).map((x) => asStr(x, "")).filter(Boolean),
    gaps: asArr((payload as any).gaps).map((x) => asStr(x, "")).filter(Boolean),
    missed_channels: asArr((payload as any).missed_channels).map((x) => asStr(x, "")).filter(Boolean),
    next_moves: asArr((payload as any).next_moves).map((x) => {
      const r = isRecord(x) ? x : {};
      return { title: asStr(r.title, ""), why: asStr(r.why, "") };
    }).filter((m) => m.title),
    channels: channelRows,
    completed: completed.length,
    total: tasks.length,
  };

  await supabase
    .from("campaigns")
    .update({ performance_summary: summary, last_evaluated_at: new Date().toISOString() })
    .eq("id", campaignId);

  return summary;
}