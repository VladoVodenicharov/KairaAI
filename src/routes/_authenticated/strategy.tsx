import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getActiveStrategy, reassessActiveStrategy, regenerateChannelStrategy } from "@/lib/strategy.functions";
import { regenerateStrategy } from "@/lib/app.functions";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui-ext";
import { ChevronDown, ChevronUp, Sparkles, Target, FileText, Wrench, Search as SearchIcon } from "lucide-react";
import { RouteError, RoutePending } from "@/components/RouteBoundary";
import { useGenerateFix } from "@/lib/generate-fix";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const Route = createFileRoute("/_authenticated/strategy")({
  loader: () => getActiveStrategy(),
  component: StrategyPage,
  errorComponent: RouteError,
  pendingComponent: () => <RoutePending label="Strategy" />,
});

function pct(done: number, total: number) {
  if (!total) return 0;
  return Math.round((done / total) * 100);
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-[color:var(--divider)] overflow-hidden">
      <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${value}%` }} />
    </div>
  );
}

function KindIcon({ kind }: { kind: string | null | undefined }) {
  const cls = "h-3.5 w-3.5";
  if (kind === "content") return <FileText className={cls} strokeWidth={1.75} />;
  if (kind === "implementation") return <Wrench className={cls} strokeWidth={1.75} />;
  if (kind === "research") return <SearchIcon className={cls} strokeWidth={1.75} />;
  return <Target className={cls} strokeWidth={1.75} />;
}

function ChannelCard({ c }: { c: any }) {
  const isCore = c.status === "core";
  const timing = [c.time_to_results, c.impact_level ? `${c.impact_level} impact` : null]
    .filter(Boolean)
    .join(" · ");
  const contentTypes: string[] = Array.isArray(c.content_types) ? c.content_types : [];
  const channelLabel: string = c.display_name ?? c.channel ?? "Channel";
  const channelKey: string = String(c.id ?? c.channel ?? channelLabel);
  const { generate, isPending } = useGenerateFix();
  const planKey = `${channelKey}:plan`;
  const planBusy = isPending(`channel:${planKey}`);
  return (
    <div className={`rounded-xl border p-5 ${isCore ? "border-accent/40 bg-[color:var(--surface-alt)]" : "border-border bg-[color:var(--surface-alt)]"}`}>
      <div className="mb-2">
        <div className="text-[16px] font-medium text-foreground truncate">{channelLabel}</div>
      </div>

      {c.rationale && <p className="text-[13px] text-foreground leading-relaxed mb-4">{c.rationale}</p>}

      {timing && (
        <p className="text-[13px] text-foreground-muted mb-4">
          You'll see results in <span className="text-foreground">{timing}</span>.
        </p>
      )}

      {c.business_impact && (
        <div className="text-[12px] text-foreground border-l-2 border-accent pl-3 mb-4">{c.business_impact}</div>
      )}

      {contentTypes.length > 0 && (
        <div className="mb-4">
          <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-2">Kaira can generate for you</div>
          <div className="flex flex-wrap gap-1.5">
            {contentTypes.map((t: string, i: number) => {
              const ck = `${channelKey}:${t}`;
              const busy = isPending(`channel:${ck}`);
              return (
                <button
                  key={i}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    generate({
                      source: { kind: "channel", key: ck },
                      title: `${t} for ${channelLabel}`,
                      description: c.rationale ?? `Create a ${t} for ${channelLabel}.`,
                      category: "content",
                      task_kind: "content",
                      content_format: t,
                      channel: c.channel ?? null,
                    })
                  }
                  className="text-[11px] px-2 py-1 rounded-md bg-[color:var(--surface-hover)] text-foreground border border-border hover:border-accent/50 transition-colors disabled:opacity-60"
                >
                  {busy ? "Starting…" : t}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={planBusy}
        onClick={() =>
          generate({
            source: { kind: "channel", key: planKey },
            title: `Plan ${channelLabel}`,
            description: c.rationale ?? `Build the first plan for ${channelLabel}.`,
            category: "content",
            task_kind: contentTypes.length > 0 ? "content" : "implementation",
            content_format: contentTypes[0] ?? null,
            channel: c.channel ?? null,
          })
        }
        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent hover:opacity-80 disabled:opacity-60"
      >
        <Sparkles className="h-3.5 w-3.5" /> {planBusy ? "Starting…" : "Generate the plan →"}
      </button>
    </div>
  );
}

function StrategyPage() {
  const data = Route.useLoaderData() as any;
  const qc = useQueryClient();
  const regenFn = useServerFn(regenerateStrategy);
  const reassessFn = useServerFn(reassessActiveStrategy);
  const regenChannelsFn = useServerFn(regenerateChannelStrategy);

  const [openQuarters, setOpenQuarters] = useState<Record<number, boolean>>({ 1: true });
  const [openObjectives, setOpenObjectives] = useState<Record<string, boolean>>({});

  const regenerate = useMutation({
    mutationFn: () => regenFn({}),
    onSuccess: async () => {
      toast.success("Strategy regenerated");
      await qc.invalidateQueries();
      window.location.reload();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to regenerate"),
  });

  const reassess = useMutation({
    mutationFn: () => reassessFn({}),
    onSuccess: async () => {
      toast.success("Strategy reassessed");
      window.location.reload();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to reassess"),
  });

  const regenChannels = useMutation({
    mutationFn: () => regenChannelsFn({}),
    onSuccess: async () => {
      toast.success("Channel strategy refreshed");
      await qc.invalidateQueries();
      window.location.reload();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to refresh channel strategy"),
  });

  if (!data || !data.strategy) {
    return (
      <AppShell>
        <PageHeader eyebrow="Strategy" title="Your strategy is being built." description="If this is your first visit, the strategy is generating. Otherwise, regenerate to create a fresh roadmap." />
        <Button onClick={() => regenerate.mutate()} disabled={regenerate.isPending}>
          {regenerate.isPending ? "Generating…" : "Generate strategy"}
        </Button>
      </AppShell>
    );
  }

  const { strategy, quarters, pillars, taskStats, business, channelStrategy, channels } = data;
  const overallPct = pct(taskStats.done, taskStats.total);
  const channelsList = (channels ?? []) as any[];
  const activeChannels = channelsList.filter((c) => c.status !== "deprioritized");
  const deprioritisedChannels = channelsList.filter((c) => c.status === "deprioritized");

  return (
    <AppShell>
      {/* Growth Plan Overview */}
      <section className="mb-12">
        <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted mb-4">Your Growth Plan</div>
        <h1 className="font-display text-[40px] md:text-[52px] leading-[1.05] tracking-[-0.025em]">
          {strategy.goal_headline}
        </h1>
        {strategy.goal_metric && (
          <p className="mt-4 text-[15px] text-foreground-muted">Goal — {strategy.goal_metric}</p>
        )}
        <p className="mt-6 text-[16px] leading-relaxed text-foreground max-w-2xl">
          {strategy.strategy_summary}
        </p>

        <div className="mt-10 border-t border-border pt-8">
          <div className="flex flex-wrap items-end gap-6">
            <div className="min-w-[200px]">
              <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-2">Progress</div>
              <div className="text-[15px] font-medium mb-2">{overallPct}% · {taskStats.done}/{taskStats.total} missions</div>
              <ProgressBar value={overallPct} />
            </div>
            <div className="ml-auto" />
          </div>
          <div className="mt-4">
            <Disclosure label="Plan settings" hideLabel="Hide plan settings">
              <div className="flex flex-wrap gap-3 pt-2">
                <Button variant="outline" size="sm" onClick={() => reassess.mutate()} disabled={reassess.isPending}>
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  {reassess.isPending ? "Reassessing…" : "Reassess plan"}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => regenerate.mutate()} disabled={regenerate.isPending}>
                  {regenerate.isPending ? "Regenerating…" : "Regenerate from scratch"}
                </Button>
              </div>
            </Disclosure>
          </div>
        </div>
      </section>

      {/* Where to grow next */}
      <section className="mb-16">
        <div className="flex items-baseline justify-between mb-6">
          <div>
            <h2 className="font-display text-[28px] tracking-[-0.02em]">Where to grow next</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => regenChannels.mutate()}
            disabled={regenChannels.isPending}
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            {regenChannels.isPending ? "Refreshing…" : "Refresh"}
          </Button>
        </div>

        {channelStrategy?.summary && (
          <p className="text-[15px] text-foreground-muted leading-relaxed max-w-2xl mb-8">
            {channelStrategy.summary}
          </p>
        )}

        {channelsList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-[color:var(--surface-alt)] p-8 text-center text-[13px] text-foreground-muted">
            No plan yet. Generate one to see where to focus next.
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {activeChannels.map((c) => (
                <ChannelCard key={c.id} c={c} />
              ))}
            </div>

            {deprioritisedChannels.length > 0 && (
              <div className="mt-10">
                <Disclosure label="Learn more — areas we're not focusing on yet" hideLabel="Hide">
                  <div className="grid gap-3 md:grid-cols-2 pt-2">
                    {deprioritisedChannels.map((c) => (
                      <div key={c.id} className="rounded-lg border border-dashed border-border bg-[color:var(--surface-alt)] p-4">
                        <div className="text-[14px] font-medium text-foreground-muted mb-1">{c.display_name ?? c.channel}</div>
                        {c.rationale && <p className="text-[12px] text-foreground-muted leading-relaxed">{c.rationale}</p>}
                      </div>
                    ))}
                  </div>
                </Disclosure>
              </div>
            )}
          </>
        )}
      </section>

      {/* Quarters timeline */}
      <section className="mb-16">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-[28px] tracking-[-0.02em]">Your plan, step by step</h2>
          <span className="text-[11px] uppercase tracking-[0.18em] text-foreground-muted">{business.name}</span>
        </div>

        <div className="space-y-3">
          {quarters.map((q: any) => {
            const qStats = taskStats.byQuarter[q.quarter] ?? { total: 0, done: 0 };
            const qPct = pct(qStats.done, qStats.total);
            const isOpen = openQuarters[q.quarter] ?? false;
            const qObjectives = pillars.flatMap((p: any) =>
              p.objectives.filter((o: any) => o.quarter === q.quarter).map((o: any) => ({ ...o, pillarName: p.name })),
            );
            return (
              <div key={q.quarter} className="border border-border rounded-xl bg-[color:var(--surface-alt)] overflow-hidden">
                <button
                  onClick={() => setOpenQuarters((s) => ({ ...s, [q.quarter]: !isOpen }))}
                  className="w-full px-6 py-5 flex items-center gap-5 text-left hover:bg-[color:var(--surface-hover)] transition-colors"
                >
                  <div className="font-display text-[15px] text-accent uppercase tracking-[0.16em] w-20 shrink-0">Step {q.quarter}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-medium text-foreground">{q.theme}</div>
                    {q.narrative && <div className="text-[13px] text-foreground-muted mt-0.5 truncate">{q.narrative}</div>}
                  </div>
                  <div className="hidden md:flex items-center gap-3 w-44 shrink-0">
                    <div className="flex-1"><ProgressBar value={qPct} /></div>
                    <span className="text-[11px] tabular-nums text-foreground-muted w-24 text-right">{qStats.done} of {qStats.total} done</span>
                  </div>
                  {isOpen ? <ChevronUp className="h-4 w-4 text-foreground-muted" /> : <ChevronDown className="h-4 w-4 text-foreground-muted" />}
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 border-t border-border bg-background">
                    {q.narrative && <p className="text-[14px] text-foreground-muted leading-relaxed pt-5 max-w-2xl">{q.narrative}</p>}

                    <div className="grid gap-6 md:grid-cols-3 mt-6">
                      {q.expected_outcomes?.length > 0 && (
                        <div>
                          <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-2">What you'll achieve</div>
                          <ul className="space-y-1.5 text-[13px]">
                            {q.expected_outcomes.map((o: string, i: number) => <li key={i} className="flex gap-2"><span className="text-accent">·</span>{o}</li>)}
                          </ul>
                        </div>
                      )}
                      {q.success_metrics?.length > 0 && (
                        <div>
                          <Disclosure label="Learn more — how we'll measure it" hideLabel="Hide">
                            <ul className="space-y-1.5 text-[13px] pt-2">
                              {q.success_metrics.map((m: string, i: number) => <li key={i} className="flex gap-2"><span className="text-accent">·</span>{m}</li>)}
                            </ul>
                          </Disclosure>
                        </div>
                      )}
                      {q.estimated_impact && (
                        <div>
                          <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-2">Why this step matters</div>
                          <p className="text-[13px] text-foreground leading-relaxed">{q.estimated_impact}</p>
                        </div>
                      )}
                    </div>

                    {qObjectives.length > 0 && (
                      <div className="mt-8">
                        <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-3">What we'll work on</div>
                        <div className="space-y-2">
                          {qObjectives.map((o: any) => {
                            const oTasks = (o.initiatives ?? []).flatMap((i: any) => i.tasks);
                            const oDone = oTasks.filter((t: any) => t.status === "completed").length;
                            const oOpen = openObjectives[o.id] ?? false;
                            return (
                              <div key={o.id} className="border border-border rounded-lg">
                                <button
                                  onClick={() => setOpenObjectives((s) => ({ ...s, [o.id]: !oOpen }))}
                                  className="w-full px-4 py-3 flex items-center gap-4 text-left hover:bg-[color:var(--surface-hover)] transition-colors"
                                >
                                  <div className="flex-1 min-w-0">
                                    <div className="text-[14px] font-medium text-foreground truncate">{o.title}</div>
                                  </div>
                                  <span className="text-[11px] tabular-nums text-foreground-muted">{oDone}/{oTasks.length}</span>
                                  {oOpen ? <ChevronUp className="h-3.5 w-3.5 text-foreground-muted" /> : <ChevronDown className="h-3.5 w-3.5 text-foreground-muted" />}
                                </button>
                                {oOpen && (
                                  <div className="px-4 pb-4 border-t border-border">
                                    {o.outcome && <p className="text-[13px] text-foreground-muted mt-3 mb-4">{o.outcome}</p>}
                                    <div className="space-y-4">
                                      {(o.initiatives ?? []).map((init: any) => (
                                        <div key={init.id}>
                                          <div className="text-[13px] font-medium text-foreground mb-1">{init.title}</div>
                                          {init.description && <div className="text-[12px] text-foreground-muted mb-2">{init.description}</div>}
                                          <ul className="divide-y divide-[color:var(--divider)] border border-border rounded-md">
                                            {init.tasks.length === 0 && <li className="text-[12px] text-foreground-muted px-3 py-2">No tasks yet.</li>}
                                            {init.tasks.map((t: any) => (
                                              <li key={t.id}>
                                                <Link
                                                  to="/tasks/$taskId" params={{ taskId: t.id }}
                                                  className="flex items-center gap-3 px-3 py-2.5 text-[13px] hover:bg-[color:var(--surface-hover)] transition-colors"
                                                >
                                                  <span className={`h-1.5 w-1.5 rounded-full ${t.status === "completed" ? "bg-accent" : "bg-foreground-muted/40"}`} />
                                                  <span className="text-foreground-muted"><KindIcon kind={t.task_kind} /></span>
                                                  <span className={`flex-1 truncate ${t.status === "completed" ? "line-through text-foreground-muted" : "text-foreground"}`}>{t.title}</span>
                                                  {t.due_date && <span className="text-[11px] text-foreground-muted tabular-nums">{new Date(t.due_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>}
                                                </Link>
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

    </AppShell>
  );
}