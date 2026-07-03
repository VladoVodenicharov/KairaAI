import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { inferTaskKind } from "./content-formats";

/* eslint-disable @typescript-eslint/no-explicit-any */

const scheduleSchema = z.object({
  id: z.string().uuid(),
  start_date: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),
});

export const updateTaskScheduleFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => scheduleSchema.parse(i))
  .handler(async ({ data, context }) => {
    const patch: Record<string, any> = {};
    if (data.start_date !== undefined) patch.start_date = data.start_date;
    if (data.due_date !== undefined) patch.due_date = data.due_date;
    const { data: row, error } = await (context.supabase as any)
      .from("tasks").update(patch).eq("id", data.id).select().single();
    if (error) throw new Error(error.message);
    return row;
  });

const fieldsSchema = z.object({
  id: z.string().uuid(),
  patch: z.object({
    title: z.string().min(1).max(500).optional(),
    status: z.enum(["active", "completed"]).optional(),
    priority: z.number().int().min(0).max(10).optional(),
    campaign_id: z.string().uuid().nullable().optional(),
    checklist: z
      .array(z.object({ label: z.string(), done: z.boolean() }))
      .optional(),
  }),
});

export const updateTaskFieldsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => fieldsSchema.parse(i))
  .handler(async ({ data, context }) => {
    const patch: Record<string, any> = { ...data.patch };
    if (patch.status === "completed") patch.completed_at = new Date().toISOString();
    if (patch.status === "active") patch.completed_at = null;
    const { data: row, error } = await (context.supabase as any)
      .from("tasks").update(patch).eq("id", data.id).select().single();
    if (error) throw new Error(error.message);
    return row;
  });

const bulkSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(200),
  patch: z.object({
    start_date_delta_days: z.number().int().min(-365).max(365).optional(),
    due_date_delta_days: z.number().int().min(-365).max(365).optional(),
    priority: z.number().int().min(0).max(10).optional(),
    status: z.enum(["active", "completed"]).optional(),
    campaign_id: z.string().uuid().nullable().optional(),
  }),
});

function shiftIso(iso: string | null, days: number): string | null {
  if (!iso) return iso;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const bulkUpdateTasksFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => bulkSchema.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const needsDateShift =
      data.patch.start_date_delta_days !== undefined ||
      data.patch.due_date_delta_days !== undefined;

    let existing: any[] = [];
    if (needsDateShift) {
      const { data: rows, error } = await supabase
        .from("tasks").select("id,start_date,due_date").in("id", data.ids);
      if (error) throw new Error(error.message);
      existing = rows ?? [];
    }
    const existingById = new Map(existing.map((r) => [r.id, r]));

    const flat: Record<string, any> = {};
    if (data.patch.priority !== undefined) flat.priority = data.patch.priority;
    if (data.patch.campaign_id !== undefined) flat.campaign_id = data.patch.campaign_id;
    if (data.patch.status !== undefined) {
      flat.status = data.patch.status;
      flat.completed_at = data.patch.status === "completed" ? new Date().toISOString() : null;
    }

    const updated: any[] = [];
    for (const id of data.ids) {
      const patch: Record<string, any> = { ...flat };
      if (needsDateShift) {
        const row = existingById.get(id);
        if (data.patch.start_date_delta_days !== undefined && row?.start_date) {
          patch.start_date = shiftIso(row.start_date, data.patch.start_date_delta_days);
        }
        if (data.patch.due_date_delta_days !== undefined && row?.due_date) {
          patch.due_date = shiftIso(row.due_date, data.patch.due_date_delta_days);
        }
      }
      if (Object.keys(patch).length === 0) continue;
      const { data: r, error } = await (supabase as any)
        .from("tasks").update(patch).eq("id", id).select().single();
      if (error) throw new Error(error.message);
      updated.push(r);
    }
    return updated;
  });

export const bulkDeleteTasksFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z.object({ ids: z.array(z.string().uuid()).min(1).max(200) }).parse(i),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("tasks").delete().in("id", data.ids);
    if (error) throw new Error(error.message);
    return { ok: true, count: data.ids.length };
  });

// ============================================================================
// createMissionFromSeed — used by "Generate the fix" / "Generate the plan"
// CTAs across Audit, AI Visibility, and Strategy. Idempotent per (business,
// source.kind, source.key) so re-clicking returns the same mission.
// ============================================================================

const seedSchema = z.object({
  source: z.object({
    kind: z.enum(["audit_opportunity", "ai_priority", "channel"]),
    key: z.string().min(1).max(200),
  }),
  title: z.string().min(1).max(300),
  description: z.string().max(4000).optional().default(""),
  category: z.string().max(64).optional().nullable(),
  task_kind: z.enum(["content", "implementation", "research"]).optional(),
  content_format: z.string().max(64).nullable().optional(),
  channel: z.string().max(64).nullable().optional(),
  checklist: z.array(z.string().min(1).max(300)).max(20).optional().default([]),
});

export const createMissionFromSeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => seedSchema.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { loadActiveBusinessId } = await import("./business.server");
    const business = await loadActiveBusinessId(supabase as any, userId);
    if (!business) throw new Error("No active business");

    // Idempotency: reuse existing mission for this seed if present.
    const { data: existing } = await (supabase as any)
      .from("tasks")
      .select("id")
      .eq("business_id", business.id)
      .eq("source->>kind", data.source.kind)
      .eq("source->>key", data.source.key)
      .limit(1)
      .maybeSingle();
    if (existing?.id) return { taskId: existing.id as string, reused: true };

    const kind = data.task_kind ?? inferTaskKind(data.title, data.description ?? "");
    const checklist = (data.checklist ?? []).map((label) => ({ label, done: false }));

    const { data: row, error } = await (supabase as any)
      .from("tasks")
      .insert({
        business_id: business.id,
        title: data.title,
        description: data.description ?? "",
        category: data.category ?? "strategy",
        status: "active",
        impact: 3,
        priority: 5,
        task_kind: kind,
        content_format: data.content_format ?? null,
        channel: data.channel ?? null,
        checklist,
        source: data.source,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { taskId: row.id as string, reused: false };
  });
