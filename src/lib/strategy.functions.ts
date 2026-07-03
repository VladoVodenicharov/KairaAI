import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadActiveBusiness, requireActiveBusiness } from "./business.server";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const getActiveStrategy = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await loadActiveBusiness(supabase, userId);
    if (!business) return null;

    const { data: strategy } = await supabase
      .from("strategies").select("*").eq("business_id", business.id).eq("is_active", true).maybeSingle();
    if (!strategy) {
      return { business, strategy: null, quarters: [], pillars: [], taskStats: { total: 0, done: 0, byPillar: {}, byQuarter: {} }, channelStrategy: null, channels: [] };
    }

    const [{ data: quarters }, { data: pillars }, { data: objectives }, { data: initiatives }, { data: tasks }] = await Promise.all([
      supabase.from("strategy_quarters").select("*").eq("strategy_id", strategy.id).order("quarter"),
      supabase.from("strategy_pillars").select("*").eq("strategy_id", strategy.id).order("priority", { ascending: false }).order("order"),
      supabase.from("strategy_objectives").select("*").eq("business_id", business.id).order("order"),
      supabase.from("strategy_initiatives").select("*").eq("business_id", business.id).order("order"),
      supabase.from("tasks").select("id,title,status,impact,pillar_id,initiative_id,quarter,task_kind,due_date,start_date,channel,content_format,advisor").eq("business_id", business.id),
    ]);

    const { loadActiveChannelStrategy } = await import("./channel-strategy.server");
    const { strategy: channelStrategy, channels: channelRows } = await loadActiveChannelStrategy(supabase, business.id);

    const allTasks = tasks ?? [];
    const total = allTasks.length;
    const done = allTasks.filter((t: any) => t.status === "completed").length;
    const byPillar: Record<string, { total: number; done: number }> = {};
    const byQuarter: Record<number, { total: number; done: number }> = {};
    for (const t of allTasks) {
      const p = t.pillar_id ?? "_";
      byPillar[p] = byPillar[p] ?? { total: 0, done: 0 };
      byPillar[p].total += 1;
      if (t.status === "completed") byPillar[p].done += 1;
      const q = Number(t.quarter) || 0;
      byQuarter[q] = byQuarter[q] ?? { total: 0, done: 0 };
      byQuarter[q].total += 1;
      if (t.status === "completed") byQuarter[q].done += 1;
    }

    return {
      business,
      strategy,
      quarters: quarters ?? [],
      pillars: (pillars ?? []).map((p: any) => ({
        ...p,
        objectives: (objectives ?? []).filter((o: any) => o.pillar_id === p.id).map((o: any) => ({
          ...o,
          initiatives: (initiatives ?? []).filter((i: any) => i.objective_id === o.id).map((i: any) => ({
            ...i,
            tasks: allTasks.filter((t: any) => t.initiative_id === i.id),
          })),
        })),
        taskCount: allTasks.filter((t: any) => t.pillar_id === p.id).length,
        taskDone: allTasks.filter((t: any) => t.pillar_id === p.id && t.status === "completed").length,
      })),
      taskStats: { total, done, byPillar, byQuarter },
      channelStrategy,
      channels: channelRows,
    };
  });

export const reassessActiveStrategy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await requireActiveBusiness(supabase, userId);
    const { buildStrategyForBusiness } = await import("./strategy-bootstrap.server");
    const strategyId = await buildStrategyForBusiness(supabase, business);
    await supabase.from("strategies").update({ last_reassessed_at: new Date().toISOString() }).eq("id", strategyId);
    return { strategyId };
  });

export const regenerateChannelStrategy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await requireActiveBusiness(supabase, userId);
    const { data: strategy } = await supabase
      .from("strategies").select("id").eq("business_id", business.id).eq("is_active", true).maybeSingle();
    const { buildChannelStrategyForBusiness } = await import("./channel-strategy.server");
    const mcsId = await buildChannelStrategyForBusiness(supabase, business, strategy?.id ?? null);
    return { mcsId };
  });