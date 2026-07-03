import { useCallback, useEffect, useState } from "react";

const KEY = "kaira.missions.planner.v2";

export type PlannerView = "calendar" | "board" | "timeline";

export type CalendarMode = "month" | "quarter" | "year";

export type TimelineZoom = "month" | "quarter" | "year";

export type DueWindow = "any" | "overdue" | "today" | "week" | "month" | "no_date";

export type PlannerFilters = {
  search: string;
  status: "any" | "active" | "completed";
  priority: "any" | "high" | "medium" | "low";
  quarter: "any" | "1" | "2" | "3" | "4";
  pillarId: string; // "any" or id
  initiativeId: string;
  campaignId: string;
  due: DueWindow;
};

export type PlannerPrefs = {
  view: PlannerView;
  calendarMode: CalendarMode;
  timelineZoom: TimelineZoom;
  timelineCollapsed: Record<string, boolean>;
  filters: PlannerFilters;
};

export const DEFAULT_FILTERS: PlannerFilters = {
  search: "",
  status: "active",
  priority: "any",
  quarter: "any",
  pillarId: "any",
  initiativeId: "any",
  campaignId: "any",
  due: "any",
};

const DEFAULT_PREFS: PlannerPrefs = {
  view: "calendar",
  calendarMode: "month",
  timelineZoom: "month",
  timelineCollapsed: {},
  filters: DEFAULT_FILTERS,
};

function read(): PlannerPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PlannerPrefs>;
    return {
      view: (parsed.view as PlannerView) ?? DEFAULT_PREFS.view,
      calendarMode: (parsed.calendarMode as CalendarMode) ?? DEFAULT_PREFS.calendarMode,
      timelineZoom: (parsed.timelineZoom as TimelineZoom) ?? DEFAULT_PREFS.timelineZoom,
      timelineCollapsed:
        parsed.timelineCollapsed && typeof parsed.timelineCollapsed === "object"
          ? (parsed.timelineCollapsed as Record<string, boolean>)
          : {},
      filters: { ...DEFAULT_FILTERS, ...(parsed.filters ?? {}) },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function write(p: PlannerPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // ignore quota or private-mode failures
  }
}

export function usePlannerPrefs() {
  const [prefs, setPrefs] = useState<PlannerPrefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setPrefs(read());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) write(prefs);
  }, [prefs, hydrated]);

  const setView = useCallback((view: PlannerView) => setPrefs((p) => ({ ...p, view })), []);
  const setCalendarMode = useCallback(
    (calendarMode: CalendarMode) => setPrefs((p) => ({ ...p, calendarMode })),
    [],
  );
  const setTimelineZoom = useCallback(
    (timelineZoom: TimelineZoom) => setPrefs((p) => ({ ...p, timelineZoom })),
    [],
  );
  const toggleTimelineCollapsed = useCallback(
    (key: string) =>
      setPrefs((p) => ({
        ...p,
        timelineCollapsed: { ...p.timelineCollapsed, [key]: !p.timelineCollapsed[key] },
      })),
    [],
  );
  const setFilters = useCallback(
    (updater: (f: PlannerFilters) => PlannerFilters) =>
      setPrefs((p) => ({ ...p, filters: updater(p.filters) })),
    [],
  );
  const resetFilters = useCallback(() => setPrefs((p) => ({ ...p, filters: DEFAULT_FILTERS })), []);

  return {
    ...prefs,
    hydrated,
    setView,
    setCalendarMode,
    setTimelineZoom,
    toggleTimelineCollapsed,
    setFilters,
    resetFilters,
  };
}