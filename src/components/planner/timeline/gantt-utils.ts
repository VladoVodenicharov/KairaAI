import type { PlannerContext, PlannerTask } from "../types";

export type Zoom = "month" | "quarter" | "year";

export type ZoomCfg = {
  zoom: Zoom;
  pxPerDay: number;
  totalDays: number;
  origin: Date; // first day shown
};

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function parseDateOnly(s: string | null | undefined) {
  if (!s) return null;
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return startOfDay(d);
}
export function daysBetween(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}
export function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(d.getDate() + n);
  return r;
}
export function quarterOf(d: Date) {
  return Math.floor(d.getMonth() / 3) + 1; // 1..4
}
export function quarterStart(year: number, q: number) {
  return new Date(year, (q - 1) * 3, 1);
}
export function quarterEnd(year: number, q: number) {
  return new Date(year, q * 3, 0); // last day of last month
}
export function quarterKey(d: Date) {
  return `${d.getFullYear()}-Q${quarterOf(d)}`;
}
export function quarterLabel(d: Date) {
  return `Q${quarterOf(d)} ${d.getFullYear()}`;
}

export function buildZoom(zoom: Zoom, cursor: Date): ZoomCfg {
  if (zoom === "month") {
    // Show 3 months centered on cursor month.
    const origin = startOfDay(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1));
    const end = new Date(cursor.getFullYear(), cursor.getMonth() + 2, 0);
    return { zoom, pxPerDay: 32, totalDays: daysBetween(origin, end) + 1, origin };
  }
  if (zoom === "quarter") {
    // Show 6 months starting from start of cursor's quarter.
    const q = quarterOf(cursor);
    const origin = quarterStart(cursor.getFullYear(), q);
    const endQ = q === 4 ? quarterEnd(cursor.getFullYear() + 1, 1) : quarterEnd(cursor.getFullYear(), q + 1);
    return { zoom, pxPerDay: 14, totalDays: daysBetween(origin, endQ) + 1, origin };
  }
  // year: full calendar year of cursor
  const origin = new Date(cursor.getFullYear(), 0, 1);
  const end = new Date(cursor.getFullYear(), 11, 31);
  return { zoom, pxPerDay: 2.6, totalDays: daysBetween(origin, end) + 1, origin };
}

export function navStep(zoom: Zoom, cursor: Date, dir: -1 | 1): Date {
  if (zoom === "month") return new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1);
  if (zoom === "quarter") return new Date(cursor.getFullYear(), cursor.getMonth() + dir * 3, 1);
  return new Date(cursor.getFullYear() + dir, cursor.getMonth(), 1);
}

/* ---------- Grouping ---------- */

export type GroupNode = {
  key: string;
  kind: "quarter" | "pillar" | "initiative";
  label: string;
  range: [Date, Date] | null;
  taskCount: number;
  meanPct: number;
  children: GroupNode[];
  tasks: PlannerTask[]; // leaf tasks at this node (mission rows)
  depth: number;
};

export function checklistPct(t: PlannerTask) {
  const list = Array.isArray(t.checklist) ? t.checklist : [];
  if (list.length === 0) return t.status === "completed" ? 100 : 0;
  return Math.round((list.filter((c) => c?.done).length / list.length) * 100);
}

function rangeOfTasks(tasks: PlannerTask[]): [Date, Date] | null {
  let lo: Date | null = null;
  let hi: Date | null = null;
  for (const t of tasks) {
    const due = parseDateOnly(t.due_date);
    const start = parseDateOnly(t.start_date) ?? due;
    const end = due ?? start;
    if (!start || !end) continue;
    if (!lo || start < lo) lo = start;
    if (!hi || end > hi) hi = end;
  }
  return lo && hi ? [lo, hi] : null;
}

