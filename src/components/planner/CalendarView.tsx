import { useCallback, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { daysUntil, priorityTone, type PlannerTask } from "./types";
import { MissionCard } from "./MissionCard";
import { usePlanner } from "./hooks/usePlannerStore";
import { DaySheet } from "./DaySheet";
import { useCalendarPrefs } from "./hooks/useCalendarPrefs";
import type { CalendarMode } from "./hooks/usePlannerPrefs";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addMonths(d: Date, n: number) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parseYmd(s: string): Date {
  const [y, m, dd] = s.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, dd ?? 1);
}
function diffDays(a: Date, b: Date) {
  const A = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const B = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((A.getTime() - B.getTime()) / 86_400_000);
}
function parseDateOnly(s: string | null) {
  if (!s) return null;
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function CalendarView({
  tasks,
  mode,
  onModeChange,
}: {
  tasks: PlannerTask[];
  mode: CalendarMode;
  onModeChange: (m: CalendarMode) => void;
}) {
  const isMobile = useIsMobile();
  const { cursor, setCursor } = useCalendarPrefs();
  const { patch, byId } = usePlanner();
  const [daySheet, setDaySheet] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const handleDragEnd = useCallback(
    (e: DragEndEvent) => {
      if (!e.over) return;
      const overId = String(e.over.id);
      if (!overId.startsWith("day:")) return;
      const toYmd = overId.slice(4);
      const toDate = parseYmd(toYmd);

      const data = e.active.data.current as
        | { kind: "move" | "resize-start" | "resize-end"; taskId: string; fromYmd: string }
        | undefined;
      if (!data) return;
      const task = byId.get(data.taskId);
      if (!task) return;
      const fromDate = parseYmd(data.fromYmd);
      const delta = diffDays(toDate, fromDate);
      if (delta === 0) return;

      if (data.kind === "move") {
        const start = task.start_date ? parseDateOnly(task.start_date) : null;
        const due = task.due_date ? parseDateOnly(task.due_date) : null;
        const newStart = start ? new Date(start.getTime() + delta * 86_400_000) : null;
        const newDue = due ? new Date(due.getTime() + delta * 86_400_000) : null;
        void patch(task.id, {
          start_date: newStart ? ymd(newStart) : null,
          due_date: newDue ? ymd(newDue) : null,
        });
      } else if (data.kind === "resize-end") {
        const start = task.start_date ? parseDateOnly(task.start_date) : null;
        let newDue = toDate;
        if (start && newDue < start) newDue = start;
        void patch(task.id, { due_date: ymd(newDue) });
      } else if (data.kind === "resize-start") {
        const due = task.due_date ? parseDateOnly(task.due_date) : null;
        let newStart = toDate;
        if (due && newStart > due) newStart = due;
        void patch(task.id, { start_date: ymd(newStart) });
      }
    },
    [byId, patch],
  );

  const navUnit = mode === "month" ? 1 : mode === "quarter" ? 3 : 12;
  const headerLabel = useMemo(() => {
    if (mode === "month") return cursor.toLocaleString(undefined, { month: "long", year: "numeric" });
    if (mode === "quarter") {
      const end = addMonths(cursor, 2);
      return `${cursor.toLocaleString(undefined, { month: "short" })} – ${end.toLocaleString(undefined, { month: "short", year: "numeric" })}`;
    }
    return `${cursor.getFullYear()}`;
  }, [cursor, mode]);

  if (isMobile && mode === "month") return <AgendaList tasks={tasks} />;

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-border">
          <div className="font-display text-[18px] text-foreground">{headerLabel}</div>
          <div className="flex items-center gap-2">
            <CalendarModeTabs mode={mode} onChange={onModeChange} />
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setCursor(startOfMonth(new Date()))}>Today</Button>
              <Button variant="ghost" size="icon" onClick={() => setCursor(addMonths(cursor, -navUnit))} aria-label="Previous">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setCursor(addMonths(cursor, navUnit))} aria-label="Next">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {mode === "month" && (
          <MonthGrid cursor={cursor} tasks={tasks} onOpenDay={setDaySheet} />
        )}
        {mode === "quarter" && (
          <div className="grid grid-cols-1 md:grid-cols-3 divide-x divide-border">
            {[0, 1, 2].map((i) => {
              const c = addMonths(cursor, i);
              return (
                <div key={i}>
                  <div className="px-4 py-2 text-[12px] uppercase tracking-[0.16em] text-foreground-muted border-b border-border bg-[color:var(--surface-alt)]">
                    {c.toLocaleString(undefined, { month: "long", year: "numeric" })}
                  </div>
                  <MonthGrid cursor={c} tasks={tasks} onOpenDay={setDaySheet} compact />
                </div>
              );
            })}
          </div>
        )}
        {mode === "year" && (
          <YearGrid
            year={cursor.getFullYear()}
            tasks={tasks}
            onJumpMonth={(d) => { setCursor(d); onModeChange("month"); }}
            onOpenDay={setDaySheet}
          />
        )}
      </div>

      <DaySheet
        dayKey={daySheet}
        tasks={tasksForDayList(tasks, daySheet)}
        onClose={() => setDaySheet(null)}
      />
    </DndContext>
  );
}

