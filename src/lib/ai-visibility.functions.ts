/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadActiveBusiness, requireActiveBusiness } from "./business.server";

export const startAIVisibilityProbe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await requireActiveBusiness(supabase, userId, { columns: "id" });
    const { runAIVisibilityProbe } = await import("./ai-visibility/runner.server");
    const result = await runAIVisibilityProbe(supabase, userId, business.id);
    return result;
  });

export const getAIVisibilityRunStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ runId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: run, error } = await context.supabase
      .from("ai_visibility_runs").select("*").eq("id", data.runId).maybeSingle();
    if (error) throw new Error(error.message);
    return run ?? null;
  });

export const getAIVisibilityDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await loadActiveBusiness(supabase, userId, { columns: "id,name,website" });
    if (!business) return null;

    const [{ data: viz }, { data: latestRun }, { data: engines }] = await Promise.all([
      supabase.from("ai_visibility").select("*").eq("business_id", business.id).maybeSingle(),
      supabase.from("ai_visibility_runs").select("*").eq("business_id", business.id).order("started_at", { ascending: false }).limit(1).maybeSingle(),
      Promise.resolve({ data: null }),
    ]);

    let perPrompt: any[] = [];
    if (latestRun?.id) {
      const [{ data: rows }, { data: prompts }] = await Promise.all([
        supabase
          .from("ai_visibility_responses")
          .select("engine,classification,raw_answer,citations,prompt_id,competitors_found,error")
          .eq("run_id", latestRun.id)
          .limit(400),
        supabase
          .from("ai_visibility_prompts")
          .select("id,prompt,intent_category,position")
          .eq("run_id", latestRun.id)
          .order("position", { ascending: true }),
      ]);
      const promptById = new Map((prompts ?? []).map((p: any) => [p.id, p]));
      perPrompt = (rows ?? []).map((r: any) => ({ ...r, prompt: promptById.get(r.prompt_id) ?? null }));
    }

    // Detect available engines (server-only env check)
    const { availableEngines } = await import("./ai-visibility/probes.server");
    const available = availableEngines();

    return {
      business: { id: business.id, name: business.name, website: business.website },
      visibility: viz ?? null,
      latestRun: latestRun ?? null,
      responses: perPrompt,
      availableEngines: available,
      allEngines: ["chatgpt", "claude", "perplexity", "gemini"] as const,
    };
  });