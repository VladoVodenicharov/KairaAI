import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight as ChevRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { daysUntil, priorityTone, type PlannerContext, type PlannerTask } from "./types";
import { usePlanner } from "./hooks/usePlannerStore";
import { usePlannerPrefs } from "./hooks/usePlannerPrefs";
import {
  addDays,
  buildGroups,
  buildZoom,
  daysBetween,
  flattenVisible,
  navStep,
  parseDateOnly,
  startOfDay,
  ymd,
  type FlatRow,
  type GroupNode,
  type Zoom,
  type ZoomCfg,
} from "./timeline/gantt-utils";

const RAIL_WIDTH = 280;
const ROW_H = {
  quarter: 40,
  pillar: 32,
  initiative: 28,
  mission: 36,
} as const;

function rowHeight(r: FlatRow) {
  return r.kind === "mission" ? ROW_H.mission : ROW_H[r.kind];
}

/* ---------- Main view ---------- */

export function TimelineView({
  tasks,
  context,
}: {
  tasks: PlannerTask[];
  context: PlannerContext;
}) {
  const isMobile = useIsMobile();
  const { timelineZoom, timelineCollapsed, setTimelineZoom, toggleTimelineCollapsed } =
    usePlannerPrefs();
  const [cursor, setCursor] = useState<Date>(() => startOfDay(new Date()));

  const cfg = useMemo(() => buildZoom(timelineZoom, cursor), [timelineZoom, cursor]);
  const groups = useMemo(() => buildGroups(tasks, context), [tasks, context]);
  const rows = useMemo(
    () => flattenVisible(groups, timelineCollapsed),
    [groups, timelineCollapsed],
  );

  if (isMobile) {
    return (
      <div className="rounded-2xl border border-border bg-card p-4">
        <MobileStackedRows groups={groups} />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <Toolbar
        cursor={cursor}
        zoom={timelineZoom}
        onZoom={setTimelineZoom}
        onNav={(dir) => setCursor((c) => navStep(timelineZoom, c, dir))}
        onToday={() => setCursor(startOfDay(new Date()))}
        cfg={cfg}
      />
      <GanttSurface
        rows={rows}
        cfg={cfg}
        collapsed={timelineCollapsed}
        onToggle={toggleTimelineCollapsed}
      />
    </div>
  );
}

/* ---------- Toolbar ---------- */

function Toolbar({
  cursor,
  zoom,
  onZoom,
  onNav,
  onToday,
  cfg,
}: {
  cursor: Date;
  zoom: Zoom;
  onZoom: (z: Zoom) => void;
  onNav: (dir: -1 | 1) => void;
  onToday: () => void;
  cfg: ZoomCfg;
}) {
  const end = addDays(cfg.origin, cfg.totalDays - 1);
  const label =
    zoom === "year"
      ? `${cursor.getFullYear()}`
      : `${cfg.origin.toLocaleString(undefined, { month: "short", year: "numeric" })} – ${end.toLocaleString(undefined, { month: "short", year: "numeric" })}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-border">
      <div className="font-display text-[18px] text-foreground">{label}</div>
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center gap-0.5 rounded-md border border-border bg-[color:var(--surface-alt)] p-0.5">
          {(["month", "quarter", "year"] as Zoom[]).map((z) => (
            <button
              key={z}
              onClick={() => onZoom(z)}
              className={cn(
                "h-7 px-2.5 text-xs rounded transition-colors capitalize",
                zoom === z
                  ? "bg-card text-foreground shadow-xs"
                  : "text-foreground-muted hover:text-foreground",
              )}
            >
              {z}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onToday}>Today</Button>
          <Button variant="ghost" size="icon" onClick={() => onNav(-1)} aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onNav(1)} aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Surface ---------- */

function GanttSurface({
  rows,
  cfg,
  collapsed,
  onToggle,
}: {
  rows: FlatRow[];
  cfg: ZoomCfg;
  collapsed: Record<string, boolean>;
  onToggle: (key: string) => void;
}) {
  const { patch, byId, openMission, toggleSelected } = usePlanner();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const totalWidth = Math.max(600, cfg.totalDays * cfg.pxPerDay);

  const handleDragEnd = useCallback(
    (e: DragEndEvent) => {
      const data = e.active.data.current as
        | { kind: "move" | "resize-start" | "resize-end"; taskId: string }
        | undefined;
      if (!data) return;
      const deltaDays = Math.round(e.delta.x / cfg.pxPerDay);
      if (deltaDays === 0) return;
      const task = byId.get(data.taskId);
      if (!task) return;

      const startD = parseDateOnly(task.start_date);
      const dueD = parseDateOnly(task.due_date);

      if (data.kind === "move") {
        const ns = startD ? addDays(startD, deltaDays) : null;
        const nd = dueD ? addDays(dueD, deltaDays) : null;
        void patch(task.id, {
          start_date: ns ? ymd(ns) : null,
          due_date: nd ? ymd(nd) : null,
        });
      } else if (data.kind === "resize-end") {
        if (!dueD) return;
        let nd = addDays(dueD, deltaDays);
        if (startD && nd < startD) nd = startD;
        void patch(task.id, { due_date: ymd(nd) });
      } else if (data.kind === "resize-start") {
        if (!startD) return;
        let ns = addDays(startD, deltaDays);
        if (dueD && ns > dueD) ns = dueD;
        void patch(task.id, { start_date: ymd(ns) });
      }
    },
    [cfg.pxPerDay, byId, patch],
  );

  return (
    <div className="flex">
      {/* Rail */}
      <div
        className="shrink-0 border-r border-border bg-card"
        style={{ width: RAIL_WIDTH }}
      >
        <div className="h-[56px] border-b border-border bg-[color:var(--surface-alt)]/60" />
        <div role="tree" aria-label="Mission groups">
          {rows.map((r, i) => (
            <RailRow
              key={`r-${i}-${rowKey(r)}`}
              row={r}
              collapsed={collapsed}
              onToggle={onToggle}
              onOpen={openMission}
            />
          ))}
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div style={{ width: totalWidth, position: "relative" }}>
            <CanvasHeader cfg={cfg} />
            <CanvasBody
              rows={rows}
              cfg={cfg}
              onOpen={openMission}
              onAddSelect={(id) => toggleSelected(id, true)}
            />
          </div>
        </DndContext>
      </div>
    </div>
  );
}

function rowKey(r: FlatRow) {
  return r.kind === "mission" ? r.task.id : r.node.key;
}

/* ---------- Rail rows ---------- */

function RailRow({
  row,
  collapsed,
  onToggle,
  onOpen,
}: {
  row: FlatRow;
  collapsed: Record<string, boolean>;
  onToggle: (k: string) => void;
  onOpen: (id: string) => void;
}) {
  if (row.kind === "mission") {
    return (
      <button
        onClick={() => onOpen(row.task.id)}
        className="w-full flex items-center gap-2 px-4 h-9 border-b border-border text-left text-[13px] text-foreground hover:bg-[color:var(--surface-hover)]"
        style={{ paddingLeft: 56 }}
        title={row.task.title}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${priorityTone(row.task.priority, row.task.impact).dot}`}
        />
        <span className="truncate">{row.task.title}</span>
      </button>
    );
  }
  const node = row.node;
  const isCollapsed = !!collapsed[node.key];
  const padding = node.kind === "quarter" ? 12 : node.kind === "pillar" ? 28 : 44;
  const h =
    node.kind === "quarter"
      ? ROW_H.quarter
      : node.kind === "pillar"
        ? ROW_H.pillar
        : ROW_H.initiative;

  return (
    <div
      role="treeitem"
      aria-expanded={!isCollapsed}
      className={cn(
        "flex items-center gap-2 pr-3 border-b border-border",
        node.kind === "quarter" && "bg-[color:var(--surface-alt)]/60 font-display text-[14px] text-foreground",
        node.kind === "pillar" && "bg-[color:var(--surface-alt)]/30 text-[13px] text-foreground",
        node.kind === "initiative" && "text-[12px] text-foreground-muted",
      )}
      style={{ height: h, paddingLeft: padding }}
    >
      <button
        onClick={() => onToggle(node.key)}
        className="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-[color:var(--surface-hover)]"
        aria-label={isCollapsed ? "Expand" : "Collapse"}
      >
        {isCollapsed ? <ChevRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      <span className="truncate flex-1" title={node.label}>
        {node.label}
      </span>
      <span className="text-[10.5px] text-foreground-muted shrink-0">{node.taskCount}</span>
    </div>
  );
}

