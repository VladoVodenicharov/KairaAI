import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { checklistProgress, daysUntil, priorityTone, type PlannerContext, type PlannerTask } from "./types";
import { formatDeadline } from "@/lib/dates";
import { usePlanner } from "./hooks/usePlannerStore";

function score(t: PlannerTask): number {
  const d = daysUntil(t.due_date);
  // smaller is more urgent. Overdue gets large negative bonus.
  let base = d === null ? 9999 : d;
  if (d !== null && d < 0) base = -10000 + d;
  // priority + impact lowers the score (more important first)
  base -= (t.priority ?? 0) * 0.5;
  base -= t.impact * 0.25;
  return base;
}

export function pickFocusTasks(tasks: PlannerTask[]): PlannerTask[] {
  return [...tasks]
    .filter((t) => t.status !== "completed")
    .sort((a, b) => score(a) - score(b))
    .slice(0, 3);
}

export function FocusToday({
  tasks,
  context,
  onViewCalendar,
}: {
  tasks: PlannerTask[];
  context: PlannerContext;
  onViewCalendar: () => void;
}) {
  const focus = pickFocusTasks(tasks);

  if (focus.length === 0) {
    return (
      <section className="mb-10 rounded-2xl border border-border bg-[color:var(--surface-alt)] p-10 text-center">
        <div className="mx-auto h-10 w-10 rounded-full bg-[color:var(--lavender-haze)]/20 inline-flex items-center justify-center text-[color:var(--lavender-haze)] mb-4">
          <CalendarDays className="h-5 w-5" />
        </div>
        <h3 className="font-display text-[22px] text-foreground">You're all caught up.</h3>
        <p className="mt-2 text-sm text-foreground-muted">Plan your next week.</p>
        <Button onClick={onViewCalendar} className="mt-5">
          View Calendar
        </Button>
      </section>
    );
  }

  return (
    <section className="mb-10">
      <div className="mb-4 flex items-baseline justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted">Focus Today</div>
          <h2 className="font-display text-[24px] text-foreground mt-1">Your top 3 missions.</h2>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {focus.map((t) => (
          <FocusCard key={t.id} task={t} context={context} />
        ))}
      </div>
    </section>
  );
}

function FocusCard({ task, context }: { task: PlannerTask; context: PlannerContext }) {
  const tone = priorityTone(task.priority, task.impact);
  const progress = checklistProgress(task.checklist);
  const days = daysUntil(task.due_date);
  const overdue = days !== null && days < 0;
  const dl = formatDeadline(task.due_date);
  const pillar = context.pillars.find((p) => p.id === task.pillar_id);
  const initiative = context.initiatives.find((i) => i.id === task.initiative_id);
  const { openMission } = usePlanner();

  return (
    <article className="group relative rounded-2xl border border-border bg-card p-6 flex flex-col min-h-[260px] hover:border-[color:var(--lavender-haze)]/40 transition-colors text-left">
      <button
        type="button"
        onClick={() => openMission(task.id)}
        className="absolute inset-0 z-0"
        aria-label={`Open ${task.title}`}
      />
      <div className="relative z-10 pointer-events-none">
      <div className="flex items-center gap-2 mb-3">
        <span className={`h-2 w-2 rounded-full ${tone.dot}`} aria-hidden />
        <span className={`text-[11px] uppercase tracking-[0.16em] ${tone.text}`}>{tone.label} priority</span>
      </div>
      <h3 className="font-display text-[20px] text-foreground leading-snug line-clamp-3">{task.title}</h3>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {pillar && (
          <Badge variant="outline" className="font-normal text-[11px]">
            {pillar.title}
          </Badge>
        )}
        {initiative && (
          <Badge variant="outline" className="font-normal text-[11px] text-foreground-muted">
            {initiative.title}
          </Badge>
        )}
      </div>
      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-foreground-muted">{dl?.label ?? "No date"}</span>
          {overdue ? (
            <Badge className="bg-[color:var(--destructive)] text-white hover:bg-[color:var(--destructive)]">
              Overdue
            </Badge>
          ) : days !== null ? (
            <Badge variant="outline" className="font-normal">
              {days === 0 ? "Today" : `${days}d left`}
            </Badge>
          ) : null}
        </div>
        {progress.total > 0 && (
          <>
            <Progress value={progress.pct} className="mt-3 h-1.5" />
            <div className="mt-1.5 text-[11px] text-foreground-muted">
              {progress.done} of {progress.total} steps
            </div>
          </>
        )}
      </div>
      </div>
      <div className="relative z-10 mt-4">
        <Link
          to="/tasks/$taskId"
          params={{ taskId: task.id }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:gap-2 transition-all"
        >
          Open Workspace <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}