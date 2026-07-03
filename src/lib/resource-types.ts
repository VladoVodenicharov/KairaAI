/**
 * Resource-type constants shared between the strategy planner (which
 * validates an AI-generated `resource_type` for each task) and the
 * resources domain (which exposes generation/CRUD server functions).
 *
 * Extracted from `app.functions.ts` as part of the foundation-sprint
 * domain split so `resources.functions.ts` can live in its own module
 * without a circular import.
 */

export const RESOURCE_TYPES = [
  "buying_guide",
  "case_study",
  "podcast_outreach",
  "influencer_outreach",
  "comparison_page",
  "customer_interview",
  "blog_series",
  "faq",
  "press_release",
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];

function toSlug(value: unknown) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Coerce a free-form value (string from the model, legacy DB value,
 * etc.) into a known `ResourceType`, or return `null` when no plausible
 * match exists. Behaviour matches the original inline implementation in
 * `app.functions.ts`.
 */
export function normalizeResourceType(value: unknown): ResourceType | null {
  const slug = toSlug(value);
  if (!slug || slug === "null" || slug === "none" || slug === "n_a") return null;
  if ((RESOURCE_TYPES as readonly string[]).includes(slug)) return slug as ResourceType;
  if (slug.includes("buy") || slug.includes("guide")) return "buying_guide";
  if (slug.includes("case")) return "case_study";
  if (slug.includes("podcast")) return "podcast_outreach";
  if (slug.includes("influencer")) return "influencer_outreach";
  if (slug.includes("compar")) return "comparison_page";
  if (slug.includes("interview")) return "customer_interview";
  if (slug.includes("blog")) return "blog_series";
  if (slug.includes("faq")) return "faq";
  if (slug.includes("press")) return "press_release";
  return null;
}