function CalendarModeTabs({
  mode,
  onChange,
}: {
  mode: CalendarMode;
  onChange: (m: CalendarMode) => void;
}) {
  const items: { v: CalendarMode; label: string }[] = [
    { v: "month", label: "Month" },
    { v: "quarter", label: "Quarter" },
    { v: "year", label: "Year" },
  ];
  return (
    <div className="inline-flex items-center gap-0.5 rounded-md border border-border bg-[color:var(--surface-alt)] p-0.5">
      {items.map((i) => (
        <button
          key={i.v}
          onClick={() => onChange(i.v)}
          className={cn(
            "h-7 px-2.5 text-xs rounded transition-colors",
            mode === i.v ? "bg-card text-foreground shadow-xs" : "text-foreground-muted hover:text-foreground",
          )}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}

function tasksByDayMap(tasks: PlannerTask[]) {
  const map = new Map<string, PlannerTask[]>();
  for (const t of tasks) {
    const due = parseDateOnly(t.due_date);
    if (!due) continue;
    const start = parseDateOnly(t.start_date) ?? due;
    const cur = new Date(start);
    while (cur.getTime() <= due.getTime()) {
      const k = ymd(cur);
      const arr = map.get(k) ?? [];
      arr.push(t);
      map.set(k, arr);
      cur.setDate(cur.getDate() + 1);
    }
  }
  return map;
}

function tasksForDayList(tasks: PlannerTask[], dayKey: string | null) {
  if (!dayKey) return [];
  return tasksByDayMap(tasks).get(dayKey) ?? [];
}

function MonthGrid({
  cursor,
  tasks,
  onOpenDay,
  compact = false,
}: {
  cursor: Date;
  tasks: PlannerTask[];
  onOpenDay: (k: string) => void;
  compact?: boolean;
}) {
  const monthStart = startOfMonth(cursor);
  const firstWeekday = (monthStart.getDay() + 6) % 7;
  const gridStart = new Date(monthStart);
  gridStart.setDate(monthStart.getDate() - firstWeekday);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    days.push(d);
  }
  const today = new Date();
  const tasksByDay = useMemo(() => tasksByDayMap(tasks), [tasks]);

  const max = compact ? 2 : 3;

  return (
    <>
      <div className="grid grid-cols-7 border-b border-border bg-[color:var(--surface-alt)]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="px-2 py-1.5 text-[10.5px] uppercase tracking-[0.14em] text-foreground-muted">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d, i) => {
          const inMonth = d.getMonth() === cursor.getMonth();
          const isToday = sameDay(d, today);
          const items = tasksByDay.get(ymd(d)) ?? [];
          return (
            <DayCell
              key={i}
              date={d}
              inMonth={inMonth}
              isToday={isToday}
              items={items}
              max={max}
              compact={compact}
              onOpenDay={onOpenDay}
              borderRight={(i + 1) % 7 !== 0}
              borderBottom={i < 35}
            />
          );
        })}
      </div>
    </>
  );
}

