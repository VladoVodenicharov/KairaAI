import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, X, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCompletionImpactFn } from "@/lib/app.functions";
import type { Suggestion } from "./SuggestedNextActions";

function Bar({ label, done, total }: { label: string; done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <div className="text-[12px] text-foreground-muted">{label}</div>
        <div className="text-[12px] font-medium text-foreground">{done}/{total}</div>
      </div>
      <div className="h-1.5 rounded-full bg-[color:var(--surface-hover)] overflow-hidden">
        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function MissionCompletion({
  taskId,
  taskTitle,
  suggestions,
  onClose,
  onAcceptSuggestion,
}: {
  taskId: string;
  taskTitle: string;
  suggestions: Suggestion[];
  onClose: () => void;
  onAcceptSuggestion: (id: string) => void;
}) {
  const impactFn = useServerFn(getCompletionImpactFn);
  const impactQuery = useQuery({
    queryKey: ["completion-impact", taskId],
    queryFn: () => impactFn({ data: { taskId } }),
  });
  const data = impactQuery.data;
  const nextMission = suggestions.find((s) => s.status === "suggested");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[color:var(--overlay)] motion-fade-in">
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card shadow-2xl p-8 motion-rise overflow-y-auto max-h-[90vh]">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 h-8 w-8 inline-flex items-center justify-center rounded-md text-foreground-muted hover:bg-[color:var(--surface-hover)] hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[color:var(--success)] mb-3">
          <CheckCircle2 className="h-4 w-4" />
          Mission completed
        </div>
        <h2 className="font-display text-[28px] tracking-[-0.02em] leading-tight mb-2">{taskTitle}</h2>
        <p className="text-[14px] text-foreground-muted leading-relaxed mb-6">
          Every completed mission compounds the strategy. Here's where this one lands.
        </p>

        {/* Progress */}
        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          {data?.pillarProgress && (
            <div className="rounded-xl border border-border bg-[color:var(--surface-soft)] p-4">
              <div className="text-[10px] uppercase tracking-[0.16em] text-foreground-muted mb-2">Pillar</div>
              <div className="text-[14px] font-medium text-foreground truncate mb-3">
                {data.lineage?.pillar?.name ?? "—"}
              </div>
              <Bar label="Progress" done={data.pillarProgress.done} total={data.pillarProgress.total} />
            </div>
          )}
          {data?.quarterProgress && (
            <div className="rounded-xl border border-border bg-[color:var(--surface-soft)] p-4">
              <div className="text-[10px] uppercase tracking-[0.16em] text-foreground-muted mb-2">Quarter</div>
              <div className="text-[14px] font-medium text-foreground mb-3">Q{data.quarterProgress.quarter}</div>
              <Bar label="Progress" done={data.quarterProgress.done} total={data.quarterProgress.total} />
            </div>
          )}
          {data?.strategyProgress && (
            <div className="rounded-xl border border-border bg-[color:var(--surface-soft)] p-4">
              <div className="text-[10px] uppercase tracking-[0.16em] text-foreground-muted mb-2">Strategy</div>
              <div className="text-[14px] font-medium text-foreground truncate mb-3">
                {data.lineage?.strategy?.goal_headline ?? "Marketing strategy"}
              </div>
              <Bar label="Overall" done={data.strategyProgress.done} total={data.strategyProgress.total} />
            </div>
          )}
        </div>

        {/* Next mission */}
        {nextMission ? (
          <div className="rounded-xl border border-accent/30 bg-accent/[0.04] p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] text-accent mb-2 inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Recommended next mission
            </div>
            <div className="text-[16px] font-medium text-foreground mb-1">{nextMission.title}</div>
            {nextMission.description && (
              <p className="text-[13px] text-foreground-muted mb-3 leading-relaxed">{nextMission.description}</p>
            )}
            {nextMission.why && (
              <p className="text-[12px] text-foreground-muted italic mb-4 border-l-2 border-accent/40 pl-3">
                Estimated impact: {nextMission.why}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => { onAcceptSuggestion(nextMission.id); onClose(); }}
                className="bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)] h-9"
              >
                Start this mission <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
              <Button size="sm" variant="outline" onClick={onClose} className="h-9">See all suggestions</Button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-[color:var(--surface-soft)] p-5 text-sm text-foreground-muted">
            Kaira is preparing your next mission suggestions — they will appear on this page in a moment.
          </div>
        )}
      </div>
    </div>
  );
}