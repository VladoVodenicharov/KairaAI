export type AuditCategory = {
  key: string;
  label: string;
  score: number;
  status: string;
  priority: string;
  explanation: string;
  impact_if_improved: string;
  data_available: boolean;
};

export type AuditStrength = { id: string; title: string; why: string; impact: string };
export type AuditOpportunity = {
  id: string;
  title: string;
  category_key: string;
  impact: string;
  effort: string;
  time_to_results: string;
  difficulty: string;
  first_action: string;
  priority: number;
};
export type AuditPriorityAction = { title: string; rationale: string; opportunity_id: string | null };
export type AuditGrowthPoint = { month_offset: number; projected_score: number; label: string };
export type AuditNextStep = { label: string; route: string; reason: string };

export type AuditRow = {
  id: string;
  business_id: string;
  version: number;
  status: "generating" | "ready" | "failed";
  overall_score: number | null;
  growth_potential_score: number | null;
  confidence: "low" | "medium" | "high" | null;
  summary: string | null;
  categories: AuditCategory[];
  strengths: AuditStrength[];
  opportunities: AuditOpportunity[];
  priority_actions: AuditPriorityAction[];
  growth_projection: AuditGrowthPoint[];
  recommended_next_step: AuditNextStep | null;
  generated_at: string;
  updated_at: string;
};

export type AuditRun = {
  id: string;
  status: "generating" | "ready" | "failed";
  error: string | null;
  started_at: string;
  finished_at: string | null;
};

export function scoreTone(score: number | null | undefined): {
  fg: string;
  bg: string;
  label: string;
} {
  const n = typeof score === "number" ? score : 0;
  if (n >= 75) return { fg: "var(--kpi-good)", bg: "var(--kpi-good-bg)", label: "Strong" };
  if (n >= 55) return { fg: "var(--kpi-good)", bg: "var(--kpi-good-bg)", label: "Healthy" };
  if (n >= 35) return { fg: "var(--kpi-warn)", bg: "var(--kpi-warn-bg)", label: "Needs attention" };
  return { fg: "var(--kpi-risk)", bg: "var(--kpi-risk-bg)", label: "At risk" };
}

export function priorityTone(priority: string): { fg: string; bg: string } {
  const p = (priority ?? "").toLowerCase();
  if (p === "critical") return { fg: "var(--kpi-risk)", bg: "var(--kpi-risk-bg)" };
  if (p === "high") return { fg: "var(--kpi-warn)", bg: "var(--kpi-warn-bg)" };
  if (p === "medium") return { fg: "var(--foreground)", bg: "var(--surface-alt)" };
  return { fg: "var(--foreground-muted)", bg: "var(--surface-alt)" };
}

export function chipTone(value: string): { fg: string; bg: string } {
  const v = (value ?? "").toLowerCase();
  if (v === "high") return { fg: "var(--kpi-good)", bg: "var(--kpi-good-bg)" };
  if (v === "medium") return { fg: "var(--foreground)", bg: "var(--surface-alt)" };
  return { fg: "var(--foreground-muted)", bg: "var(--surface-alt)" };
}

export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const diff = Date.now() - t;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr === 1 ? "" : "s"} ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} day${day === 1 ? "" : "s"} ago`;
  const mo = Math.floor(day / 30);
  return `${mo} month${mo === 1 ? "" : "s"} ago`;
}