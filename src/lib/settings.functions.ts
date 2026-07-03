/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireActiveBusiness } from "./business.server";
import {
  SECTION_SCHEMAS,
  scoreOverall,
  type SectionId,
} from "./settings.shared";

export const getBusinessProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await requireActiveBusiness(supabase, userId);

    const [{ data: audit }, { data: vis }, { data: strategy }] = await Promise.all([
      supabase.from("business_audits").select("generated_at").eq("business_id", business.id).eq("status", "ready").order("generated_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("ai_visibility").select("last_generated_at,updated_at").eq("business_id", business.id).maybeSingle(),
      supabase.from("strategies").select("last_reassessed_at,created_at").eq("business_id", business.id).eq("is_active", true).maybeSingle(),
    ]);

    const completion = scoreOverall(business as Record<string, unknown>);
    const lastRefreshAt =
      vis?.last_generated_at ??
      strategy?.last_reassessed_at ??
      strategy?.created_at ??
      vis?.updated_at ??
      null;

    return {
      business,
      completion,
      lastAuditAt: audit?.generated_at ?? null,
      lastRefreshAt,
      profileUpdatedAt: business.profile_updated_at ?? business.updated_at ?? null,
    };
  });

export const updateBusinessSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { section: SectionId; patch: Record<string, unknown> }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const business = await requireActiveBusiness(supabase, userId, { columns: "id" });
    const schema = SECTION_SCHEMAS[data.section];
    if (!schema) throw new Error(`Unknown section: ${data.section}`);
    const parsed = schema.parse(data.patch) as Record<string, unknown>;

    const update: Record<string, unknown> = {
      ...parsed,
      profile_updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("businesses")
      .update(update as never)
      .eq("id", business.id);
    if (error) throw new Error(error.message);
    return { ok: true, section: data.section };
  });