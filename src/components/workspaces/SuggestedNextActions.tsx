import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Plus, ArrowRight, Recycle, Compass, Wrench, Loader2, Wand2, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  generateMissionSuggestionsFn,
  acceptSuggestionFn,
  acceptAllSuggestionsFn,
} from "@/lib/app.functions";
import { AdvisorPanel, AdvisorSummary } from "@/components/advisor/AdvisorPanel";
import type { Advisor } from "@/lib/advisor.shared";
import { SafeSection } from "@/components/RouteBoundary";

export type Suggestion = {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  why: string | null;
  task_kind: string;
  content_format: string | null;
  channel: string | null;
  impact: number;
  estimated_time: string | null;
  status: string;
  accepted_task_id: string | null;
  advisor?: Advisor | null;
};

function KindIcon({ kind, taskKind }: { kind: string; taskKind: string }) {
  if (kind === "repurpose") return <Recycle className="h-3.5 w-3.5" strokeWidth={1.75} />;
  if (taskKind === "research") return <Compass className="h-3.5 w-3.5" strokeWidth={1.75} />;
  if (taskKind === "implementation") return <Wrench className="h-3.5 w-3.5" strokeWidth={1.75} />;
  return <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />;
}

export function SuggestedNextActions({
  taskId,
  initial,
  canGenerate,
}: {
  taskId: string;
  initial: Suggestion[];
  canGenerate: boolean;
}) {
  const [items, setItems] = useState<Suggestion[]>(initial);
  const [openAdvisor, setOpenAdvisor] = useState<string | null>(null);
  const router = useRouter();
  const qc = useQueryClient();

  const genFn = useServerFn(generateMissionSuggestionsFn);
  const acceptFn = useServerFn(acceptSuggestionFn);
  const acceptAllFn = useServerFn(acceptAllSuggestionsFn);

  const generate = useMutation({
    mutationFn: (force?: boolean) => genFn({ data: { taskId, force: !!force } }),
    onSuccess: (rows) => {
      setItems(rows as Suggestion[]);
      toast.success("Suggestions ready");
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const accept = useMutation({
    mutationFn: (id: string) => acceptFn({ data: { suggestionId: id } }),
    onSuccess: (_task, id) => {
      setItems((prev) => prev.map((s) => (s.id === id ? { ...s, status: "accepted" } : s)));
      toast.success("Mission added");
      qc.invalidateQueries();
      router.invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const acceptAll = useMutation({
    mutationFn: () => acceptAllFn({ data: { taskId } }),
    onSuccess: () => {
      setItems((prev) => prev.map((s) => (s.status === "suggested" ? { ...s, status: "accepted" } : s)));
      toast.success("All missions added");
      qc.invalidateQueries();
      router.invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const suggested = items.filter((i) => i.status === "suggested");
  const accepted = items.filter((i) => i.status === "accepted");

  if (items.length === 0 && !generate.isPending) {
    if (!canGenerate) return null;
    return (
      <section className="mb-10 rounded-2xl border border-dashed border-border bg-[color:var(--surface-alt)] p-8 text-center">
        <Wand2 className="mx-auto h-5 w-5 text-accent mb-3" />
        <h4 className="font-display text-[18px] mb-1">Turn this into a campaign</h4>
        <p className="text-sm text-foreground-muted max-w-md mx-auto mb-5">
          Kaira will identify how to repurpose this asset across channels and recommend the next missions that compound it.
        </p>
        <Button onClick={() => generate.mutate(false)} className="bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)] h-10 px-5">
          <Sparkles className="mr-2 h-4 w-4" /> Generate suggestions
        </Button>
      </section>
    );
  }

  return (
    <section className="mb-10">
      <div className="flex items-end justify-between mb-4 gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-accent mb-1">Suggested next actions</div>
          <h3 className="font-display text-[22px] tracking-[-0.02em]">Compound this mission</h3>
          <p className="text-[13px] text-foreground-muted mt-1 max-w-xl">
            Repurpose missions are rewritten for each channel. Next missions compound the asset further.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {suggested.length > 1 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => acceptAll.mutate()}
              disabled={acceptAll.isPending}
              className="h-9"
            >
              {acceptAll.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Plus className="h-3.5 w-3.5 mr-1.5" />}
              Generate all
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => generate.mutate(true)}
            disabled={generate.isPending}
            className="h-9 text-foreground-muted"
          >
            {generate.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 mr-1.5" />}
            Regenerate
          </Button>
        </div>
      </div>

      {generate.isPending && items.length === 0 ? (
        <div className="rounded-xl border border-border bg-[color:var(--surface-soft)] p-6 text-sm text-foreground-muted">
          Thinking like a strategist…
        </div>
      ) : (
        <ul className="grid sm:grid-cols-2 gap-3">
          {[...suggested, ...accepted].map((s) => (
            <li key={s.id} className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-foreground-muted">
                <span className="inline-flex items-center gap-1 text-accent">
                  <KindIcon kind={s.kind} taskKind={s.task_kind} />
                  {s.kind === "repurpose" ? "Repurpose" : "Next mission"}
                </span>
                {s.channel && <span>· {s.channel}</span>}
                {s.estimated_time && <span>· {s.estimated_time}</span>}
              </div>
              <div>
                <div className="text-[15px] font-medium text-foreground leading-snug">{s.title}</div>
                {s.description && <p className="text-[13px] text-foreground-muted mt-1 leading-relaxed">{s.description}</p>}
              </div>
              {s.why && (
                <p className="text-[12px] text-foreground-muted italic leading-relaxed border-l-2 border-[color:var(--divider)] pl-3">
                  {s.why}
                </p>
              )}
              <SafeSection label="advisor" silent>
                {s.advisor && (
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <AdvisorSummary advisor={s.advisor} />
                      <button
                        onClick={() => setOpenAdvisor((cur) => (cur === s.id ? null : s.id))}
                        className="text-[11px] text-accent inline-flex items-center gap-1 hover:opacity-80"
                      >
                        {openAdvisor === s.id ? "Hide" : "Why"}
                        {openAdvisor === s.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>
                    </div>
                    {openAdvisor === s.id && (
                      <div className="mt-3">
                        <AdvisorPanel advisor={s.advisor} compact />
                      </div>
                    )}
                  </div>
                )}
              </SafeSection>
              <div className="flex items-center justify-between mt-auto pt-1">
                <div className="inline-flex items-center gap-0.5 text-[12px]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className={i < s.impact ? "text-accent" : "text-[color:var(--divider)]"}>★</span>
                  ))}
                </div>
                {s.status === "accepted" ? (
                  <span className="text-[12px] font-medium text-[color:var(--success)] inline-flex items-center gap-1">
                    Added to missions <ArrowRight className="h-3 w-3" />
                  </span>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => accept.mutate(s.id)}
                    disabled={accept.isPending}
                    className="h-8 bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add mission
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}