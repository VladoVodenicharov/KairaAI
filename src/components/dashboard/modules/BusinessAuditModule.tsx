import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ModuleCard, ModuleEmpty, ModuleSkeleton } from "../ModuleCard";
import type { DashboardModuleProps } from "../types";
import {
  relativeTime,
  type AuditOpportunity,
  type AuditRow,
  type AuditRun,
} from "@/components/audit/auditUtils";
import { getAuditRunStatus, getLatestAudit, runBusinessAudit } from "@/lib/audit.functions";
import { useGenerateFix } from "@/lib/generate-fix";

type LatestAuditResponse = Awaited<ReturnType<typeof getLatestAudit>>;

function overallStatusSentence(name: string, score: number): string {
  if (score >= 75) return `${name} is on a healthy growth trajectory.`;
  if (score >= 50) return `${name} has clear room to grow.`;
  if (score > 0) return `${name} needs focused attention to grow.`;
  return `Here's where ${name} stands today.`;
}

export function BusinessAuditModule({ ctx }: DashboardModuleProps) {
  const fetchLatest = useServerFn(getLatestAudit);
  const runAudit = useServerFn(runBusinessAudit);
  const fetchRunStatus = useServerFn(getAuditRunStatus);

  const [data, setData] = useState<LatestAuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadLatest = useCallback(async () => {
    try {
      const result = await fetchLatest();
      setData(result);
      if (result?.latestRun?.status === "generating") {
        setGenerating(true);
        setActiveRunId(result.latestRun.id);
      } else {
        setGenerating(false);
      }
    } catch (err) {
      console.error("[BusinessAuditModule] loadLatest", err);
    } finally {
      setLoading(false);
    }
  }, [fetchLatest]);

  useEffect(() => {
    loadLatest();
    return () => {
      if (pollTimer.current) clearTimeout(pollTimer.current);
    };
  }, [loadLatest]);

  // Poll the run status while a generation is in flight.
  useEffect(() => {
    if (!activeRunId || !generating) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const run = (await fetchRunStatus({ data: { runId: activeRunId } })) as AuditRun | null;
        if (cancelled) return;
        if (!run) {
          pollTimer.current = setTimeout(poll, 1500);
          return;
        }
        if (run.status === "ready") {
          setGenerating(false);
          setActiveRunId(null);
          toast.success("Business Audit refreshed");
          await loadLatest();
        } else if (run.status === "failed") {
          setGenerating(false);
          setActiveRunId(null);
          toast.error(run.error ?? "Audit failed");
        } else {
          pollTimer.current = setTimeout(poll, 1500);
        }
      } catch (err) {
        if (cancelled) return;
        pollTimer.current = setTimeout(poll, 2500);
        console.error("[BusinessAuditModule] poll", err);
      }
    };
    pollTimer.current = setTimeout(poll, 1200);
    return () => {
      cancelled = true;
      if (pollTimer.current) clearTimeout(pollTimer.current);
    };
  }, [activeRunId, generating, fetchRunStatus, loadLatest]);

  const handleRun = useCallback(async () => {
    setGenerating(true);
    try {
      const res = (await runAudit({})) as { runId: string };
      setActiveRunId(res.runId);
    } catch (err) {
      setGenerating(false);
      const msg = err instanceof Error ? err.message : "Could not start audit";
      toast.error(msg);
    }
  }, [runAudit]);

  const audit = (data?.audit ?? null) as AuditRow | null;

  if (loading) {
    return (
      <ModuleCard tone="hero" eyebrow="Business Audit" title="Loading your audit…">
        <ModuleSkeleton rows={4} />
      </ModuleCard>
    );
  }

  if (!audit) {
    return (
      <ModuleCard
        tone="hero"
        eyebrow="How your business is doing"
        title={`Let's audit ${ctx.businessName}`}
        badge={<Badge variant="secondary">No audit yet</Badge>}
      >
        <p className="text-[14px] text-foreground-muted max-w-[60ch] mb-5">
          Kaira will review your business and tell you what to focus on first.
        </p>
        <Button onClick={handleRun} disabled={generating} size="lg">
          {generating ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Generating…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" /> Review my business
            </>
          )}
        </Button>
      </ModuleCard>
    );
  }

  return (
    <ModuleCard
      tone="hero"
      eyebrow="How your business is doing"
      title={overallStatusSentence(ctx.businessName, audit.overall_score ?? 0)}
      action={
        <Button variant="ghost" size="sm" onClick={handleRun} disabled={generating}>
          {generating ? (
            <>
              <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Updating
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Refresh
            </>
          )}
        </Button>
      }
      footer={
        <div className="text-[12px] text-foreground-muted">Last updated {relativeTime(audit.generated_at)}</div>
      }
    >
      <Summary audit={audit} />
      <Strengths audit={audit} />
      <Opportunities audit={audit} />
      <RecommendedAction audit={audit} />
    </ModuleCard>
  );
}

