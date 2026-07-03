import { useMemo } from "react";
import type { PlannerFilters } from "./usePlannerPrefs";
import { daysUntil, priorityTone, type PlannerTask } from "../types";

export function applyFilters(tasks: PlannerTask[], f: PlannerFilters): PlannerTask[] {
  const q = f.search.trim().toLowerCase();
  return tasks.filter((t) => {
    if (q && !`${t.title} ${t.description ?? ""}`.toLowerCase().includes(q)) return false;
    if (f.status !== "any" && t.status !== f.status) return false;
    if (f.priority !== "any") {
      const tone = priorityTone(t.priority, t.impact).label.toLowerCase();
      if (tone !== f.priority) return false;
    }
    if (f.quarter !== "any" && String(t.quarter ?? "") !== f.quarter) return false;
    if (f.pillarId !== "any" && t.pillar_id !== f.pillarId) return false;
    if (f.initiativeId !== "any" && t.initiative_id !== f.initiativeId) return false;
    if (f.campaignId !== "any" && t.campaign_id !== f.campaignId) return false;
    if (f.due !== "any") {
      const d = daysUntil(t.due_date);
      if (f.due === "no_date") {
        if (t.due_date) return false;
      } else if (d === null) {
        return false;
      } else if (f.due === "overdue" && d >= 0) return false;
      else if (f.due === "today" && d !== 0) return false;
      else if (f.due === "week" && (d < 0 || d > 7)) return false;
      else if (f.due === "month" && (d < 0 || d > 30)) return false;
    }
    return true;
  });
}

export function useMissionFilters(tasks: PlannerTask[], filters: PlannerFilters) {
  return useMemo(() => applyFilters(tasks, filters), [tasks, filters]);
}