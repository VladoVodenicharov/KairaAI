/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Lightweight "Audit-Driven Recommendation Refresh".
 *
 * Detects whether the currently active Strategy, Marketing Channel
 * Strategy, Campaigns, Mission Suggestions and AI Visibility were
 * generated BEFORE the latest Business Audit. If so, the Dashboard
 * surfaces a banner and the user can trigger a single refresh action
 * that re-runs the existing builders with the latest audit injected as
 * additional prompt context.
 *
 * Intentionally simple: no orchestrator, no run-tracking tables, no
 * partial-failure retry. User-edited tasks are preserved by the
 * existing `clearActive()` policy in strategy-bootstrap (which only
 * deletes `status = 'active'` AI-seeded tasks and detaches completed
 * ones from initiatives).
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadActiveBusiness, requireActiveBusiness } from "./business.server";

export type FreshnessStatus = {
  hasAudit: boolean;
  auditId: string | null;
  auditGeneratedAt: string | null;
  isStale: boolean;
  staleSources: string[];
  lastRefreshedAt: string | null;
};

export const getRecommendationFreshness = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FreshnessStatus> => {
    const { supabase, userId } = context;
    const business = await loadActiveBusiness(supabase, userId, { columns: "id" });
    const empty: FreshnessStatus = {
      hasAudit: false,
      auditId: null,
      auditGeneratedAt: null,
      isStale: false,
      staleSources: [],
      lastRefreshedAt: null,
    };
    if (!business) return empty;

    const { data: audit } = await supabase
      .from("business_audits")
      .select("id,generated_at")
      .eq("business_id", business.id)
      .eq("status", "ready")
      .order("generated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!audit?.id) return empty;

    const [{ data: strategy }, { data: mcs }, { data: vis }] = await Promise.all([
      supabase.from("strategies").select("audit_id,created_at,last_reassessed_at").eq("business_id", business.id).eq("is_active", true).maybeSingle(),
      supabase.from("marketing_channel_strategies").select("audit_id,last_generated_at").eq("business_id", business.id).eq("is_active", true).maybeSingle(),
      supabase.from("ai_visibility").select("audit_id,last_generated_at,updated_at").eq("business_id", business.id).maybeSingle(),
    ]);

    const stale: string[] = [];
    if (strategy && strategy.audit_id !== audit.id) stale.push("Strategy");
    if (mcs && mcs.audit_id !== audit.id) stale.push("Channel strategy");
    if (vis && vis.audit_id !== audit.id) stale.push("AI Visibility");

    // Campaigns / Missions are refreshed alongside Strategy — if no
    // active strategy exists yet, treat the bundle as stale.
    if (!strategy && !mcs) stale.push("Strategy");

    const timestamps = [
      strategy?.last_reassessed_at,
      strategy?.created_at,
      mcs?.last_generated_at,
      vis?.last_generated_at ?? vis?.updated_at,
    ].filter(Boolean) as string[];
    const lastRefreshedAt = timestamps.length
      ? timestamps.sort().slice(-1)[0]
      : null;

    return {
      hasAudit: true,
      auditId: audit.id,
      auditGeneratedAt: audit.generated_at,
      isStale: stale.length > 0,
      staleSources: Array.from(new Set(stale)),
      lastRefreshedAt,
    };
  });

export const refreshRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await requireActiveBusiness(supabase, userId);
    const steps: Array<{ step: string; ok: boolean; message?: string }> = [];

    // 1) Strategy (also rebuilds channel strategy + campaigns inside).
    try {
      const { buildStrategyForBusiness } = await import("./strategy-bootstrap.server");
      await buildStrategyForBusiness(supabase, business);
      await supabase
        .from("strategies")
        .update({ last_reassessed_at: new Date().toISOString() })
        .eq("business_id", business.id)
        .eq("is_active", true);
      steps.push({ step: "strategy", ok: true });
    } catch (err) {
      steps.push({ step: "strategy", ok: false, message: err instanceof Error ? err.message : String(err) });
    }

    // 2) AI Visibility — quick, independent.
    try {
      const { buildAiVisibilityForBusiness } = await import("./strategy-bootstrap.server");
      await buildAiVisibilityForBusiness(supabase, business);
      steps.push({ step: "ai_visibility", ok: true });
    } catch (err) {
      steps.push({ step: "ai_visibility", ok: false, message: err instanceof Error ? err.message : String(err) });
    }

    return {
      refreshedAt: new Date().toISOString(),
      steps,
    };
  });