function Summary({ audit }: { audit: AuditRow }) {
  if (!audit.summary) return null;
  return (
    <p className="text-[15px] leading-relaxed text-foreground max-w-[70ch] mb-7">{audit.summary}</p>
  );
}

function Strengths({ audit }: { audit: AuditRow }) {
  const strengths = Array.isArray(audit.strengths) ? audit.strengths.slice(0, 3) : [];
  if (strengths.length === 0) return null;
  return (
    <div className="mb-7">
      <h3 className="font-display text-[15px] tracking-[-0.01em] mb-3">What you're doing well</h3>
      <ul className="space-y-2.5">
        {strengths.map((s) => (
          <li key={s.id} className="text-[13px]">
            <div className="font-medium text-foreground">{s.title}</div>
            <div className="text-foreground-muted leading-relaxed">{s.why}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Opportunities({ audit }: { audit: AuditRow }) {
  const opps = Array.isArray(audit.opportunities) ? audit.opportunities : [];
  const sorted = useMemo(() => [...opps].sort((a, b) => a.priority - b.priority).slice(0, 3), [opps]);
  if (sorted.length === 0) {
    return (
      <div className="mb-7">
        <h3 className="font-display text-[15px] tracking-[-0.01em] mb-3">Biggest opportunities</h3>
        <ModuleEmpty>We'll surface improvements after the next refresh.</ModuleEmpty>
      </div>
    );
  }
  return (
    <div className="mb-7">
      <h3 className="font-display text-[15px] tracking-[-0.01em] mb-3">Biggest opportunities</h3>
      <ul className="space-y-3">
        {sorted.map((o) => (
          <OpportunityRow key={o.id} opp={o} />
        ))}
      </ul>
    </div>
  );
}

function OpportunityRow({ opp }: { opp: AuditOpportunity }) {
  const { generate, isPending } = useGenerateFix();
  const key = String(opp.id);
  const busy = isPending(`audit_opportunity:${key}`);
  return (
    <li className="rounded-xl border border-border bg-card p-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="text-[14px] font-medium text-foreground">{opp.title}</div>
        {opp.first_action && (
          <div className="text-[13px] text-foreground-muted leading-relaxed mt-1">{opp.first_action}</div>
        )}
      </div>
      <button
        type="button"
        onClick={() =>
          generate({
            source: { kind: "audit_opportunity", key },
            title: opp.title,
            description: (opp as any).why || opp.first_action || "",
            category: (opp as any).category_key ?? null,
            checklist: opp.first_action ? [opp.first_action] : [],
          })
        }
        disabled={busy}
        className="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-medium text-accent hover:underline whitespace-nowrap disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        {busy ? "Starting…" : "Generate the fix"}
      </button>
    </li>
  );
}

function RecommendedAction({ audit }: { audit: AuditRow }) {
  const next = audit.recommended_next_step;
  if (!next?.route || !next?.label) return null;
  return (
    <div className="rounded-xl border border-border bg-[color:var(--surface-alt)] p-4 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted mb-1">Recommended action</div>
        <div className="text-[14px] font-medium text-foreground">{next.label}</div>
      </div>
      <Link
        to={next.route as never}
        className="shrink-0 inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground hover:text-accent"
      >
        Start <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}