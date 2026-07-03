export type ChecklistItem = { label: string; done: boolean };

export type PlannerTask = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
  impact: number;
  priority: number;
  effort: string | null;
  due_date: string | null;
  start_date: string | null;
  pillar_id: string | null;
  initiative_id: string | null;
  campaign_id: string | null;
  quarter: number | null;
  checklist: ChecklistItem[];
};

export type PillarLite = { id: string; title: string; color?: string | null };
export type InitiativeLite = { id: string; title: string; pillar_id?: string | null };
export type CampaignLite = { id: string; name: string };

export type PlannerContext = {
  pillars: PillarLite[];
  initiatives: InitiativeLite[];
  campaigns: CampaignLite[];
};

export function checklistProgress(checklist: ChecklistItem[] | null | undefined): {
  done: number;
  total: number;
  pct: number;
} {
  const list = Array.isArray(checklist) ? checklist : [];
  const total = list.length;
  const done = list.filter((c) => c && c.done).length;
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export function derivedBoardStatus(t: PlannerTask): "planned" | "in_progress" | "completed" {
  if (t.status === "completed") return "completed";
  const { done } = checklistProgress(t.checklist);
  return done > 0 ? "in_progress" : "planned";
}

export function priorityTone(priority: number | null | undefined, impact: number) {
  const score = (priority ?? 0) + impact;
  if (score >= 7) return { label: "High", dot: "bg-[color:var(--destructive)]", text: "text-[color:var(--destructive)]" };
  if (score >= 4) return { label: "Medium", dot: "bg-[color:var(--info)]", text: "text-[color:var(--info)]" };
  return { label: "Low", dot: "bg-[color:var(--divider)]", text: "text-foreground-muted" };
}

export function daysUntil(dateIso: string | null | undefined): number | null {
  if (!dateIso) return null;
  const d = new Date(dateIso);
  if (isNaN(d.getTime())) return null;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - start.getTime()) / 86_400_000);
}