export function buildGroups(tasks: PlannerTask[], ctx: PlannerContext): GroupNode[] {
  const pillarById = new Map(ctx.pillars.map((p) => [p.id, p.title]));
  const initiativeById = new Map(ctx.initiatives.map((i) => [i.id, i.title]));

  type QBucket = Map<string, { pillarLabel: string; inits: Map<string, { initLabel: string; tasks: PlannerTask[] }> }>;
  const quarters = new Map<string, { label: string; pillars: QBucket; year: number; q: number }>();
  const unscheduled: PlannerTask[] = [];

  for (const t of tasks) {
    const due = parseDateOnly(t.due_date) ?? parseDateOnly(t.start_date);
    if (!due) {
      unscheduled.push(t);
      continue;
    }
    const qk = quarterKey(due);
    const qBucket =
      quarters.get(qk) ?? {
        label: quarterLabel(due),
        pillars: new Map(),
        year: due.getFullYear(),
        q: quarterOf(due),
      };
    quarters.set(qk, qBucket);

    const pid = t.pillar_id ?? "unassigned";
    const pillarLabel = (t.pillar_id && pillarById.get(t.pillar_id)) || "Unassigned";
    const pBucket =
      qBucket.pillars.get(pid) ?? { pillarLabel, inits: new Map() };
    qBucket.pillars.set(pid, pBucket);

    const iid = t.initiative_id ?? "unassigned";
    const initLabel = (t.initiative_id && initiativeById.get(t.initiative_id)) || "General";
    const iBucket = pBucket.inits.get(iid) ?? { initLabel, tasks: [] };
    iBucket.tasks.push(t);
    pBucket.inits.set(iid, iBucket);
  }

  const result: GroupNode[] = [];
  const sortedQuarters = [...quarters.entries()].sort(([, a], [, b]) =>
    a.year !== b.year ? a.year - b.year : a.q - b.q,
  );

  for (const [qk, q] of sortedQuarters) {
    const pillarNodes: GroupNode[] = [];
    for (const [pid, p] of q.pillars) {
      const initNodes: GroupNode[] = [];
      for (const [iid, i] of p.inits) {
        const r = rangeOfTasks(i.tasks);
        const pcts = i.tasks.map(checklistPct);
        initNodes.push({
          key: `${qk}|${pid}|${iid}`,
          kind: "initiative",
          label: i.initLabel,
          range: r,
          taskCount: i.tasks.length,
          meanPct: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0,
          children: [],
          tasks: i.tasks.slice().sort(sortByDates),
          depth: 2,
        });
      }
      const allTasks = initNodes.flatMap((n) => n.tasks);
      const r = rangeOfTasks(allTasks);
      const pcts = allTasks.map(checklistPct);
      pillarNodes.push({
        key: `${qk}|${pid}`,
        kind: "pillar",
        label: p.pillarLabel,
        range: r,
        taskCount: allTasks.length,
        meanPct: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0,
        children: initNodes,
        tasks: [],
        depth: 1,
      });
    }
    const allTasks = pillarNodes.flatMap((n) => n.children.flatMap((c) => c.tasks));
    const r = rangeOfTasks(allTasks);
    const pcts = allTasks.map(checklistPct);
    result.push({
      key: qk,
      kind: "quarter",
      label: q.label,
      range: r,
      taskCount: allTasks.length,
      meanPct: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0,
      children: pillarNodes,
      tasks: [],
      depth: 0,
    });
  }

  if (unscheduled.length) {
    result.push({
      key: "unscheduled",
      kind: "quarter",
      label: "Unscheduled",
      range: null,
      taskCount: unscheduled.length,
      meanPct: 0,
      children: [
        {
          key: "unscheduled|all",
          kind: "initiative",
          label: "Missing dates",
          range: null,
          taskCount: unscheduled.length,
          meanPct: 0,
          children: [],
          tasks: unscheduled,
          depth: 2,
        },
      ],
      tasks: [],
      depth: 0,
    });
  }

  return result;
}

function sortByDates(a: PlannerTask, b: PlannerTask) {
  const da = parseDateOnly(a.start_date ?? a.due_date);
  const db = parseDateOnly(b.start_date ?? b.due_date);
  if (da && db) return da.getTime() - db.getTime();
  if (da) return -1;
  if (db) return 1;
  return 0;
}

/* ---------- Visible flattening ---------- */

export type FlatRow =
  | { kind: "quarter"; node: GroupNode; expanded: boolean }
  | { kind: "pillar"; node: GroupNode; expanded: boolean }
  | { kind: "initiative"; node: GroupNode; expanded: boolean }
  | { kind: "mission"; task: PlannerTask; parentKey: string };

export function flattenVisible(
  groups: GroupNode[],
  collapsed: Record<string, boolean>,
): FlatRow[] {
  const rows: FlatRow[] = [];
  for (const q of groups) {
    const qExpanded = !collapsed[q.key];
    rows.push({ kind: "quarter", node: q, expanded: qExpanded });
    if (!qExpanded) continue;
    for (const p of q.children) {
      const pExpanded = !collapsed[p.key];
      // The quarter "Unscheduled" stores tasks under a fake initiative — skip pillar level there.
      if (q.key === "unscheduled") {
        for (const init of q.children) {
          for (const t of init.tasks) rows.push({ kind: "mission", task: t, parentKey: init.key });
        }
        break;
      }
      rows.push({ kind: "pillar", node: p, expanded: pExpanded });
      if (!pExpanded) continue;
      for (const init of p.children) {
        const iExpanded = !collapsed[init.key];
        rows.push({ kind: "initiative", node: init, expanded: iExpanded });
        if (!iExpanded) continue;
        for (const t of init.tasks) rows.push({ kind: "mission", task: t, parentKey: init.key });
      }
    }
  }
  return rows;
}