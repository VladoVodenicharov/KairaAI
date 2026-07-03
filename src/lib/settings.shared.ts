/* Settings: shared types, completion scoring, integrations registry. */
import { z } from "zod";

export type Persona = {
  id: string;
  label: string;
  kind: "primary" | "secondary";
  demographics?: string;
  interests: string[];
  pain_points: string[];
  motivations: string[];
  goals: string[];
  channels: string[];
};

export type Product = {
  id: string;
  name: string;
  kind: "product" | "service";
  category?: string;
  usp?: string;
  pricing_level?: "budget" | "mid" | "premium" | "luxury";
  differentiators: string[];
};

export type Competitor = {
  id: string;
  name: string;
  website?: string;
  notes?: string;
  strengths: string[];
  weaknesses: string[];
};

export type QuarterlyGoal = { id: string; quarter: string; goal: string };

export type AiPreferences = {
  writing_style?: "professional" | "conversational" | "playful" | "authoritative" | "editorial";
  output_length?: "concise" | "balanced" | "detailed";
  creativity?: number; // 1..5
  english_variant?: "US" | "UK" | "AU" | "CA";
  default_formats?: string[];
};

export type IntegrationsMap = Record<string, { status: "not_connected" | "connected"; connected_at?: string }>;

/* ---------------- Zod schemas ---------------- */

export const businessSection = z.object({
  name: z.string().trim().min(1).max(200),
  website: z.string().trim().max(300).optional().nullable(),
  industry: z.string().trim().max(120).optional().nullable(),
  business_stage: z.string().trim().max(60).optional().nullable(),
  company_size: z.string().trim().max(60).optional().nullable(),
  country: z.string().trim().max(120).optional().nullable(),
  time_zone: z.string().trim().max(80).optional().nullable(),
  primary_language: z.string().trim().max(60).optional().nullable(),
});

export const brandSection = z.object({
  brand_mission: z.string().trim().max(800).optional().nullable(),
  brand_vision: z.string().trim().max(800).optional().nullable(),
  brand_values: z.array(z.string().trim().max(60)).max(20).default([]),
  brand_personality: z.array(z.string().trim().max(60)).max(20).default([]),
  tone_of_voice: z.string().trim().max(200).optional().nullable(),
  communication_style: z.string().trim().max(200).optional().nullable(),
  brand_positioning: z.string().trim().max(800).optional().nullable(),
});

export const audienceSection = z.object({
  target_audience: z.string().trim().max(1200).optional().nullable(),
  audience_personas: z.array(
    z.object({
      id: z.string(),
      label: z.string().trim().max(120),
      kind: z.enum(["primary", "secondary"]),
      demographics: z.string().trim().max(400).optional(),
      interests: z.array(z.string().trim().max(80)).max(20).default([]),
      pain_points: z.array(z.string().trim().max(120)).max(20).default([]),
      motivations: z.array(z.string().trim().max(120)).max(20).default([]),
      goals: z.array(z.string().trim().max(120)).max(20).default([]),
      channels: z.array(z.string().trim().max(60)).max(20).default([]),
    }),
  ).max(10).default([]),
});

export const productsSection = z.object({
  products_services: z.string().trim().max(1200).optional().nullable(),
  products: z.array(
    z.object({
      id: z.string(),
      name: z.string().trim().min(1).max(160),
      kind: z.enum(["product", "service"]),
      category: z.string().trim().max(120).optional(),
      usp: z.string().trim().max(400).optional(),
      pricing_level: z.enum(["budget", "mid", "premium", "luxury"]).optional(),
      differentiators: z.array(z.string().trim().max(120)).max(15).default([]),
    }),
  ).max(40).default([]),
});

export const competitorsSection = z.object({
  competitor_profiles: z.array(
    z.object({
      id: z.string(),
      name: z.string().trim().min(1).max(160),
      website: z.string().trim().max(300).optional(),
      notes: z.string().trim().max(600).optional(),
      strengths: z.array(z.string().trim().max(120)).max(15).default([]),
      weaknesses: z.array(z.string().trim().max(120)).max(15).default([]),
    }),
  ).max(30).default([]),
});

