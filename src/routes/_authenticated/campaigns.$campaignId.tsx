import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import {
  getCampaignFn,
  updateCampaignBriefFn,
  evaluateCampaignPerformanceFn,
} from "@/lib/app.functions";
import { AppShell } from "@/components/AppShell";
import { Disclosure } from "@/components/ui-ext";
import { useState, useTransition } from "react";
import {
  Megaphone,
  Target,
  Compass,
  Layers,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Pencil,
  Save,
  X,
  BarChart3,
} from "lucide-react";
import { AdvisorPanel } from "@/components/advisor/AdvisorPanel";
import { RouteError, RouteNotFound, RoutePending, SafeSection } from "@/components/RouteBoundary";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const Route = createFileRoute("/_authenticated/campaigns/$campaignId")({
  loader: ({ params }) => getCampaignFn({ data: { campaignId: params.campaignId } }),
  component: CampaignDetail,
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound label="this campaign" backTo="/campaigns" backLabel="Back to campaigns" />,
  pendingComponent: () => <RoutePending label="Campaign" />,
});

function CampaignDetail() {
  const data = Route.useLoaderData() as any;
  if (!data?.campaign) {
    return <RouteNotFound label="this campaign" backTo="/campaigns" backLabel="Back to campaigns" />;
  }
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    key_message: data.campaign.key_message ?? "",
    positioning: data.campaign.positioning ?? "",
    business_impact: data.campaign.business_impact ?? "",
    expected_outcome: data.campaign.expected_outcome ?? "",
  });
  const [evaluating, setEvaluating] = useState(false);

  const { campaign } = data;
  const lineage = data.lineage ?? {};
  const tasks: any[] = Array.isArray(data.tasks) ? data.tasks : [];
  const suggestions: any[] = Array.isArray(data.suggestions) ? data.suggestions : [];
  const publishing_plan: any[] = Array.isArray(data.publishing_plan) ? data.publishing_plan : [];
  const stats = data.stats ?? { pct: 0, done: 0, total: tasks.length };
  const remaining = tasks.filter((t: any) => t.status !== "completed");
  const completed = tasks.filter((t: any) => t.status === "completed");
  const estRemaining = remaining.reduce((acc: number, t: any) => acc + (Number(t.estimated_time) || 0), 0);

  const byPhase = {
    anchor: tasks.filter((t: any) => t.campaign_phase === "anchor" || (!t.campaign_phase && tasks.indexOf(t) === 0)),
    amplify: tasks.filter((t: any) => t.campaign_phase === "amplify"),
    compound: tasks.filter((t: any) => t.campaign_phase === "compound"),
  };
  const unphased = tasks.filter(
    (t: any) => !["anchor", "amplify", "compound"].includes(t.campaign_phase) && !byPhase.anchor.includes(t),
  );

  async function saveBrief() {
    await updateCampaignBriefFn({ data: { campaignId: campaign.id, ...draft } });
    setEditing(false);
    startTransition(() => router.invalidate());
  }

  async function evaluate() {
    setEvaluating(true);
    try {
      await evaluateCampaignPerformanceFn({ data: { campaignId: campaign.id } });
      startTransition(() => router.invalidate());
    } finally {
      setEvaluating(false);
    }
  }

  return (
    <AppShell>
      {/* Breadcrumb / lineage */}
      <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-foreground-muted mb-6">
        <Link to="/campaigns" className="hover:text-foreground">Campaigns</Link>
        {lineage.strategy && (
          <>
            <ArrowRight className="h-3 w-3" />
            <span>Goal: {lineage.strategy.goal_headline}</span>
          </>
        )}
        {lineage.pillar && (
          <>
            <ArrowRight className="h-3 w-3" />
            <span>{lineage.pillar.name}</span>
          </>
        )}
        {lineage.objective && (
          <>
            <ArrowRight className="h-3 w-3" />
            <span>Q{lineage.objective.quarter} · {lineage.objective.title}</span>
          </>
        )}
      </div>

      {/* Header */}
      <header className="mb-10">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-accent mb-3">
          <Megaphone className="h-3 w-3" /> Campaign
        </div>
        <h1 className="font-display text-[40px] leading-[1.05] tracking-[-0.025em] mb-3 max-w-3xl">
          {campaign.title}
        </h1>
        {campaign.goal && (
          <p className="text-[15px] text-foreground-muted leading-relaxed max-w-2xl">{campaign.goal}</p>
        )}
      </header>

      {/* Progress + key stats */}
      <section className="mb-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <StatCard label="Progress" value={`${stats.pct}%`} sub={`${stats.done} of ${stats.total} missions`} icon={Target} />
          <div className="flex items-end">
            <Disclosure label="Show details" hideLabel="Hide details">
              <div className="grid grid-cols-3 gap-3 pt-2">
                <StatCard label="Completed" value={completed.length} sub="shipped" icon={CheckCircle2} />
                <StatCard label="Remaining" value={remaining.length} sub="ahead" icon={Layers} />
                <StatCard label="Est. remaining" value={`${Math.round(estRemaining)}h`} sub="to finish" icon={Clock} />
              </div>
            </Disclosure>
          </div>
        </div>
      </section>

      {/* AI Strategy Advisor */}
      <SafeSection label="the AI Strategy Advisor">
        {campaign.advisor && (
          <section className="mb-10">
            <AdvisorPanel advisor={campaign.advisor} collapsible />
          </section>
        )}
      </SafeSection>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: missions by phase + suggestions + plan */}
        <div className="lg:col-span-2 space-y-10">
          <PhaseSection title="Anchor" tagline="The core asset this campaign is built on." tasks={byPhase.anchor} />
          <PhaseSection title="Amplify" tagline="Cross-channel repurposing of the anchor." tasks={[...byPhase.amplify, ...unphased]} />
          <PhaseSection title="Compound" tagline="Follow-up missions that extend the message." tasks={byPhase.compound} />

          {suggestions.length > 0 && (
            <section>
              <h2 className="font-display text-[20px] tracking-[-0.02em] mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-accent" /> Suggested next missions
              </h2>
              <ul className="space-y-2">
                {suggestions.map((s: any) => (
                  <li key={s.id} className="rounded-lg border border-border bg-card p-4">
                    <div className="text-[10px] uppercase tracking-[0.14em] text-foreground-muted mb-1">{s.channel ?? s.kind}</div>
                    <div className="font-medium text-[14px] mb-1">{s.title}</div>
                    {s.why && <p className="text-[13px] text-foreground-muted leading-relaxed">{s.why}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {publishing_plan.length > 0 && (
            <section>
              <h2 className="font-display text-[20px] tracking-[-0.02em] mb-3">Publishing plan</h2>
              <ol className="space-y-2">
                {publishing_plan.map((p: any) => (
                  <li key={p.id} className="flex items-baseline justify-between gap-4 rounded-lg border border-border bg-card p-3">
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.14em] text-foreground-muted">{p.channel}</div>
                      <div className="text-[14px]">{p.title}</div>
                    </div>
                    <div className="text-[12px] text-foreground-muted shrink-0">
                      {p.scheduled_for ? new Date(p.scheduled_for).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "—"}
                      {p.scheduled_time ? ` · ${p.scheduled_time}` : ""}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        {/* Right: brief + performance */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-[16px] tracking-[-0.01em] flex items-center gap-2">
                <Compass className="h-4 w-4 text-accent" /> Campaign brief
              </h3>
              {editing ? (
                <div className="flex items-center gap-2">
                  <button onClick={() => setEditing(false)} className="text-foreground-muted hover:text-foreground"><X className="h-4 w-4" /></button>
                  <button onClick={saveBrief} className="text-accent hover:underline inline-flex items-center gap-1 text-[12px]"><Save className="h-3.5 w-3.5" /> Save</button>
                </div>
              ) : (
                <button onClick={() => setEditing(true)} className="text-foreground-muted hover:text-foreground inline-flex items-center gap-1 text-[12px]">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
              )}
            </div>

            <BriefRow
              label="Key message"
              value={draft.key_message}
              editing={editing}
              onChange={(v) => setDraft((d) => ({ ...d, key_message: v }))}
            />
            <BriefRow
              label="Positioning"
              value={draft.positioning}
              editing={editing}
              onChange={(v) => setDraft((d) => ({ ...d, positioning: v }))}
            />
            <BriefRow
              label="Business impact"
              value={draft.business_impact}
              editing={editing}
              onChange={(v) => setDraft((d) => ({ ...d, business_impact: v }))}
            />
            <BriefRow
              label="Expected outcome"
              value={draft.expected_outcome}
              editing={editing}
              onChange={(v) => setDraft((d) => ({ ...d, expected_outcome: v }))}
            />

            {campaign.target_channels?.length > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <div className="text-[10px] uppercase tracking-[0.14em] text-foreground-muted mb-2">Target channels</div>
                <div className="flex flex-wrap gap-1.5">
                  {campaign.target_channels.map((c: string) => (
                    <span key={c} className="text-[11px] rounded-full bg-[color:var(--surface-hover)] px-2 py-0.5">{c}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-[16px] tracking-[-0.01em] flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-accent" /> Performance
              </h3>
              <button
                onClick={evaluate}
                disabled={evaluating || completed.length === 0}
                className="text-[12px] text-accent hover:underline disabled:opacity-40 disabled:no-underline"
              >
                {evaluating ? "Evaluating…" : "Run review"}
              </button>
            </div>

            {campaign.performance_summary ? (
              <SafeSection label="performance review">
                <PerformancePanel summary={campaign.performance_summary} lastAt={campaign.last_evaluated_at} />
              </SafeSection>
            ) : (
              <p className="text-[13px] text-foreground-muted leading-relaxed">
                {completed.length === 0
                  ? "Complete at least one mission to unlock the first review."
                  : "Performance reviews trigger automatically every three completions, or click Run review."}
              </p>
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

function StatCard({ label, value, sub, icon: Icon }: { label: string; value: string | number; sub: string; icon: any }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-foreground-muted mb-2">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="font-display text-[28px] tracking-[-0.02em] leading-none mb-1">{value}</div>
      <div className="text-[11px] text-foreground-muted">{sub}</div>
    </div>
  );
}

function PhaseSection({ title, tagline, tasks }: { title: string; tagline: string; tasks: any[] }) {
  if (tasks.length === 0) return null;
  return (
    <section>
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <h2 className="font-display text-[20px] tracking-[-0.02em]">{title}</h2>
          <p className="text-[12px] text-foreground-muted">{tagline}</p>
        </div>
        <span className="text-[11px] uppercase tracking-[0.14em] text-foreground-muted">{tasks.length}</span>
      </div>
      <ul className="space-y-2">
        {tasks.map((t: any) => (
          <li key={t.id}>
            <Link
              to="/tasks/$taskId"
              params={{ taskId: t.id }}
              className="flex items-start justify-between gap-4 rounded-lg border border-border bg-card hover:border-accent/40 transition-colors p-4"
            >
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.14em] text-foreground-muted mb-1">
                  {t.channel ?? t.content_format ?? t.task_kind ?? "Mission"}
                </div>
                <div className="text-[14px] font-medium truncate">{t.title}</div>
                {t.description && <div className="text-[12px] text-foreground-muted line-clamp-1">{t.description}</div>}
              </div>
              <div className="shrink-0 text-right">
                {t.status === "completed" ? (
                  <span className="text-[11px] text-[color:var(--success)] inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Done</span>
                ) : (
                  <span className="text-[11px] text-foreground-muted">
                    {t.due_date ? new Date(t.due_date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—"}
                  </span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BriefRow({ label, value, editing, onChange }: { label: string; value: string; editing: boolean; onChange: (v: string) => void }) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="text-[10px] uppercase tracking-[0.14em] text-foreground-muted mb-1">{label}</div>
      {editing ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          className="w-full text-[13px] rounded-md border border-border bg-background p-2 focus:outline-none focus:border-accent"
        />
      ) : (
        <p className="text-[13px] leading-relaxed">{value || <span className="text-foreground-muted italic">—</span>}</p>
      )}
    </div>
  );
}

function PerformancePanel({ summary, lastAt }: { summary: any; lastAt: string | null }) {
  return (
    <div className="space-y-4">
      {summary.headline && <p className="text-[13px] leading-relaxed">{summary.headline}</p>}
      {summary.wins?.length > 0 && (
        <Section heading="Wins" items={summary.wins} />
      )}
      {summary.gaps?.length > 0 && (
        <Section heading="Gaps" items={summary.gaps} />
      )}
      {summary.missed_channels?.length > 0 && (
        <Section heading="Channels needing attention" items={summary.missed_channels} />
      )}
      {summary.next_moves?.length > 0 && (
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-foreground-muted mb-2">Next moves</div>
          <ul className="space-y-2">
            {summary.next_moves.map((m: any, i: number) => (
              <li key={i} className="text-[12px]">
                <span className="font-medium">{m.title}</span>
                {m.why && <span className="text-foreground-muted"> — {m.why}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {lastAt && (
        <div className="text-[11px] text-foreground-muted">Last reviewed {new Date(lastAt).toLocaleDateString()}</div>
      )}
    </div>
  );
}

function Section({ heading, items }: { heading: string; items: string[] }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.14em] text-foreground-muted mb-1">{heading}</div>
      <ul className="text-[12px] text-foreground space-y-1 list-disc list-inside">
        {items.map((s, i) => <li key={i}>{s}</li>)}
      </ul>
    </div>
  );
}