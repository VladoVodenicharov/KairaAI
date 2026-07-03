import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowUpRight, CheckCircle2, RotateCcw } from "lucide-react";
import { usePlanner } from "./hooks/usePlannerStore";
import type { PlannerContext } from "./types";
import { checklistProgress, daysUntil, priorityTone } from "./types";
import { formatDeadline } from "@/lib/dates";

function priorityBucket(p: number): "high" | "medium" | "low" {
  if (p >= 7) return "high";
  if (p >= 4) return "medium";
  return "low";
}
function priorityValue(b: "high" | "medium" | "low") {
  return b === "high" ? 9 : b === "medium" ? 5 : 1;
}

export function MissionSidePanel({ context }: { context: PlannerContext }) {
  const { openTaskId, closeMission, byId, patch } = usePlanner();
  const task = openTaskId ? byId.get(openTaskId) ?? null : null;
  const [titleDraft, setTitleDraft] = useState("");

  useEffect(() => {
    if (task) setTitleDraft(task.title);
  }, [task?.id, task?.title]);

  if (!task) {
    return (
      <Sheet open={false} onOpenChange={(o) => !o && closeMission()}>
        <SheetContent />
      </Sheet>
    );
  }

  const progress = checklistProgress(task.checklist);
  const tone = priorityTone(task.priority, task.impact);
  const days = daysUntil(task.due_date);
  const overdue = task.status !== "completed" && days !== null && days < 0;
  const dl = formatDeadline(task.due_date);
  const pillar = context.pillars.find((p) => p.id === task.pillar_id);
  const initiative = context.initiatives.find((i) => i.id === task.initiative_id);
  const campaign = context.campaigns.find((c) => c.id === task.campaign_id);

  return (
    <Sheet open={!!task} onOpenChange={(o) => !o && closeMission()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[480px] overflow-y-auto p-0"
      >
        <SheetHeader className="px-6 pt-6 pb-3">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${tone.dot}`} aria-hidden />
            <span className={`text-[11px] uppercase tracking-[0.16em] ${tone.text}`}>
              {tone.label} priority
            </span>
            {task.status === "completed" && (
              <Badge className="bg-success text-white">Completed</Badge>
            )}
            {overdue && (
              <Badge className="bg-[color:var(--destructive)] text-white">Overdue</Badge>
            )}
          </div>
          <SheetTitle asChild>
            <Input
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                if (titleDraft.trim() && titleDraft !== task.title) {
                  patch(task.id, { title: titleDraft.trim() });
                }
              }}
              className="font-display text-[20px] h-auto px-2 py-1 border-transparent hover:border-border focus-visible:border-border"
            />
          </SheetTitle>
          <SheetDescription className="px-2">
            {dl?.label ?? "No deadline"}
          </SheetDescription>
        </SheetHeader>

        <div className="px-6 pb-6 space-y-6">
          {/* Strategy hierarchy */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted mb-2">
              Strategy
            </div>
            <div className="flex flex-wrap gap-1.5">
              {pillar && <Badge variant="outline" className="font-normal">{pillar.title}</Badge>}
              {initiative && (
                <Badge variant="outline" className="font-normal text-foreground-muted">
                  {initiative.title}
                </Badge>
              )}
              {campaign && (
                <Badge variant="outline" className="font-normal text-foreground-muted">
                  📣 {campaign.name}
                </Badge>
              )}
              {!pillar && !initiative && !campaign && (
                <span className="text-xs text-foreground-muted">Unassigned.</span>
              )}
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
                Start
              </Label>
              <Input
                type="date"
                value={task.start_date?.slice(0, 10) ?? ""}
                onChange={(e) => patch(task.id, { start_date: e.target.value || null })}
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
                Deadline
              </Label>
              <Input
                type="date"
                value={task.due_date?.slice(0, 10) ?? ""}
                onChange={(e) => patch(task.id, { due_date: e.target.value || null })}
                className="h-9"
              />
            </div>
          </div>

          {/* Priority */}
          <div className="space-y-1">
            <Label className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
              Priority
            </Label>
            <Select
              value={priorityBucket(task.priority)}
              onValueChange={(v) =>
                patch(task.id, { priority: priorityValue(v as "high" | "medium" | "low") })
              }
            >
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Status */}
          <div className="flex items-center gap-2">
            {task.status === "completed" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => patch(task.id, { status: "active" })}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reopen
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => patch(task.id, { status: "completed" })}
                className="gap-1.5"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark complete
              </Button>
            )}
          </div>

          {/* Checklist read-only summary */}
          {progress.total > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
                  Checklist
                </div>
                <span className="text-xs text-foreground-muted">
                  {progress.done} / {progress.total}
                </span>
              </div>
              <Progress value={progress.pct} className="h-1.5" />
              <ul className="space-y-1.5 pt-2">
                {task.checklist.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span
                      className={
                        c.done
                          ? "mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded border bg-success/15 text-success border-success/40"
                          : "mt-0.5 inline-flex h-4 w-4 rounded border border-border"
                      }
                      aria-hidden
                    >
                      {c.done ? "✓" : ""}
                    </span>
                    <span className={c.done ? "text-foreground-muted line-through" : "text-foreground"}>
                      {c.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-2 border-t border-border">
            <Link
              to="/tasks/$taskId"
              params={{ taskId: task.id }}
              onClick={closeMission}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:gap-2 transition-all"
            >
              Open Workspace <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