export const marketingSection = z.object({
  objectives: z.array(z.string().trim().max(160)).max(15).default([]),
  quarterly_goals: z.array(
    z.object({ id: z.string(), quarter: z.string().trim().max(20), goal: z.string().trim().max(300) }),
  ).max(8).default([]),
  budget: z.string().trim().max(80).optional().nullable(),
  acquisition_channels: z.array(z.string().trim().max(60)).max(20).default([]),
  priority_markets: z.array(z.string().trim().max(80)).max(20).default([]),
  growth_stage: z.string().trim().max(80).optional().nullable(),
  goals: z.array(z.string().trim().max(160)).max(15).optional(),
  channels: z.array(z.string().trim().max(60)).max(20).optional(),
});

export const integrationsSection = z.object({
  integrations: z.record(z.string(), z.object({
    status: z.enum(["not_connected", "connected"]),
    connected_at: z.string().optional(),
  })).default({}),
});

export const aiPreferencesSection = z.object({
  ai_preferences: z.object({
    writing_style: z.enum(["professional", "conversational", "playful", "authoritative", "editorial"]).optional(),
    output_length: z.enum(["concise", "balanced", "detailed"]).optional(),
    creativity: z.number().min(1).max(5).optional(),
    english_variant: z.enum(["US", "UK", "AU", "CA"]).optional(),
    default_formats: z.array(z.string().trim().max(60)).max(15).default([]),
  }).default({}),
});

export const SECTION_SCHEMAS = {
  business: businessSection,
  brand: brandSection,
  audience: audienceSection,
  products: productsSection,
  competitors: competitorsSection,
  marketing: marketingSection,
  integrations: integrationsSection,
  ai_preferences: aiPreferencesSection,
} as const;

export type SectionId = keyof typeof SECTION_SCHEMAS;

/* ---------------- Completion scoring ---------------- */

type Filled = (v: unknown) => boolean;
const isFilled: Filled = (v) => {
  if (v == null) return false;
  if (typeof v === "string") return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "object") return Object.keys(v as object).length > 0;
  return true;
};

/** Field weights per section. Sums per-section = 1.0. */
const FIELD_WEIGHTS: Record<SectionId, Array<[string, number]>> = {
  business: [
    ["name", 0.15], ["website", 0.15], ["industry", 0.15],
    ["business_stage", 0.12], ["company_size", 0.12], ["country", 0.13],
    ["time_zone", 0.09], ["primary_language", 0.09],
  ],
  brand: [
    ["brand_mission", 0.18], ["brand_vision", 0.15], ["brand_values", 0.15],
    ["brand_personality", 0.13], ["tone_of_voice", 0.18], ["communication_style", 0.13],
    ["brand_positioning", 0.08],
  ],
  audience: [["audience_personas", 0.7], ["target_audience", 0.3]],
  products: [["products", 0.7], ["products_services", 0.3]],
  competitors: [["competitor_profiles", 1.0]],
  marketing: [
    ["objectives", 0.2], ["quarterly_goals", 0.2], ["budget", 0.15],
    ["acquisition_channels", 0.2], ["priority_markets", 0.15], ["growth_stage", 0.1],
  ],
  integrations: [["integrations", 1.0]],
  ai_preferences: [["ai_preferences", 1.0]],
};

/** Section weights for overall AI Knowledge Score. */
export const SECTION_WEIGHTS: Record<SectionId, number> = {
  business: 0.18,
  brand: 0.18,
  audience: 0.18,
  products: 0.15,
  competitors: 0.1,
  marketing: 0.15,
  ai_preferences: 0.04,
  integrations: 0.02,
};

