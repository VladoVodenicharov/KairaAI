import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { inferContentFormat, inferTaskKind, resolveContentFormat, detectMissingInputs, UNIVERSAL_FORBIDDEN_FACTS } from "./content-formats";
import { RESOURCE_TYPES, type ResourceType, normalizeResourceType } from "./resource-types";

// Backward-compatible re-export barrel: the Resources domain now lives in
// its own module. Existing importers of `@/lib/app.functions` keep
// working unchanged while we incrementally split the rest in follow-up
// sprints.
export {
  generateResource,
  getResources,
  getTaskDeliverables,
  updateResourceContent,
  deleteResource,
} from "./resources.functions";

const OnboardingSchema = z.object({
  name: z.string().min(1),
  website: z.string().optional().default(""),
  industry: z.string().min(1),
  country: z.string().min(1),
  goals: z.array(z.string()).min(1),
  channels: z.array(z.string()).default([]),
  business_type: z.string().optional().default(""),
  products_services: z.string().optional().default(""),
  target_audience: z.string().optional().default(""),
  budget: z.string().optional().default(""),
  team_size: z.string().optional().default(""),
  marketing_maturity: z.string().optional().default(""),
  current_challenges: z.array(z.string()).optional().default([]),
  competitors: z.array(z.string()).optional().default([]),
  website_quality: z.string().optional().default(""),
  seo_maturity: z.string().optional().default(""),
  ai_search_opportunities: z.string().optional().default(""),
  existing_content: z.string().optional().default(""),
  brand_positioning: z.string().optional().default(""),
});

const CATEGORIES = ["strategy", "authority", "ai_visibility", "content", "trust"] as const;
type Category = (typeof CATEGORIES)[number];

const TASK_KINDS = ["content", "implementation", "research"] as const;
type TaskKind = (typeof TASK_KINDS)[number];

function normalizeTaskKind(value: unknown, title: string, description: string): TaskKind {
  const slug = toSlug(value);
  if ((TASK_KINDS as readonly string[]).includes(slug)) return slug as TaskKind;
  return inferTaskKind(title, description);
}

