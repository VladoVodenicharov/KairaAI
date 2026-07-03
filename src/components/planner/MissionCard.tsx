import { checklistProgress, priorityTone, daysUntil, type PlannerTask } from "./types";
import { Progress } from "@/components/ui/progress";
import { formatDeadline, deadlineToneClass } from "@/lib/dates";
import { usePlanner } from "./hooks/usePlannerStore";
import { cn } from "@/lib/utils";

export function MissionCard({ task, compact = false }: { task: PlannerTask; compact?: boolean }) {
  const tone = priorityTone(task.priority, task.impact);
  const progress = checklistProgress(task.checklist);
  const dl = formatDeadline(task.due_date);
  const days = daysUntil(task.due_date);
  const overdue = task.status !== "completed" && days !== null && days < 0;
  const { openMission, toggleSelected, selectedIds } = usePlanner();
  const selected = selectedIds.has(task.id);
  return (
    <button
      type="button"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) {
          toggleSelected(task.id, true);
        } else {
          openMission(task.id);
        }
      }}
      aria-pressed={selected}
      className={cn(
        "group block w-full text-left rounded-xl border bg-card p-4 transition-colors",
        selected
          ? "border-[color:var(--lavender-haze)] ring-1 ring-[color:var(--lavender-haze)]/50"
          : "border-border hover:border-[color:var(--lavender-haze)]/40 hover:bg-[color:var(--surface-hover)]",
      )}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${tone.dot}`} aria-hidden />
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-foreground group-hover:text-accent line-clamp-2">
            {task.title}
          </h4>
          {!compact && task.description && (
            <p className="mt-1 text-xs text-foreground-muted line-clamp-2">{task.description}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-foreground-muted">
            {dl && (
              <span className={overdue ? "text-[color:var(--destructive)] font-medium" : deadlineToneClass(dl.tone)}>
                {overdue ? "Overdue" : dl.label}
              </span>
            )}
            {progress.total > 0 && (
              <span>
                {progress.done}/{progress.total}
              </span>
            )}
            {task.status === "completed" && <span className="text-success">Completed</span>}
          </div>
          {progress.total > 0 && <Progress value={progress.pct} className="mt-2 h-1" />}
        </div>
      </div>
    </button>
  );
}