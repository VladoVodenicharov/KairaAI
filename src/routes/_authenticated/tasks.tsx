import { createFileRoute, Outlet, useMatches } from "@tanstack/react-router";
import { getTasks, listCampaignsFn } from "@/lib/app.functions";
import { getActiveStrategy } from "@/lib/strategy.functions";
import { AppShell, PageHeader } from "@/components/AppShell";
import { RouteError, RoutePending } from "@/components/RouteBoundary";
import { FocusToday } from "@/components/planner/FocusToday";
import { FiltersBar } from "@/components/planner/FiltersBar";
import { ViewTabs } from "@/components/planner/ViewTabs";
import { CalendarView } from "@/components/planner/CalendarView";
import { BoardView } from "@/components/planner/BoardView";
import { TimelineView } from "@/components/planner/TimelineView";
import { QuickActions } from "@/components/planner/QuickActions";
import { PlannerProvider } from "@/components/planner/hooks/usePlannerStore";
import { MissionSidePanel } from "@/components/planner/MissionSidePanel";
import { BulkActionBar } from "@/components/planner/BulkActionBar";
import { InsightsStrip } from "@/components/planner/InsightsStrip";
import { Disclosure } from "@/components/ui-ext";
import { useMemo } from "react";
import { daysUntil } from "@/components/planner/types";
import { usePlannerPrefs } from "@/components/planner/hooks/usePlannerPrefs";
import { useMissionFilters } from "@/components/planner/hooks/useMissionFilters";
import type {
  PlannerContext,
  PlannerTask,
  ChecklistItem,
  PillarLite,
  InitiativeLite,
  CampaignLite,
} from "@/components/planner/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const Route = createFileRoute("/_authenticated/tasks")({
  loader: async () => {
    const [tasks, strategy, campaigns] = await Promise.all([
      getTasks(),
      getActiveStrategy().catch(() => null),
      listCampaignsFn().catch(() => [] as any[]),
    ]);
    return { tasks, strategy, campaigns };
  },
  component: TasksLayout,
  errorComponent: RouteError,
  pendingComponent: () => <RoutePending label="Missions" />,
});

function TasksLayout() {
  const matches = useMatches();
  const isDetail = matches.some((m) => m.routeId === "/_authenticated/tasks/$taskId");
  if (isDetail) return <Outlet />;
  return <MissionPlanner />;
}

function normalizeChecklist(raw: unknown): ChecklistItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((c: any) => (c && typeof c === "object" ? { label: String(c.label ?? ""), done: Boolean(c.done) } : null))
    .filter(Boolean) as ChecklistItem[];
}

function buildContext(strategy: any, campaigns: any[]): PlannerContext {
  const pillars: PillarLite[] = (strategy?.pillars ?? []).map((p: any) => ({
    id: p.id,
    title: p.title ?? p.name ?? "Pillar",
    color: p.color ?? null,
  }));
  const initiatives: InitiativeLite[] = [];
  for (const p of strategy?.pillars ?? []) {
    for (const o of p.objectives ?? []) {
      for (const i of o.initiatives ?? []) {
        initiatives.push({ id: i.id, title: i.title ?? "Initiative", pillar_id: p.id });
      }
    }
  }
  const campaignList: CampaignLite[] = (campaigns ?? []).map((c: any) => ({
    id: c.id,
    name: c.name ?? c.title ?? "Campaign",
  }));
  return { pillars, initiatives, campaigns: campaignList };
}

function MissionPlanner() {
  const { tasks: rawTasks, strategy, campaigns } = Route.useLoaderData() as {
    tasks: any[];
    strategy: any;
    campaigns: any[];
  };

  const tasks: PlannerTask[] = (rawTasks ?? []).map((t: any) => ({
    id: t.id,
    title: t.title ?? "Untitled mission",
    description: t.description ?? null,
    category: t.category ?? "",
    status: t.status ?? "active",
    impact: Number(t.impact ?? 0),
    priority: Number(t.priority ?? 0),
    effort: t.effort ?? null,
    due_date: t.due_date ?? null,
    start_date: t.start_date ?? null,
    pillar_id: t.pillar_id ?? null,
    initiative_id: t.initiative_id ?? null,
    campaign_id: t.campaign_id ?? null,
    quarter: t.quarter != null ? Number(t.quarter) : null,
    checklist: normalizeChecklist(t.checklist),
  }));

  const context = buildContext(strategy, campaigns);
  const {
    view, filters, calendarMode, hydrated,
    setView, setCalendarMode, setFilters, resetFilters,
  } = usePlannerPrefs();
  const filtered = useMissionFilters(tasks, filters);
  const headline = useMemo(() => {
    let upcoming = 0;
    let overdue = 0;
    for (const t of tasks) {
      if (t.status === "completed") continue;
      const d = daysUntil(t.due_date);
      if (d === null) continue;
      if (d < 0) overdue++;
      else if (d <= 7) upcoming++;
    }
    return { upcoming, overdue };
  }, [tasks]);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Mission Planner"
        title="Plan, prioritize, and ship."
        description="A single workspace to see what matters today and what's coming next."
      />

      <PlannerProvider initialTasks={tasks}>
        <FocusToday tasks={tasks} context={context} onViewCalendar={() => setView("calendar")} />

        <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-foreground-muted">
          <span>
            <span className="text-foreground font-medium tabular-nums">{headline.upcoming}</span> due this week
          </span>
          <span>·</span>
          <span>
            <span className={`tabular-nums ${headline.overdue > 0 ? "text-[color:var(--danger)] font-medium" : "text-foreground"}`}>{headline.overdue}</span> overdue
          </span>
          <div className="ml-auto" />
        </div>
        <div className="mb-6">
          <Disclosure label="More stats" hideLabel="Hide stats">
            <InsightsStrip tasks={tasks} />
          </Disclosure>
        </div>
        <div className="mb-6">
          <Disclosure label="Filters" hideLabel="Hide filters">
            <FiltersBar
              filters={filters}
              setFilters={setFilters}
              resetFilters={resetFilters}
              context={context}
            />
          </Disclosure>
        </div>

      <div className="mb-5 flex items-center justify-between">
        <ViewTabs view={view} onChange={setView} />
        <div className="text-[12px] text-foreground-muted">
          {filtered.length} of {tasks.length} missions
        </div>
      </div>

      {hydrated && (
        <div className="pb-24">
          {view === "calendar" && (
            <CalendarView
              tasks={filtered}
              mode={calendarMode}
              onModeChange={setCalendarMode}
            />
          )}
          {view === "board" && <BoardView tasks={filtered} />}
          {view === "timeline" && <TimelineView tasks={filtered} context={context} />}
          {filtered.length === 0 && view !== "calendar" && (
            <div className="mt-6 rounded-xl border border-border p-10 text-center text-sm text-foreground-muted">
              No missions match the current filters.
            </div>
          )}
        </div>
      )}

        <MissionSidePanel context={context} />
        <BulkActionBar />
        <QuickActions />
      </PlannerProvider>
    </AppShell>
  );
}