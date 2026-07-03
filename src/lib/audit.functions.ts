import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadActiveBusiness, requireActiveBusiness } from "./business.server";

export const getLatestAudit = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await loadActiveBusiness(supabase, userId, { columns: "id,name" });
    if (!business) return null;

    const [{ data: audit }, { data: latestRun }] = await Promise.all([
      supabase
        .from("business_audits")
        .select("*")
        .eq("business_id", business.id)
        .eq("status", "ready")
        .order("generated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("business_audit_runs")
        .select("*")
        .eq("business_id", business.id)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    return {
      audit: (audit ?? null) as any,
      latestRun: (latestRun ?? null) as any,
      business: { id: business.id as string, name: (business.name as string) ?? "Your business" },
    };
  });

export const runBusinessAudit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await requireActiveBusiness(supabase, userId, { columns: "id" });
    const { generateBusinessAudit } = await import("./audit.server");
    const result = await generateBusinessAudit(supabase, userId, business.id);
    return result;
  });

export const getAuditRunStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ runId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: run, error } = await context.supabase
      .from("business_audit_runs")
      .select("*")
      .eq("id", data.runId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return run ?? null;
  });