function DayCell({
  date, inMonth, isToday, items, max, compact, onOpenDay, borderRight, borderBottom,
}: {
  date: Date;
  inMonth: boolean;
  isToday: boolean;
  items: PlannerTask[];
  max: number;
  compact: boolean;
  onOpenDay: (k: string) => void;
  borderRight: boolean;
  borderBottom: boolean;
}) {
  const dayKey = ymd(date);
  const { setNodeRef, isOver } = useDroppable({ id: `day:${dayKey}` });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        compact ? "min-h-[78px] p-1" : "min-h-[110px] p-1.5",
        inMonth ? "bg-card" : "bg-[color:var(--surface-alt)]/40",
        borderRight && "border-r border-border",
        borderBottom && "border-b border-border",
        isOver && "bg-[color:var(--lavender-haze)]/15",
      )}
    >
      <div
        className={cn(
          "mb-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px]",
          isToday
            ? "bg-[color:var(--lavender-haze)] text-[color:var(--night-indigo)] font-semibold"
            : inMonth ? "text-foreground" : "text-foreground-muted",
        )}
      >
        {date.getDate()}
      </div>
      <div className="space-y-1">
        {items.slice(0, max).map((t) => (
          <CalendarBar key={`${t.id}-${dayKey}`} task={t} dayKey={dayKey} compact={compact} />
        ))}
        {items.length > max && (
          <button
            onClick={() => onOpenDay(dayKey)}
            className="block w-full text-left text-[10.5px] text-foreground-muted hover:text-foreground px-1.5 hover:underline"
          >
            +{items.length - max} more
          </button>
        )}
      </div>
    </div>
  );
}