/* ---------- Canvas header ---------- */

function CanvasHeader({ cfg }: { cfg: ZoomCfg }) {
  const months: { x: number; w: number; label: string; isQStart: boolean }[] = [];
  const cur = new Date(cfg.origin);
  while (cur <= addDays(cfg.origin, cfg.totalDays - 1)) {
    const ms = new Date(cur.getFullYear(), cur.getMonth(), 1);
    const me = new Date(cur.getFullYear(), cur.getMonth() + 1, 0);
    const xs = Math.max(0, daysBetween(cfg.origin, ms));
    const xe = Math.min(cfg.totalDays - 1, daysBetween(cfg.origin, me));
    months.push({
      x: xs * cfg.pxPerDay,
      w: Math.max(1, (xe - xs + 1) * cfg.pxPerDay),
      label: ms.toLocaleString(undefined, {
        month: cfg.zoom === "year" ? "short" : "long",
        year: cfg.zoom === "year" ? undefined : "numeric",
      }),
      isQStart: ms.getMonth() % 3 === 0,
    });
    cur.setMonth(cur.getMonth() + 1);
    cur.setDate(1);
  }

  // Sub-band ticks
  const ticks: { x: number; label: string; major: boolean }[] = [];
  if (cfg.zoom === "month") {
    // weekly Mondays + day numbers
    for (let d = 0; d < cfg.totalDays; d++) {
      const date = addDays(cfg.origin, d);
      const isMon = date.getDay() === 1;
      ticks.push({
        x: d * cfg.pxPerDay,
        label: isMon ? String(date.getDate()) : "",
        major: isMon,
      });
    }
  } else if (cfg.zoom === "quarter") {
    for (let d = 0; d < cfg.totalDays; d++) {
      const date = addDays(cfg.origin, d);
      if (date.getDay() === 1) {
        ticks.push({ x: d * cfg.pxPerDay, label: `${date.getDate()}`, major: true });
      }
    }
  }

  const todayOffset = daysBetween(cfg.origin, startOfDay(new Date()));
  const todayInside = todayOffset >= 0 && todayOffset < cfg.totalDays;

  return (
    <div className="sticky top-0 z-10 bg-card border-b border-border" style={{ height: 56 }}>
      <div className="relative h-7 border-b border-border bg-[color:var(--surface-alt)]/60">
        {months.map((m, i) => (
          <div
            key={i}
            className={cn(
              "absolute top-0 bottom-0 flex items-center px-2 text-[11px] text-foreground-muted",
              m.isQStart && "border-l border-[color:var(--lavender-haze)]/40",
            )}
            style={{ left: m.x, width: m.w }}
          >
            <span className="truncate">{m.label}</span>
          </div>
        ))}
      </div>
      <div className="relative h-7">
        {ticks.map((t, i) => (
          <div
            key={i}
            className={cn(
              "absolute top-0 bottom-0 border-l text-[10px] text-foreground-muted pl-1 pt-0.5",
              t.major ? "border-border" : "border-border/40",
            )}
            style={{ left: t.x }}
          >
            {t.label}
          </div>
        ))}
        {todayInside && (
          <div
            className="absolute top-0 bottom-0 w-px bg-[color:var(--lavender-haze)]"
            style={{ left: todayOffset * cfg.pxPerDay }}
            aria-hidden
          >
            <span className="absolute -top-0.5 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-[color:var(--lavender-haze)] text-[9px] font-semibold text-[color:var(--night-indigo)]">
              Today
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Canvas body ---------- */

function CanvasBody({
  rows,
  cfg,
  onOpen,
  onAddSelect,
}: {
  rows: FlatRow[];
  cfg: ZoomCfg;
  onOpen: (id: string) => void;
  onAddSelect: (id: string) => void;
}) {
  const todayOffset = daysBetween(cfg.origin, startOfDay(new Date()));
  const todayInside = todayOffset >= 0 && todayOffset < cfg.totalDays;

  // Weekend stripes only on month zoom
  const weekendBands =
    cfg.zoom === "month"
      ? Array.from({ length: cfg.totalDays }, (_, d) => {
          const day = addDays(cfg.origin, d).getDay();
          return day === 0 || day === 6;
        })
      : null;

  // Quarter dividers
  const quarterDividers: number[] = [];
  for (let d = 0; d < cfg.totalDays; d++) {
    const date = addDays(cfg.origin, d);
    if (date.getDate() === 1 && date.getMonth() % 3 === 0) {
      quarterDividers.push(d * cfg.pxPerDay);
    }
  }

  return (
    <div className="relative">
      {/* background bands */}
      {weekendBands && (
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          {weekendBands.map((isWeekend, d) =>
            isWeekend ? (
              <div
                key={d}
                className="absolute top-0 bottom-0 bg-[color:var(--surface-alt)]/40"
                style={{ left: d * cfg.pxPerDay, width: cfg.pxPerDay }}
              />
            ) : null,
          )}
        </div>
      )}
      {quarterDividers.map((x, i) => (
        <div
          key={i}
          className="absolute top-0 bottom-0 w-px bg-[color:var(--lavender-haze)]/30 pointer-events-none"
          style={{ left: x }}
          aria-hidden
        />
      ))}
      {todayInside && (
        <div
          className="absolute top-0 bottom-0 w-px bg-[color:var(--lavender-haze)] pointer-events-none"
          style={{ left: todayOffset * cfg.pxPerDay }}
          aria-hidden
        />
      )}

      {rows.map((r, i) => (
        <CanvasRow
          key={`c-${i}-${rowKey(r)}`}
          row={r}
          cfg={cfg}
          onOpen={onOpen}
          onAddSelect={onAddSelect}
        />
      ))}
    </div>
  );
}

function CanvasRow({
  row,
  cfg,
  onOpen,
  onAddSelect,
}: {
  row: FlatRow;
  cfg: ZoomCfg;
  onOpen: (id: string) => void;
  onAddSelect: (id: string) => void;
}) {
  const h = rowHeight(row);

  if (row.kind === "mission") {
    return (
      <div
        className="relative border-b border-border hover:bg-[color:var(--surface-hover)]/30"
        style={{ height: h }}
      >
        <MissionBar task={row.task} cfg={cfg} onOpen={onOpen} onAddSelect={onAddSelect} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative border-b border-border",
        row.node.kind === "quarter" && "bg-[color:var(--surface-alt)]/40",
        row.node.kind === "pillar" && "bg-[color:var(--surface-alt)]/20",
      )}
      style={{ height: h }}
    >
      {row.expanded && row.node.range && (
        <RollupBar cfg={cfg} range={row.node.range} meanPct={row.node.meanPct} />
      )}
    </div>
  );
}

function RollupBar({
  cfg,
  range,
  meanPct,
}: {
  cfg: ZoomCfg;
  range: [Date, Date];
  meanPct: number;
}) {
  const [lo, hi] = range;
  const offset = Math.max(0, daysBetween(cfg.origin, lo));
  const span = Math.max(1, daysBetween(lo, hi) + 1);
  const clipped = Math.min(span, cfg.totalDays - offset);
  if (clipped <= 0) return null;
  return (
    <div
      className="absolute top-1/2 -translate-y-1/2 h-2.5 rounded-full bg-[color:var(--surface)] border border-border overflow-hidden"
      style={{ left: offset * cfg.pxPerDay, width: clipped * cfg.pxPerDay }}
      aria-hidden
    >
      <div
        className="h-full bg-[color:var(--lavender-haze)]/40"
        style={{ width: `${meanPct}%` }}
      />
    </div>
  );
}

/* ---------- Mission bar ---------- */

function MissionBar({
  task,
  cfg,
  onOpen,
  onAddSelect,
}: {
  task: PlannerTask;
  cfg: ZoomCfg;
  onOpen: (id: string) => void;
  onAddSelect: (id: string) => void;
}) {
  const due = parseDateOnly(task.due_date);
  const start = parseDateOnly(task.start_date) ?? due;
  const tone = priorityTone(task.priority, task.impact);
  const overdue = task.status !== "completed" && (daysUntil(task.due_date) ?? 0) < 0;
  const completed = task.status === "completed";
  const isMilestone = start && due && start.getTime() === due.getTime();
  const pct = Math.max(
    0,
    Math.min(
      100,
      Array.isArray(task.checklist) && task.checklist.length
        ? Math.round((task.checklist.filter((c) => c?.done).length / task.checklist.length) * 100)
        : completed
          ? 100
          : 0,
    ),
  );

  const { selectedIds } = usePlanner();
  const selected = selectedIds.has(task.id);

  // useDraggable must be called unconditionally — register even when no dates,
  // we just won't render the bar.
  const move = useDraggable({
    id: `tlm:${task.id}`,
    data: { kind: "move", taskId: task.id },
    disabled: cfg.zoom === "year",
  });
  const rs = useDraggable({
    id: `tlrs:${task.id}`,
    data: { kind: "resize-start", taskId: task.id },
    disabled: cfg.zoom === "year",
  });
  const re = useDraggable({
    id: `tlre:${task.id}`,
    data: { kind: "resize-end", taskId: task.id },
    disabled: cfg.zoom === "year",
  });

  if (!due || !start) {
    return (
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-foreground-muted italic">
        No dates
      </div>
    );
  }

  const offset = Math.max(0, daysBetween(cfg.origin, start));
  const span = Math.max(1, daysBetween(start, due) + 1);
  const clipped = Math.min(span, cfg.totalDays - offset);
  if (clipped <= 0) return null;

  const left = offset * cfg.pxPerDay;
  const width = Math.max(cfg.zoom === "year" ? 6 : 20, clipped * cfg.pxPerDay - 2);
  const tx = move.transform?.x ?? 0;

  if (isMilestone) {
    return (
      <button
        ref={move.setNodeRef}
        {...move.listeners}
        {...move.attributes}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey) onAddSelect(task.id);
          else onOpen(task.id);
        }}
        title={`${task.title} • ${ymd(due)}`}
        className={cn(
          "absolute top-1/2 -translate-y-1/2 grid place-items-center cursor-grab active:cursor-grabbing",
        )}
        style={{ left: left + tx - 8, width: 16, height: 16 }}
      >
        <span
          className={cn(
            "block h-3 w-3 rotate-45",
            tone.dot,
            selected && "ring-2 ring-[color:var(--lavender-haze)] ring-offset-1",
          )}
        />
      </button>
    );
  }

  return (
    <div
      ref={move.setNodeRef}
      {...move.listeners}
      {...move.attributes}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey) onAddSelect(task.id);
        else onOpen(task.id);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(task.id);
      }}
      aria-label={`${task.title}, ${ymd(start)} to ${ymd(due)}, ${tone.label} priority`}
      title={`${task.title}\n${ymd(start)} → ${ymd(due)}`}
      className={cn(
        "absolute top-1/2 -translate-y-1/2 h-6 rounded-md flex items-center gap-1.5 px-2 text-[11px] cursor-grab active:cursor-grabbing select-none transition-shadow",
        completed
          ? "bg-success/15 text-foreground"
          : overdue
            ? "bg-[color:var(--destructive)]/15 text-[color:var(--destructive)] ring-1 ring-[color:var(--destructive)]/40"
            : "bg-[color:var(--surface-alt)] text-foreground hover:bg-[color:var(--surface-hover)]",
        selected && "ring-2 ring-[color:var(--lavender-haze)]",
      )}
      style={{ left: left + tx, width, transform: undefined }}
    >
      {/* progress fill */}
      {!completed && pct > 0 && (
        <span
          className="absolute inset-y-0 left-0 rounded-l-md bg-[color:var(--lavender-haze)]/25 pointer-events-none"
          style={{ width: `${pct}%` }}
          aria-hidden
        />
      )}
      {cfg.zoom !== "year" && (
        <>
          <span
            ref={rs.setNodeRef}
            {...rs.listeners}
            {...rs.attributes}
            onClick={(e) => e.stopPropagation()}
            className="absolute -left-1 top-0 bottom-0 w-2 cursor-ew-resize opacity-0 hover:opacity-100"
            aria-label="Resize start"
            style={{ transform: `translateX(${rs.transform?.x ?? 0}px)` }}
          />
          <span
            ref={re.setNodeRef}
            {...re.listeners}
            {...re.attributes}
            onClick={(e) => e.stopPropagation()}
            className="absolute -right-1 top-0 bottom-0 w-2 cursor-ew-resize opacity-0 hover:opacity-100"
            aria-label="Resize end"
            style={{ transform: `translateX(${re.transform?.x ?? 0}px)` }}
          />
        </>
      )}
      <span className={`relative h-1.5 w-1.5 rounded-full shrink-0 ${tone.dot}`} aria-hidden />
      {completed && <span className="relative text-success">✓</span>}
      <span className="relative truncate flex-1">{task.title}</span>
    </div>
  );
}

/* ---------- Mobile fallback ---------- */

function MobileStackedRows({ groups }: { groups: GroupNode[] }) {
  const { openMission } = usePlanner();
  return (
    <div className="space-y-4">
      {groups.map((q) => (
        <div key={q.key}>
          <div className="font-display text-[15px] mb-2">{q.label}</div>
          <div className="space-y-2">
            {q.children.flatMap((p) => p.children).flatMap((i) => i.tasks).concat(q.tasks).map((t) => {
              const tone = priorityTone(t.priority, t.impact);
              return (
                <button
                  key={t.id}
                  onClick={() => openMission(t.id)}
                  className="w-full rounded-lg border border-border bg-[color:var(--surface-alt)]/40 px-3 py-2 text-left text-sm hover:bg-[color:var(--surface-hover)]"
                >
                  <div className="flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                    <span className="truncate">{t.title}</span>
                  </div>
                  <div className="text-[11px] text-foreground-muted mt-0.5">
                    {t.start_date ? t.start_date.slice(0, 10) : "—"} → {t.due_date ? t.due_date.slice(0, 10) : "—"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// suppress unused import warning for useEffect during future-proofing
void useEffect;