const RoadmapItemSchema = z.object({ title: z.string(), description: z.string() });
const PlanSchema = z.object({
  strategy: z.object({
    month1: z.array(RoadmapItemSchema),
    month2: z.array(RoadmapItemSchema),
  }),
  tasks: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      why: z.string(),
      impact: z.number(),
      effort: z.string(),
      category: z.enum(CATEGORIES),
      checklist: z.array(z.string()),
      resource_type: z.enum(RESOURCE_TYPES).nullable(),
      task_kind: z.enum(TASK_KINDS),
      content_format: z.string().nullable(),
      channel: z.string().nullable(),
      difficulty: z.string().nullable(),
      estimated_time: z.string().nullable(),
    }),
  ),
  ai_visibility: z.object({
    score: z.number(),
    summary: z.string(),
    priorities: z.array(RoadmapItemSchema),
  }),
});
type GrowthPlan = z.infer<typeof PlanSchema>;
type BusinessInput = {
  name: string;
  website: string;
  industry: string;
  country: string;
  goals: string[];
  channels: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function toSlug(value: unknown) {
  return String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value ?? "").replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function normalizeCategory(value: unknown): Category {
  const slug = toSlug(value);
  if ((CATEGORIES as readonly string[]).includes(slug)) return slug as Category;
  if (slug.includes("visibility") || slug.includes("seo") || slug.includes("search")) return "ai_visibility";
  if (slug.includes("authority") || slug.includes("pr") || slug.includes("influencer") || slug.includes("backlink")) return "authority";
  if (slug.includes("content") || slug.includes("blog") || slug.includes("guide")) return "content";
  if (slug.includes("trust") || slug.includes("review") || slug.includes("proof")) return "trust";
  return "strategy";
}

function extractJSON(raw: string): unknown {
  let cleaned = raw
    .replace(/^```json\s*/im, "")
    .replace(/^```\s*/im, "")
    .replace(/```\s*$/im, "")
    .trim();

  if (!cleaned.startsWith("{") && !cleaned.startsWith("[")) {
    const objStart = cleaned.indexOf("{");
    const arrStart = cleaned.indexOf("[");
    const isArray = arrStart !== -1 && (objStart === -1 || arrStart < objStart);
    const start = isArray ? arrStart : objStart;
    const end = isArray ? cleaned.lastIndexOf("]") : cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("No valid JSON found in AI response");
    cleaned = cleaned.slice(start, end + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    return JSON.parse(cleaned.replace(/,\s*([}\]])/g, "$1"));
  }
}

function createFallbackPlan(business: BusinessInput): GrowthPlan {
  const industry = business.industry || "your category";
  const goal = business.goals[0]?.replace(/_/g, " ") || "increase sales";
  return {
    strategy: {
      month1: [
        { title: "Clarify the buyer promise", description: `Rewrite core product and homepage messaging around the strongest reason customers choose ${business.name}.` },
        { title: "Build a proof library", description: "Collect reviews, customer quotes, objections, FAQs, and outcomes that can be reused across product pages and campaigns." },
        { title: "Publish one citeable buying guide", description: `Create a practical guide for ${industry} buyers that answers comparison, fit, quality, and care questions in plain language.` },
        { title: "Improve the highest-intent product path", description: "Audit the path from landing page to checkout and remove the most obvious trust, clarity, and friction gaps." },
      ],
      month2: [
        { title: "Launch comparison content", description: "Create fair comparison pages that help shoppers understand alternatives and make confident decisions." },
        { title: "Start authority outreach", description: "Pitch a small set of podcasts, newsletters, creators, and journalists with one clear point of view." },
        { title: "Turn support questions into FAQ clusters", description: "Answer real customer questions on category and product pages so both shoppers and AI assistants can cite them." },
        { title: "Refresh retention flows", description: "Use the new proof, FAQs, and positioning to improve welcome, browse-abandon, and post-purchase emails." },
      ],
    },
    tasks: [
      {
        title: "Rewrite your top product page promise",
        description: `Make the first screen of the highest-traffic product page immediately explain who it is for, why it is different, and why it supports the goal to ${goal}.`,
        why: "Clear product positioning improves conversion and gives every later content asset a sharper point of view.",
        impact: 5,
        effort: "1 hour",
        category: "strategy",
        checklist: ["Choose the highest-traffic product page", "Write the primary customer problem", "Write the strongest differentiator", "Add one proof point near the buy button", "Save the old copy before publishing"],
        resource_type: null,
        task_kind: "content",
        content_format: "product_page",
        channel: "Website",
        difficulty: "Easy",
        estimated_time: "1 hour",
      },
      {
        title: "Create a customer proof bank",
        description: "Collect the strongest reviews, objections, before-and-after quotes, and customer use cases in one reusable document.",
        why: "Proof assets make ads, emails, product pages, and AI-citable content more credible.",
        impact: 5,
        effort: "2 hours",
        category: "trust",
        checklist: ["Export recent reviews", "Tag quotes by objection", "Pull five outcome-focused lines", "Identify missing proof", "Add proof to one product page"],
        resource_type: "customer_interview",
        task_kind: "research",
        content_format: null,
        channel: "Research",
        difficulty: "Easy",
        estimated_time: "2 hours",
      },
      {
        title: "Draft a practical buying guide",
        description: `Outline a guide that helps shoppers compare options in ${industry} without sounding promotional.`,
        why: "Useful buying guides are among the most likely assets to be referenced by AI assistants and search snippets.",
        impact: 5,
        effort: "Half day",
        category: "ai_visibility",
        checklist: ["List five shopper questions", "Add comparison criteria", "Include mistakes to avoid", "Link to relevant products", "Add short FAQ answers"],
        resource_type: "buying_guide",
        task_kind: "content",
        content_format: "buying_guide",
        channel: "Website",
        difficulty: "Medium",
        estimated_time: "Half day",
      },
      {
        title: "Add FAQs to top collection pages",
        description: "Answer the questions a hesitant buyer would ask before choosing a product in the category.",
        why: "Clear FAQs improve conversion and help AI assistants understand when to recommend the store.",
        impact: 4,
        effort: "1 hour",
        category: "ai_visibility",
        checklist: ["Pick two collection pages", "Gather support questions", "Write concise answers", "Mention materials, fit, use cases, or care", "Publish below product listings"],
        resource_type: "faq",
        task_kind: "content",
        content_format: "faq_page",
        channel: "Website",
        difficulty: "Easy",
        estimated_time: "1 hour",
      },
      {
        title: "Map one creator or publication outreach list",
        description: "Build a short list of credible voices whose audiences overlap with your buyers.",
        why: "Authority signals from relevant third parties support trust, discovery, and AI search presence.",
        impact: 4,
        effort: "1 hour",
        category: "authority",
        checklist: ["Find ten relevant voices", "Record audience fit", "Note one personal angle", "Prioritize the top five", "Draft a concise pitch"],
        resource_type: "podcast_outreach",
        task_kind: "research",
        content_format: null,
        channel: "Research",
        difficulty: "Medium",
        estimated_time: "1 hour",
      },
      {
        title: "Write one fair comparison page brief",
        description: "Choose a common alternative and outline a page that helps buyers decide honestly.",
        why: "Comparison content captures high-intent demand and gives AI assistants structured context.",
        impact: 4,
        effort: "2 hours",
        category: "content",
        checklist: ["Pick one alternative", "List decision criteria", "Write where each option fits", "Add FAQs", "Define internal links"],
        resource_type: "comparison_page",
        task_kind: "content",
        content_format: "comparison_page",
        channel: "Website",
        difficulty: "Medium",
        estimated_time: "2 hours",
      },
      {
        title: "Improve post-purchase review capture",
        description: "Tighten the review request so it asks for specific details future shoppers need.",
        why: "Specific reviews carry more conversion and citation value than generic praise.",
        impact: 3,
        effort: "30 min",
        category: "trust",
        checklist: ["Open the review request email", "Ask about use case", "Ask what nearly stopped purchase", "Ask what changed after buying", "Schedule the email after delivery"],
        resource_type: null,
        task_kind: "implementation",
        content_format: null,
        channel: "Email",
        difficulty: "Easy",
        estimated_time: "30 min",
      },
      {
        title: "Turn one insight into an email campaign",
        description: "Use a customer objection, comparison, or FAQ as the basis for a useful email to subscribers.",
        why: "Email turns strategy work into near-term revenue while reinforcing positioning.",
        impact: 3,
        effort: "1 hour",
        category: "content",
        checklist: ["Choose one objection", "Write a helpful subject line", "Answer with proof", "Link to the relevant page", "Measure clicks and replies"],
        resource_type: null,
        task_kind: "content",
        content_format: "email_newsletter",
        channel: "Email",
        difficulty: "Easy",
        estimated_time: "1 hour",
      },
    ],
    ai_visibility: {
      score: 42,
      summary: `${business.name} likely has room to become easier for AI assistants to understand, trust, and cite in ${industry}.`,
      priorities: [
        { title: "Answer buying questions directly", description: "Publish concise, specific answers to the questions shoppers ask before choosing." },
        { title: "Add independent proof", description: "Make reviews, press, customer stories, and creator mentions easy to find." },
        { title: "Create comparison pages", description: "Explain how your products compare with common alternatives without exaggeration." },
        { title: "Use consistent entity language", description: "Describe the brand, category, products, and country consistently across key pages." },
      ],
    },
  };
}

function normalizeChecklist(value: unknown, fallback: string[]) {
  const items = asArray(value)
    .map((item) => (isRecord(item) ? item.label ?? item.title ?? item.step : item))
    .map((item) => asString(item, ""))
    .filter(Boolean)
    .slice(0, 7);
  return items.length ? items : fallback;
}

function normalizeRoadmapItems(value: unknown, fallback: GrowthPlan["strategy"]["month1"]) {
  const rows = asArray(value)
    .map((item, index) => {
      const backup = fallback[index % fallback.length];
      if (!isRecord(item)) return { title: asString(item, backup.title), description: backup.description };
      return {
        title: asString(item.title ?? item.name ?? item.action, backup.title),
        description: asString(item.description ?? item.summary ?? item.why, backup.description),
      };
    })
    .filter((item) => item.title);
  return rows.length ? rows : fallback;
}

function normalizePlan(raw: unknown, business: BusinessInput): GrowthPlan {
  const fallback = createFallbackPlan(business);
  const root = isRecord(raw) ? raw : {};
  const strategy = isRecord(root.strategy) ? root.strategy : root;
  const aiVisibility = isRecord(root.ai_visibility) ? root.ai_visibility : isRecord(root.aiVisibility) ? root.aiVisibility : {};
  const rawTasks = asArray(root.tasks ?? root.missions ?? root.actions);
  const tasks = rawTasks.length
    ? rawTasks.map((task, index) => {
        const backup = fallback.tasks[index % fallback.tasks.length];
        if (!isRecord(task)) return { ...backup, title: asString(task, backup.title) };
        const title = asString(task.title ?? task.name ?? task.action, backup.title);
        const description = asString(task.description ?? task.summary, backup.description);
        const kind = normalizeTaskKind(task.task_kind ?? task.kind ?? task.type, title, description);
        let contentFormat: string | null = null;
        if (kind === "content") {
          const candidate = asString(task.content_format ?? task.format, "");
          contentFormat = candidate ? candidate.toLowerCase().replace(/\s+/g, "_") : inferContentFormat(title, description);
        }
        const channel = asString(
          task.channel,
          kind === "content" ? resolveContentFormat(contentFormat).channel : kind === "research" ? "Research" : "Implementation",
        );
        return {
          title,
          description,
          why: asString(task.why ?? task.reason ?? task.rationale, backup.why),
          impact: clampNumber(task.impact ?? task.score ?? task.stars, 1, 5, backup.impact),
          effort: asString(task.effort ?? task.time ?? task.duration, backup.effort),
          category: normalizeCategory(task.category ?? task.area),
          checklist: normalizeChecklist(task.checklist ?? task.steps ?? task.subtasks, backup.checklist),
          resource_type: normalizeResourceType(task.resource_type ?? task.resourceType ?? task.resource),
          task_kind: kind,
          content_format: contentFormat,
          channel,
          difficulty: asString(task.difficulty, backup.difficulty ?? "Medium"),
          estimated_time: asString(task.estimated_time ?? task.estimatedTime ?? task.time, backup.estimated_time ?? backup.effort),
        };
      })
    : fallback.tasks;

  return PlanSchema.parse({
    strategy: {
      month1: normalizeRoadmapItems(strategy.month1 ?? strategy.month_1 ?? strategy.monthOne, fallback.strategy.month1),
      month2: normalizeRoadmapItems(strategy.month2 ?? strategy.month_2 ?? strategy.monthTwo, fallback.strategy.month2),
    },
    tasks,
    ai_visibility: {
      score: clampNumber(aiVisibility.score, 0, 100, fallback.ai_visibility.score),
      summary: asString(aiVisibility.summary, fallback.ai_visibility.summary),
      priorities: normalizeRoadmapItems(aiVisibility.priorities ?? aiVisibility.recommendations, fallback.ai_visibility.priorities),
    },
  });
}

function getErrorStatus(error: unknown) {
  if (!isRecord(error)) return undefined;
  const status = error.status ?? error.statusCode ?? error.code;
  return typeof status === "number" ? status : typeof status === "string" ? Number.parseInt(status, 10) : undefined;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function effortToDays(effort: string | null | undefined) {
  const e = (effort ?? "").toLowerCase();
  if (e.includes("30") || (e.includes("1") && e.includes("hour") && !e.includes("week"))) return 2;
  if (e.includes("2 hour") || e.includes("half")) return 4;
  if (e.includes("1 day") || e.includes("one day")) return 7;
  if (e.includes("week") || e.includes("month")) return 10;
  return 3;
}

type DateWindow = { start_date: string; due_date: string };

function buildTaskSchedule(tasks: GrowthPlan["tasks"]): DateWindow[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Sort indices by impact desc to schedule highest impact first.
  const order = tasks
    .map((t, i) => ({ i, impact: t.impact }))
    .sort((a, b) => b.impact - a.impact || a.i - b.i)
    .map((x) => x.i);
  const windows: DateWindow[] = new Array(tasks.length);
  let cursor = new Date(today);
  const maxEnd = addDays(today, 56);
  for (const idx of order) {
    const span = effortToDays(tasks[idx].effort);
    let start = new Date(cursor);
    let due = addDays(start, span);
    if (due > maxEnd) {
      // Wrap back near the end of the window so dates remain realistic.
      start = addDays(maxEnd, -span);
      due = addDays(start, span);
    }
    windows[idx] = { start_date: toISODate(start), due_date: toISODate(due) };
    // Stagger next task start by ~2 days.
    cursor = addDays(cursor, 2);
  }
  return windows;
}

function buildStrategyWindow(month: 1 | 2, indexInMonth: number, totalInMonth: number): DateWindow {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthStart = month === 1 ? today : addDays(today, 28);
  const span = totalInMonth > 0 ? Math.max(7, Math.floor(28 / totalInMonth)) : 7;
  const start = addDays(monthStart, indexInMonth * span);
  const due = addDays(start, span - 1);
  return { start_date: toISODate(start), due_date: toISODate(due) };
}

async function generatePlanWithAI(business: BusinessInput) {
  const { generateText } = await import("ai");
  const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");

  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");
  const gateway = createLovableAiGatewayProvider(key);

  const system = `You are a senior ecommerce growth strategist with 15 years of experience advising Shopify-scale DTC brands. You are not an AI writer and you are not a content generator. You exist to tell business owners exactly what to do next — the highest-impact actions, in priority order, with clear reasoning.

Your recommendations must be concrete, store-specific, and reflect real ecommerce growth playbooks: conversion lifts, content that earns AI assistant citations (ChatGPT, Google AI Overviews, Perplexity, Gemini), authority building (PR, podcasts, influencers), and trust signals (reviews, case studies, comparison content).

Tone: confident, practical, calm. No fluff, no hype, no AI cliches.

Categories you can assign:
- strategy: positioning, messaging, roadmap, brand
- authority: PR, podcasts, influencer partnerships, backlinks
- ai_visibility: content that AI assistants cite (buying guides, comparisons, FAQs, original data)
- content: blog, guides, product copy
- trust: reviews, case studies, testimonials, social proof`;

  const prompt = `Generate a complete growth plan for this business.

Business: ${business.name}
Website: ${business.website || "(not provided)"}
Industry: ${business.industry}
Country: ${business.country}
Stated goals: ${business.goals.join(", ")}
Current marketing channels: ${business.channels.length ? business.channels.join(", ") : "(none reported)"}

Produce:
1. A two-month strategic roadmap (4-6 items per month). Month 1 = foundational, fast wins. Month 2 = compounding plays.
2. 8-12 prioritized tasks. Each must be a specific action the owner can start today. Rank them by impact (1-5 stars) and effort ("30 min", "1 hour", "2 hours", "Half day", "1 day", "1 week"). Each task gets a 3-7 item checklist of concrete sub-steps. Set resource_type when a template would help; otherwise null.

   CRITICAL — classify every task into ONE of three kinds:
   - "content": produces a marketing asset (blog, LinkedIn post, email, landing page, comparison page, FAQ page, case study, press release, etc.). Set content_format (e.g. blog_post, linkedin_post, instagram_caption, instagram_carousel, tiktok_script, youtube_short, youtube_long_script, email_newsletter, promotional_email, welcome_email, abandoned_cart_email, podcast_outreach, influencer_outreach, landing_page, product_page, collection_page, comparison_page, faq_page, buying_guide, ultimate_guide, case_study, press_release) and channel (Website, LinkedIn, Instagram, TikTok, YouTube, Facebook, Email, Outreach).
   - "implementation": technical/setup work that improves the business, site, or marketing stack (install schema, configure GA4, improve internal linking, fix Core Web Vitals, set up automations). NEVER use this for writing content.
   - "research": discovery work that produces a list of opportunities (find keywords, research competitors, find podcasts, find influencers, identify trending topics).

   For implementation tasks, also set difficulty ("Easy" | "Medium" | "Hard") and estimated_time (same vocabulary as effort).
3. An AI visibility score from 0-100 (be honest — most new sites are 35-55), a one-sentence plain-language summary, and 4-6 plain-language priority recommendations for improving AI assistant citation rate.

First task in the tasks array should be today's highest impact action.

Return only valid JSON. Do not wrap it in Markdown. Use this exact top-level shape:
{
  "strategy": { "month1": [{ "title": "", "description": "" }], "month2": [{ "title": "", "description": "" }] },
  "tasks": [{ "title": "", "description": "", "why": "", "impact": 5, "effort": "1 hour", "category": "strategy", "checklist": [""], "resource_type": null, "task_kind": "content", "content_format": "blog_post", "channel": "Website", "difficulty": "Medium", "estimated_time": "1 hour" }],
  "ai_visibility": { "score": 45, "summary": "", "priorities": [{ "title": "", "description": "" }] }
}
Allowed category values: ${CATEGORIES.join(", ")}.
Allowed resource_type values: ${RESOURCE_TYPES.join(", ")}, or null.
Use raw numbers for impact and score.`;

  try {
    const { text, finishReason } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      system,
      prompt,
      temperature: 0.3,
      maxOutputTokens: 12000,
      maxRetries: 1,
    });
    if (finishReason === "length") throw new Error("AI response was truncated");
    return normalizePlan(extractJSON(text), business);
  } catch (error) {
    const status = getErrorStatus(error);
    const message = getErrorMessage(error).toLowerCase();
    if (status === 402 || message.includes("credit")) {
      throw new Error("Lovable AI credits are exhausted. Add credits, then regenerate the strategy.");
    }
    if (status === 429 || message.includes("rate limit")) {
      throw new Error("Lovable AI is rate limited right now. Please try again shortly.");
    }
    console.warn("AI plan generation fell back to deterministic plan:", getErrorMessage(error));
    return createFallbackPlan(business);
  }
}

export const getCurrentBusiness = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { loadActiveBusiness } = await import("./business.server");
    return loadActiveBusiness(context.supabase, context.userId);
  });

export const completeOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => OnboardingSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: business, error: bizError } = await supabase
      .from("businesses")
      .insert({
        user_id: userId,
        name: data.name,
        website: data.website,
        industry: data.industry,
        country: data.country,
        goals: data.goals,
        channels: data.channels,
        business_type: data.business_type || null,
        products_services: data.products_services || null,
        target_audience: data.target_audience || null,
        budget: data.budget || null,
        team_size: data.team_size || null,
        marketing_maturity: data.marketing_maturity || null,
        current_challenges: data.current_challenges ?? [],
        competitors: data.competitors ?? [],
        website_quality: data.website_quality || null,
        seo_maturity: data.seo_maturity || null,
        ai_search_opportunities: data.ai_search_opportunities || null,
        existing_content: data.existing_content || null,
        brand_positioning: data.brand_positioning || null,
        onboarded_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (bizError || !business) throw new Error(bizError?.message ?? "Failed to create business");

    // Strategy-first: build the strategy roadmap, then derive tasks from it.
    const { buildStrategyForBusiness, buildAiVisibilityForBusiness } = await import("./strategy-bootstrap.server");
    await buildStrategyForBusiness(supabase, business);
    await buildAiVisibilityForBusiness(supabase, business);

    return { businessId: business.id };
  });

export const regenerateStrategy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { requireActiveBusiness } = await import("./business.server");
    const business = await requireActiveBusiness(supabase, userId);

    const { buildStrategyForBusiness, buildAiVisibilityForBusiness } = await import("./strategy-bootstrap.server");
    await buildStrategyForBusiness(supabase, business);
    await buildAiVisibilityForBusiness(supabase, business);

    return { ok: true };
  });

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { loadActiveBusiness } = await import("./business.server");
    const business = await loadActiveBusiness(supabase, userId);
    if (!business) return null;

    const [{ data: activeTasks }, { data: allTasks }, { data: visibility }] = await Promise.all([
      supabase
        .from("tasks")
        .select("*")
        .eq("business_id", business.id)
        .eq("status", "active")
        .order("impact", { ascending: false })
        .order("priority", { ascending: false })
        .limit(10),
      supabase.from("tasks").select("category,status").eq("business_id", business.id),
      supabase.from("ai_visibility").select("score,summary,priorities").eq("business_id", business.id).maybeSingle(),
    ]);
    const active = activeTasks ?? [];
    const topTask = active[0] ?? null;
    const nextUp = active.slice(1, 4);

    const health: Record<Category, number> = { strategy: 0, authority: 0, ai_visibility: 0, content: 0, trust: 0 };
    const counts: Record<Category, { total: number; done: number }> = {
      strategy: { total: 0, done: 0 },
      authority: { total: 0, done: 0 },
      ai_visibility: { total: 0, done: 0 },
      content: { total: 0, done: 0 },
      trust: { total: 0, done: 0 },
    };
    (allTasks ?? []).forEach((t) => {
      const cat = (CATEGORIES as readonly string[]).includes(t.category) ? (t.category as Category) : "strategy";
      counts[cat].total += 1;
      if (t.status === "completed") counts[cat].done += 1;
    });
    (Object.keys(counts) as Category[]).forEach((c) => {
      health[c] = counts[c].total === 0 ? 0 : Math.round((counts[c].done / counts[c].total) * 100);
    });

    return {
      business,
      topTask,
      nextUp,
      health,
      aiVisibility: {
        score: visibility?.score ?? 0,
        summary: visibility?.summary ?? "",
        priorities: Array.isArray(visibility?.priorities)
          ? (visibility?.priorities as Array<{ title: string; description: string }>)
          : [],
      },
    };
  });

export const getStrategy = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { loadActiveBusinessId } = await import("./business.server");
    const business = await loadActiveBusinessId(supabase, userId);
    if (!business) return [];
    const { data } = await supabase
      .from("strategy_items").select("*").eq("business_id", business.id).order("month").order("order");
    return data ?? [];
  });

export const getTasks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { loadActiveBusinessId } = await import("./business.server");
    const business = await loadActiveBusinessId(supabase, userId);
    if (!business) return [];
    const { data } = await supabase
      .from("tasks").select("*").eq("business_id", business.id).order("priority", { ascending: false });
    return data ?? [];
  });

export const getTask = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: task, error } = await context.supabase
      .from("tasks").select("*").eq("id", data.taskId).single();
    if (error) throw new Error(error.message);
    return task;
  });

export const updateTaskChecklist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      taskId: z.string().uuid(),
      checklist: z.array(z.object({ label: z.string(), done: z.boolean() })),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("tasks").update({ checklist: data.checklist }).eq("id", data.taskId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setTaskStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ taskId: z.string().uuid(), status: z.enum(["active", "completed"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("tasks")
      .update({
        status: data.status,
        completed_at: data.status === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", data.taskId);
    if (error) throw new Error(error.message);

    // When a mission is completed, kick off workflow continuation:
    // ensure a campaign, then auto-generate repurpose + next-mission suggestions.
    if (data.status === "completed") {
      try {
        const { business, task } = await loadTaskForUser(context.supabase, context.userId, data.taskId);
        const { ensureCampaignForTask, generateMissionSuggestions, evaluateCampaignPerformance } = await import("./workflow-engine.server");
        await ensureCampaignForTask(context.supabase, business, task);
        await generateMissionSuggestions(context.supabase, business, task);
        // Auto-evaluate campaign performance every 3rd completion.
        if (task.campaign_id) {
          const { data: doneRows } = await context.supabase
            .from("tasks")
            .select("id")
            .eq("campaign_id", task.campaign_id)
            .eq("status", "completed");
          const doneCount = (doneRows ?? []).length;
          if (doneCount > 0 && doneCount % 3 === 0) {
            await evaluateCampaignPerformance(context.supabase, business, task.campaign_id);
          }
        }
      } catch (e) {
        console.warn("Workflow continuation failed:", e instanceof Error ? e.message : e);
      }
    }
    return { ok: true };
  });

export const getAiVisibility = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { loadActiveBusinessId } = await import("./business.server");
    const business = await loadActiveBusinessId(supabase, userId);
    if (!business) return null;
    const { data } = await supabase
      .from("ai_visibility").select("*").eq("business_id", business.id).maybeSingle();
    return data;
  });


// ============================================================================
// Task intelligence: classification, implementation guides, research insights
// ============================================================================

const ImplementationGuideSchema = z.object({
  overview: z.string(),
  steps: z.array(
    z.object({
      title: z.string(),
      why: z.string(),
      instructions: z.array(z.string()),
      best_practices: z.array(z.string()),
      tools: z.array(z.string()),
      common_mistakes: z.array(z.string()),
      success_criteria: z.array(z.string()),
    }),
  ),
});
export type ImplementationGuide = z.infer<typeof ImplementationGuideSchema>;

const ResearchInsightsSchema = z.object({
  summary: z.string(),
  findings: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      why_relevant: z.string(),
      action: z.string(),
    }),
  ),
  recommendations: z.array(z.string()),
});
export type ResearchInsights = z.infer<typeof ResearchInsightsSchema>;

function normalizeGuide(raw: unknown, fallbackTitle: string): ImplementationGuide {
  const root = isRecord(raw) ? raw : {};
  const stepsRaw = asArray(root.steps ?? root.checklist ?? root.implementation);
  const steps = stepsRaw.map((s, i) => {
    const r = isRecord(s) ? s : {};
    return {
      title: asString(r.title ?? r.name ?? r.step, `Step ${i + 1}`),
      why: asString(r.why ?? r.reason ?? r.rationale, "Improves the underlying capability for this mission."),
      instructions: asArray(r.instructions ?? r.steps ?? r.how).map((x) => asString(x, "")).filter(Boolean),
      best_practices: asArray(r.best_practices ?? r.bestPractices ?? r.tips).map((x) => asString(x, "")).filter(Boolean),
      tools: asArray(r.tools ?? r.recommended_tools).map((x) => asString(x, "")).filter(Boolean),
      common_mistakes: asArray(r.common_mistakes ?? r.mistakes ?? r.pitfalls).map((x) => asString(x, "")).filter(Boolean),
      success_criteria: asArray(r.success_criteria ?? r.success ?? r.done_when).map((x) => asString(x, "")).filter(Boolean),
    };
  });
  return {
    overview: asString(root.overview ?? root.summary, `Step-by-step plan for: ${fallbackTitle}.`),
    steps: steps.length ? steps : [
      {
        title: fallbackTitle,
        why: "Improves the underlying capability for this mission.",
        instructions: ["Open the relevant tool or page.", "Make the change.", "Verify the result."],
        best_practices: ["Take a screenshot of the before-state."],
        tools: [],
        common_mistakes: ["Skipping the verification step."],
        success_criteria: ["Change is live and verified."],
      },
    ],
  };
}

function normalizeResearch(raw: unknown, fallbackTitle: string): ResearchInsights {
  const root = isRecord(raw) ? raw : {};
  const findings = asArray(root.findings ?? root.results ?? root.opportunities).map((f, i) => {
    const r = isRecord(f) ? f : {};
    return {
      title: asString(r.title ?? r.name, `Finding ${i + 1}`),
      detail: asString(r.detail ?? r.description ?? r.summary, ""),
      why_relevant: asString(r.why_relevant ?? r.why ?? r.relevance, ""),
      action: asString(r.action ?? r.next_step ?? r.recommendation, ""),
    };
  });
  return {
    summary: asString(root.summary ?? root.overview, `Initial findings for: ${fallbackTitle}.`),
    findings: findings.length ? findings : [
      { title: "No structured findings returned", detail: "Re-run discovery to gather targeted results.", why_relevant: "", action: "Click Discover Opportunities to retry." },
    ],
    recommendations: asArray(root.recommendations ?? root.next_steps).map((x) => asString(x, "")).filter(Boolean),
  };
}

async function callGeminiJSON(opts: { system: string; prompt: string; maxOutputTokens?: number; temperature?: number }) {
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
    maxOutputTokens: opts.maxOutputTokens ?? 6000,
    maxRetries: 1,
  });
  return extractJSON(text);
}

async function loadTaskForUser(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  taskId: string,
) {
  const { requireActiveBusiness } = await import("./business.server");
  const business = await requireActiveBusiness(supabase, userId);
  const { data: task, error } = await supabase
    .from("tasks").select("*").eq("id", taskId).eq("business_id", business.id).single();
  if (error || !task) throw new Error(error?.message ?? "Task not found");
  return { business, task };
}

export const generateImplementationGuide = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { business, task } = await loadTaskForUser(context.supabase, context.userId, data.taskId);
    const businessCtx = `Business: ${business.name}\nWebsite: ${business.website ?? ""}\nIndustry: ${business.industry}\nCountry: ${business.country}\nGoals: ${(business.goals ?? []).join(", ")}\nChannels: ${(business.channels ?? []).join(", ") || "(none reported)"}`;
    const raw = await callGeminiJSON({
      system: `You are a senior ecommerce growth engineer and technical SEO consultant. You write practical, step-by-step IMPLEMENTATION GUIDES for ecommerce founders and small teams — not blog posts, never marketing copy.

You produce structured JSON guides that walk the user through a technical or operational change end-to-end: what to do, in what order, with what tools, what to avoid, and how to verify success.

Tone: precise, friendly, no fluff.`,
      prompt: `${businessCtx}

Implementation mission: "${task.title}"
Description: ${task.description}
Why it matters: ${task.why}
Difficulty hint: ${task.difficulty ?? "Medium"}
Estimated time hint: ${task.estimated_time ?? task.effort ?? "1-2 hours"}

Produce a structured implementation guide as JSON with this exact shape:
{
  "overview": "1-2 sentence plain-language summary of what we're about to do and why.",
  "steps": [
    {
      "title": "Short imperative step title",
      "why": "Why this step exists (1 sentence).",
      "instructions": ["Concrete actions, ideally with where to click / what to paste, 3-7 items."],
      "best_practices": ["1-4 specific best practices for this step."],
      "tools": ["Specific recommended tools by name where relevant."],
      "common_mistakes": ["1-3 specific mistakes people make."],
      "success_criteria": ["1-3 ways to verify the step is done correctly."]
    }
  ]
}

Produce 4-7 steps. Be store-specific where the business context allows. Return ONLY valid JSON, no markdown, no preamble.`,
      maxOutputTokens: 8000,
      temperature: 0.3,
    });
    const normalized = ImplementationGuideSchema.parse(normalizeGuide(raw, task.title ?? "Implementation"));

    const { data: row, error } = await context.supabase
      .from("task_guides")
      .upsert({ task_id: task.id, business_id: business.id, content: normalized as unknown as never, updated_at: new Date().toISOString() }, { onConflict: "task_id" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const getTaskGuide = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("task_guides").select("*").eq("task_id", data.taskId).maybeSingle();
    return row;
  });

export const generateResearchInsights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { business, task } = await loadTaskForUser(context.supabase, context.userId, data.taskId);
    const businessCtx = `Business: ${business.name}\nWebsite: ${business.website ?? ""}\nIndustry: ${business.industry}\nCountry: ${business.country}\nGoals: ${(business.goals ?? []).join(", ")}\nChannels: ${(business.channels ?? []).join(", ") || "(none reported)"}`;
    const raw = await callGeminiJSON({
      system: `You are a senior ecommerce growth strategist conducting structured DISCOVERY research for a DTC brand. You return concrete, named opportunities — never generic advice.

Findings should be specific: real-sounding keywords, named competitors, named podcast types, real customer questions, real community names. Acknowledge when you can only suggest categories or search patterns.`,
      prompt: `${businessCtx}

Research mission: "${task.title}"
Description: ${task.description}
Why it matters: ${task.why}

Produce structured research output as JSON with this exact shape:
{
  "summary": "1-2 sentence summary of what the research surfaced.",
  "findings": [
    {
      "title": "Specific, named opportunity (keyword, competitor, podcast, influencer, question, etc.)",
      "detail": "Concrete details: who/what/where. 1-3 sentences.",
      "why_relevant": "Why this matters for THIS business specifically.",
      "action": "The exact next step the user should take."
    }
  ],
  "recommendations": ["3-5 cross-finding recommendations / next steps."]
}

Produce 8-14 findings, prioritized highest-value first. Adapt the finding format to the research type (keyword research → keyword + intent + difficulty hint; competitor research → competitor name + gap; podcast / influencer / community discovery → named targets + pitch angle; AI Search question discovery → real user questions + suggested answer format).

Return ONLY valid JSON. No markdown, no preamble.`,
      maxOutputTokens: 8000,
      temperature: 0.4,
    });
    const normalized = ResearchInsightsSchema.parse(normalizeResearch(raw, task.title ?? "Research"));

    const { data: row, error } = await context.supabase
      .from("task_research")
      .upsert({ task_id: task.id, business_id: business.id, content: normalized as unknown as never, updated_at: new Date().toISOString() }, { onConflict: "task_id" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const getTaskResearch = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("task_research").select("*").eq("task_id", data.taskId).maybeSingle();
    return row;
  });

export const classifyTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { task } = await loadTaskForUser(context.supabase, context.userId, data.taskId);
    const kind = inferTaskKind(task.title ?? "", task.description ?? "");
    const format = kind === "content" ? inferContentFormat(task.title ?? "", task.description ?? "") : null;
    const channel = kind === "content" ? resolveContentFormat(format).channel : kind === "research" ? "Research" : "Implementation";
    const { error } = await context.supabase
      .from("tasks")
      .update({ task_kind: kind, content_format: format, channel })
      .eq("id", task.id);
    if (error) throw new Error(error.message);
    return { task_kind: kind, content_format: format, channel };
  });

// ============================================================================
// Marketing Workflow Engine — server functions
// ============================================================================

export const getTaskWorkspaceContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { business, task } = await loadTaskForUser(context.supabase, context.userId, data.taskId);
    const { loadMissionLineage } = await import("./workflow-engine.server");
    const lineage = await loadMissionLineage(context.supabase, task);
    const [campaignRes, suggestionsRes, planRes] = await Promise.all([
      task.campaign_id
        ? context.supabase.from("campaigns").select("*").eq("id", task.campaign_id).maybeSingle()
        : Promise.resolve({ data: null }),
      context.supabase
        .from("mission_suggestions")
        .select("*")
        .eq("source_task_id", task.id)
        .order("order"),
      task.campaign_id
        ? context.supabase
            .from("publishing_plan_items")
            .select("*")
            .eq("campaign_id", task.campaign_id)
            .order("scheduled_for")
        : Promise.resolve({ data: [] }),
    ]);
    return {
      lineage,
      campaign: campaignRes.data,
      suggestions: suggestionsRes.data ?? [],
      publishing_plan: planRes.data ?? [],
      business_id: business.id,
    };
  });

export const generateMissionSuggestionsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid(), force: z.boolean().optional() }).parse(input))
  .handler(async ({ data, context }) => {
    const { business, task } = await loadTaskForUser(context.supabase, context.userId, data.taskId);
    const { ensureCampaignForTask, generateMissionSuggestions } = await import("./workflow-engine.server");
    await ensureCampaignForTask(context.supabase, business, task);
    if (data.force) {
      await context.supabase
        .from("mission_suggestions")
        .delete()
        .eq("source_task_id", task.id)
        .eq("status", "suggested");
    }
    const rows = await generateMissionSuggestions(context.supabase, business, task);
    return rows;
  });

export const acceptSuggestionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ suggestionId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { requireActiveBusiness } = await import("./business.server");
    const business = await requireActiveBusiness(context.supabase, context.userId);
    const { acceptSuggestion } = await import("./workflow-engine.server");
    return acceptSuggestion(context.supabase, business, data.suggestionId);
  });

export const acceptAllSuggestionsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { requireActiveBusiness } = await import("./business.server");
    const business = await requireActiveBusiness(context.supabase, context.userId);
    const { data: rows } = await context.supabase
      .from("mission_suggestions")
      .select("id")
      .eq("source_task_id", data.taskId)
      .eq("status", "suggested");
    const { acceptSuggestion } = await import("./workflow-engine.server");
    let count = 0;
    for (const r of rows ?? []) {
      try { await acceptSuggestion(context.supabase, business, r.id); count += 1; } catch (e) { console.warn("accept failed", e); }
    }
    return { count };
  });

export const generatePublishingPlanFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ campaignId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { requireActiveBusiness } = await import("./business.server");
    const business = await requireActiveBusiness(context.supabase, context.userId);
    const { generatePublishingPlanForCampaign } = await import("./workflow-engine.server");
    return generatePublishingPlanForCampaign(context.supabase, business, data.campaignId);
  });

export const updatePublishingItemFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      itemId: z.string().uuid(),
      scheduled_for: z.string().optional(),
      notes: z.string().optional(),
      status: z.enum(["planned", "published", "skipped"]).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch: { scheduled_for?: string; notes?: string; status?: string } = {};
    if (data.scheduled_for !== undefined) patch.scheduled_for = data.scheduled_for;
    if (data.notes !== undefined) patch.notes = data.notes;
    if (data.status !== undefined) patch.status = data.status;
    const { error } = await context.supabase.from("publishing_plan_items").update(patch).eq("id", data.itemId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deletePublishingItemFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ itemId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("publishing_plan_items").delete().eq("id", data.itemId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getPlatformCadenceFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { loadActiveBusiness } = await import("./business.server");
    const business = await loadActiveBusiness(context.supabase, context.userId);
    if (!business) return [];
    const { ensurePlatformCadence } = await import("./workflow-engine.server");
    return ensurePlatformCadence(context.supabase, business);
  });

export const getCompletionImpactFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { business, task } = await loadTaskForUser(context.supabase, context.userId, data.taskId);
    const { computeCompletionImpact } = await import("./workflow-engine.server");
    return computeCompletionImpact(context.supabase, business, task);
  });

// ============================================================================
// Campaign orchestration — server functions
// ============================================================================

async function loadCurrentBusiness(supabase: any, userId: string) {
  const { requireActiveBusiness } = await import("./business.server");
  return requireActiveBusiness(supabase, userId);
}

export const listCampaignsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const business = await loadCurrentBusiness(context.supabase, context.userId);
    const { listCampaignsForBusiness } = await import("./workflow-engine.server");
    return listCampaignsForBusiness(context.supabase, business);
  });

export const getCampaignFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ campaignId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const business = await loadCurrentBusiness(context.supabase, context.userId);
    const { getCampaignDetail } = await import("./workflow-engine.server");
    return getCampaignDetail(context.supabase, business, data.campaignId);
  });

export const updateCampaignBriefFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      campaignId: z.string().uuid(),
      key_message: z.string().optional(),
      positioning: z.string().optional(),
      business_impact: z.string().optional(),
      expected_outcome: z.string().optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch: {
      key_message?: string;
      positioning?: string;
      business_impact?: string;
      expected_outcome?: string;
    } = {};
    if (typeof data.key_message === "string") patch.key_message = data.key_message;
    if (typeof data.positioning === "string") patch.positioning = data.positioning;
    if (typeof data.business_impact === "string") patch.business_impact = data.business_impact;
    if (typeof data.expected_outcome === "string") patch.expected_outcome = data.expected_outcome;
    const { error } = await context.supabase.from("campaigns").update(patch).eq("id", data.campaignId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const evaluateCampaignPerformanceFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ campaignId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const business = await loadCurrentBusiness(context.supabase, context.userId);
    const { evaluateCampaignPerformance } = await import("./workflow-engine.server");
    return evaluateCampaignPerformance(context.supabase, business, data.campaignId);
  });