export function scoreSection(section: SectionId, row: Record<string, unknown>): number {
  const weights = FIELD_WEIGHTS[section];
  let acc = 0;
  for (const [field, w] of weights) {
    const v = row[field];
    if (section === "integrations") {
      // any connected integration counts
      const map = (v ?? {}) as IntegrationsMap;
      const connected = Object.values(map).some((x) => x?.status === "connected");
      if (connected) acc += w;
      continue;
    }
    if (section === "ai_preferences") {
      const prefs = (v ?? {}) as AiPreferences;
      const filledKeys = ["writing_style", "output_length", "creativity", "english_variant", "default_formats"]
        .filter((k) => isFilled((prefs as Record<string, unknown>)[k]));
      acc += w * (filledKeys.length / 5);
      continue;
    }
    if (isFilled(v)) acc += w;
  }
  return Math.max(0, Math.min(1, acc));
}

export function scoreOverall(row: Record<string, unknown>): {
  overall: number;
  perSection: Record<SectionId, number>;
} {
  const perSection = {} as Record<SectionId, number>;
  let overall = 0;
  for (const id of Object.keys(SECTION_WEIGHTS) as SectionId[]) {
    const s = scoreSection(id, row);
    perSection[id] = s;
    overall += s * SECTION_WEIGHTS[id];
  }
  return { overall: Math.round(overall * 100) / 100, perSection };
}

/* ---------------- Integrations registry ---------------- */

export type IntegrationDef = {
  id: string;
  name: string;
  description: string;
  category: "analytics" | "ads" | "social" | "ecommerce";
};

export const INTEGRATIONS: IntegrationDef[] = [
  { id: "google_analytics", name: "Google Analytics", description: "Traffic, conversions, audience behaviour.", category: "analytics" },
  { id: "google_search_console", name: "Google Search Console", description: "Search performance and indexing.", category: "analytics" },
  { id: "meta", name: "Meta", description: "Facebook & Instagram audience and ads.", category: "social" },
  { id: "linkedin", name: "LinkedIn", description: "Company page and ads insights.", category: "social" },
  { id: "shopify", name: "Shopify", description: "Store catalogue, orders, customers.", category: "ecommerce" },
  { id: "woocommerce", name: "WooCommerce", description: "WordPress storefront sync.", category: "ecommerce" },
];

/* ---------------- Smart recommendation rules ---------------- */

export type SmartRecommendation = {
  id: string;
  section: SectionId;
  title: string;
  reason: string;
  actionLabel: string;
};

export function buildSmartRecommendations(row: Record<string, unknown>): SmartRecommendation[] {
  const recs: SmartRecommendation[] = [];
  const competitors = (row.competitor_profiles ?? []) as unknown[];
  if (competitors.length === 0) {
    recs.push({ id: "add-competitors", section: "competitors", title: "Add your competitors", reason: "Kaira uses competitor profiles to sharpen positioning.", actionLabel: "Add competitor" });
  }
  const personas = (row.audience_personas ?? []) as unknown[];
  if (personas.length === 0) {
    recs.push({ id: "add-personas", section: "audience", title: "Define your audience", reason: "Personas tune every recommendation to the right reader.", actionLabel: "Create persona" });
  }
  if (!isFilled(row.tone_of_voice) || ((row.brand_values ?? []) as unknown[]).length === 0) {
    recs.push({ id: "brand-voice", section: "brand", title: "Define your brand voice", reason: "Deliverables read on-brand when tone and values are set.", actionLabel: "Set brand voice" });
  }
  const products = (row.products ?? []) as unknown[];
  if (products.length === 0) {
    recs.push({ id: "add-products", section: "products", title: "Add your products & services", reason: "Specific products unlock guides, emails, and PDPs.", actionLabel: "Add product" });
  }
  if (((row.objectives ?? []) as unknown[]).length === 0 || !isFilled(row.budget)) {
    recs.push({ id: "marketing-goals", section: "marketing", title: "Complete your marketing goals", reason: "Budget and objectives drive prioritisation.", actionLabel: "Set goals" });
  }
  return recs;
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

/* ---------------- Significance for refresh banner ---------------- */

export const SIGNIFICANT_SECTIONS: SectionId[] = [
  "brand", "audience", "products", "competitors", "marketing",
];