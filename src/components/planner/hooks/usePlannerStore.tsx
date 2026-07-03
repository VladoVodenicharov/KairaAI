import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  updateTaskScheduleFn,
  updateTaskFieldsFn,
  bulkUpdateTasksFn,
  bulkDeleteTasksFn,
} from "@/lib/planner.functions";
import type { PlannerTask, ChecklistItem } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */

type Patch = Partial<Pick<PlannerTask,
  "title" | "status" | "priority" | "start_date" | "due_date" | "campaign_id"
>> & { checklist?: ChecklistItem[] };

type BulkPatch = {
  start_date_delta_days?: number;
  due_date_delta_days?: number;
  priority?: number;
  status?: "active" | "completed";
  campaign_id?: string | null;
};

type Ctx = {
  tasks: PlannerTask[];
  byId: Map<string, PlannerTask>;
  selectedIds: Set<string>;
  toggleSelected: (id: string, additive?: boolean) => void;
  selectMany: (ids: string[]) => void;
  clearSelection: () => void;
  patch: (id: string, patch: Patch) => Promise<void>;
  bulkPatch: (ids: string[], patch: BulkPatch) => Promise<void>;
  remove: (ids: string[]) => Promise<void>;
  openMission: (id: string) => void;
  openTaskId: string | null;
  closeMission: () => void;
};

const PlannerCtx = createContext<Ctx | null>(null);

export function usePlanner() {
  const ctx = useContext(PlannerCtx);
  if (!ctx) throw new Error("PlannerProvider missing");
  return ctx;
}

function applyBulkOptimistic(t: PlannerTask, patch: BulkPatch): PlannerTask {
  const next: PlannerTask = { ...t };
  if (patch.priority !== undefined) next.priority = patch.priority;
  if (patch.status !== undefined) next.status = patch.status;
  if (patch.campaign_id !== undefined) next.campaign_id = patch.campaign_id;
  if (patch.start_date_delta_days !== undefined && next.start_date) {
    const d = new Date(next.start_date);
    if (!isNaN(d.getTime())) {
      d.setDate(d.getDate() + patch.start_date_delta_days);
      next.start_date = d.toISOString().slice(0, 10);
    }
  }
  if (patch.due_date_delta_days !== undefined && next.due_date) {
    const d = new Date(next.due_date);
    if (!isNaN(d.getTime())) {
      d.setDate(d.getDate() + patch.due_date_delta_days);
      next.due_date = d.toISOString().slice(0, 10);
    }
  }
  return next;
}

export function PlannerProvider({
  initialTasks,
  children,
}: {
  initialTasks: PlannerTask[];
  children: React.ReactNode;
}) {
  const [tasks, setTasks] = useState<PlannerTask[]>(initialTasks);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const seededRef = useRef(false);

  // Re-seed when new initialTasks come from loader (first only); subsequent updates
  // are driven by mutations.
  if (!seededRef.current) {
    seededRef.current = true;
  }

  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const replace = useCallback((id: string, next: PlannerTask) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? next : t)));
  }, []);

  const patch = useCallback(async (id: string, p: Patch) => {
    const prev = byId.get(id);
    if (!prev) return;
    const optimistic: PlannerTask = { ...prev, ...p } as PlannerTask;
    replace(id, optimistic);
    try {
      const isSchedule = "start_date" in p || "due_date" in p;
      const isField =
        "title" in p || "status" in p || "priority" in p ||
        "campaign_id" in p || "checklist" in p;
      if (isSchedule) {
        await updateTaskScheduleFn({
          data: {
            id,
            ...(("start_date" in p) ? { start_date: p.start_date ?? null } : {}),
            ...(("due_date" in p) ? { due_date: p.due_date ?? null } : {}),
          },
        });
      }
      if (isField) {
        const fieldPatch: any = {};
        if (p.title !== undefined) fieldPatch.title = p.title;
        if (p.status !== undefined) fieldPatch.status = p.status;
        if (p.priority !== undefined) fieldPatch.priority = p.priority;
        if (p.campaign_id !== undefined) fieldPatch.campaign_id = p.campaign_id;
        if (p.checklist !== undefined) fieldPatch.checklist = p.checklist;
        await updateTaskFieldsFn({ data: { id, patch: fieldPatch } });
      }
    } catch (e: any) {
      replace(id, prev);
      toast.error("Couldn't save change", { description: e?.message ?? String(e) });
    }
  }, [byId, replace]);

  const bulkPatch = useCallback(async (ids: string[], p: BulkPatch) => {
    if (ids.length === 0) return;
    const snapshot = new Map<string, PlannerTask>();
    setTasks((prev) =>
      prev.map((t) => {
        if (!ids.includes(t.id)) return t;
        snapshot.set(t.id, t);
        return applyBulkOptimistic(t, p);
      }),
    );
    try {
      await bulkUpdateTasksFn({ data: { ids, patch: p } });
      toast.success(`Updated ${ids.length} mission${ids.length === 1 ? "" : "s"}`);
    } catch (e: any) {
      setTasks((prev) => prev.map((t) => snapshot.get(t.id) ?? t));
      toast.error("Bulk update failed", { description: e?.message ?? String(e) });
    }
  }, []);

  const remove = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    const snapshot = tasks.filter((t) => ids.includes(t.id));
    setTasks((prev) => prev.filter((t) => !ids.includes(t.id)));
    setSelectedIds((s) => {
      const next = new Set(s);
      for (const id of ids) next.delete(id);
      return next;
    });
    try {
      await bulkDeleteTasksFn({ data: { ids } });
      toast.success(`Deleted ${ids.length} mission${ids.length === 1 ? "" : "s"}`);
    } catch (e: any) {
      setTasks((prev) => [...snapshot, ...prev]);
      toast.error("Delete failed", { description: e?.message ?? String(e) });
    }
  }, [tasks]);

  const toggleSelected = useCallback((id: string, additive = true) => {
    setSelectedIds((s) => {
      const next = additive ? new Set(s) : new Set<string>();
      if (s.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const selectMany = useCallback((ids: string[]) => {
    setSelectedIds(new Set(ids));
  }, []);
  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

  const openMission = useCallback((id: string) => setOpenTaskId(id), []);
  const closeMission = useCallback(() => setOpenTaskId(null), []);

  const value: Ctx = {
    tasks,
    byId,
    selectedIds,
    toggleSelected,
    selectMany,
    clearSelection,
    patch,
    bulkPatch,
    remove,
    openMission,
    openTaskId,
    closeMission,
  };

  return <PlannerCtx.Provider value={value}>{children}</PlannerCtx.Provider>;
}