function CalendarBar({
  task, dayKey, compact,
}: { task: PlannerTask; dayKey: string; compact: boolean }) {
  const tone = priorityTone(task.priority, task.impact);
  const overdue = task.status !== "completed" && (daysUntil(task.due_date) ?? 0) < 0;
  const { openMission, toggleSelected, selectedIds } = usePlanner();
  const selected = selectedIds.has(task.id);

  const startYmd = (task.start_date ?? task.due_date ?? dayKey).slice(0, 10);
  const endYmd = (task.due_date ?? task.start_date ?? dayKey).slice(0, 10);
  const isFirst = dayKey === startYmd;
  const isLast = dayKey === endYmd;

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `move:${task.id}:${dayKey}`,
    data: { kind: "move", taskId: task.id, fromYmd: dayKey },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        e.stopPropagation();
        if (e.metaKey || e.ctrlKey || e.shiftKey) {
          toggleSelected(task.id, true);
        } else {
          openMission(task.id);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") openMission(task.id);
      }}
      tabIndex={0}
      role="button"
      aria-label={task.title}
      title={task.title}
      className={cn(
        "group relative flex items-center gap-1.5 rounded-md px-1.5 text-[11px] cursor-grab active:cursor-grabbing select-none",
        compact ? "py-[1px]" : "py-0.5",
        overdue
          ? "bg-[color:var(--destructive)]/12 text-[color:var(--destructive)]"
          : "bg-[color:var(--surface-alt)] text-foreground hover:bg-[color:var(--surface-hover)]",
        selected && "ring-1 ring-[color:var(--lavender-haze)]",
        isDragging && "opacity-50",
        !isFirst && "rounded-l-none",
        !isLast && "rounded-r-none",
      )}
    >
      {isFirst && <ResizeHandle taskId={task.id} dayKey={dayKey} edge="start" />}
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${tone.dot}`} aria-hidden />
      {task.status === "completed" && <span className="text-success">✓</span>}
      <span className="truncate flex-1">{task.title}</span>
      {isLast && <ResizeHandle taskId={task.id} dayKey={dayKey} edge="end" />}
    </div>
  );
}

function ResizeHandle({
  taskId, dayKey, edge,
}: { taskId: string; dayKey: string; edge: "start" | "end" }) {
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: `resize-${edge}:${taskId}:${dayKey}`,
    data: { kind: edge === "end" ? "resize-end" : "resize-start", taskId, fromYmd: dayKey },
  });
  return (
    <span
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      role="separator"
      aria-label={edge === "end" ? "Resize end" : "Resize start"}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "absolute top-0 bottom-0 w-1.5 cursor-ew-resize opacity-0 hover:opacity-100 bg-[color:var(--lavender-haze)] rounded",
        edge === "end" ? "right-0" : "left-0",
      )}
    />
  );
}

function YearGrid({
  year, tasks, onJumpMonth, onOpenDay,
}: {
  year: number;
  tasks: PlannerTask[];
  onJumpMonth: (d: Date) => void;
  onOpenDay: (k: string) => void;
}) {
  const tasksByDay = useMemo(() => tasksByDayMap(tasks), [tasks]);
  const today = new Date();
  return (
    <div className="grid gap-4 p-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 12 }).map((_, m) => (
        <MonthMini
          key={m}
          year={year}
          month={m}
          today={today}
          tasksByDay={tasksByDay}
          onJumpMonth={onJumpMonth}
          onOpenDay={onOpenDay}
        />
      ))}
    </div>
  );
}

function MonthMini({
  year, month, today, tasksByDay, onJumpMonth, onOpenDay,
}: {
  year: number;
  month: number;
  today: Date;
  tasksByDay: Map<string, PlannerTask[]>;
  onJumpMonth: (d: Date) => void;
  onOpenDay: (k: string) => void;
}) {
  const monthStart = new Date(year, month, 1);
  const firstWeekday = (monthStart.getDay() + 6) % 7;
  const gridStart = new Date(monthStart);
  gridStart.setDate(monthStart.getDate() - firstWeekday);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    days.push(d);
  }
  let count = 0;
  for (let d = 1; d <= new Date(year, month + 1, 0).getDate(); d++) {
    count += tasksByDay.get(ymd(new Date(year, month, d)))?.length ?? 0;
  }

  return (
    <div className="rounded-xl border border-border bg-[color:var(--surface-alt)]/20 overflow-hidden">
      <button
        onClick={() => onJumpMonth(monthStart)}
        className="w-full flex items-baseline justify-between px-3 py-2 border-b border-border hover:bg-[color:var(--surface-hover)] transition-colors text-left"
      >
        <div className="font-display text-[14px] text-foreground">
          {monthStart.toLocaleString(undefined, { month: "long" })}
        </div>
        <div className="text-[10px] text-foreground-muted">{count}</div>
      </button>
      <div className="grid grid-cols-7 px-1 pt-1 text-[9px] uppercase tracking-[0.1em] text-foreground-muted">
        {["M", "T", "W", "T", "F", "S", "S"].map((w, i) => (
          <div key={i} className="h-4 text-center">{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px p-1">
        {days.map((d, i) => {
          const inMonth = d.getMonth() === month;
          const isToday = sameDay(d, today);
          const items = tasksByDay.get(ymd(d)) ?? [];
          const hasOverdue = items.some(
            (t) => t.status !== "completed" && (daysUntil(t.due_date) ?? 0) < 0,
          );
          const topTone = items.length
            ? priorityTone(
                Math.max(...items.map((t) => t.priority)),
                Math.max(...items.map((t) => t.impact)),
              )
            : null;
          return (
            <button
              key={i}
              onClick={() => inMonth && items.length > 0 && onOpenDay(ymd(d))}
              disabled={!inMonth || items.length === 0}
              tabIndex={inMonth ? 0 : -1}
              className={cn(
                "relative h-7 w-full rounded text-[10px] flex items-center justify-center transition-colors",
                inMonth ? "text-foreground" : "text-foreground-muted/40",
                items.length > 0 && inMonth && "hover:bg-[color:var(--surface-hover)] cursor-pointer",
                isToday && "ring-1 ring-[color:var(--lavender-haze)] font-semibold",
              )}
              aria-label={`${d.toDateString()}${items.length ? `, ${items.length} mission${items.length === 1 ? "" : "s"}` : ""}`}
            >
              <span>{d.getDate()}</span>
              {topTone && (
                <span
                  className={cn(
                    "absolute bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full",
                    hasOverdue ? "bg-[color:var(--destructive)]" : topTone.dot,
                  )}
                  style={{ opacity: Math.min(1, 0.5 + items.length * 0.15) }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AgendaList({ tasks }: { tasks: PlannerTask[] }) {
  const grouped = useMemo(() => {
    const map = new Map<string, PlannerTask[]>();
    const sorted = [...tasks].sort((a, b) => {
      const ad = a.due_date ?? "9999";
      const bd = b.due_date ?? "9999";
      return ad.localeCompare(bd);
    });
    for (const t of sorted) {
      const k = t.due_date ? t.due_date.slice(0, 10) : "No date";
      const arr = map.get(k) ?? [];
      arr.push(t);
      map.set(k, arr);
    }
    return Array.from(map.entries());
  }, [tasks]);

  if (grouped.length === 0) {
    return <div className="rounded-xl border border-border p-8 text-center text-sm text-foreground-muted">No missions match.</div>;
  }
  return (
    <div className="space-y-6">
      {grouped.map(([day, items]) => (
        <div key={day}>
          <div className="mb-2 text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
            {day === "No date"
              ? "No date"
              : new Date(day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
          </div>
          <div className="space-y-2">
            {items.map((t) => (
              <MissionCard key={t.id} task={t} compact />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
