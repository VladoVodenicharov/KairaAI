import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";
import type { DashboardModuleProps } from "../types";
import {
  getRecommendationFreshness,
  refreshRecommendations,
  type FreshnessStatus,
} from "@/lib/recommendation-refresh.functions";

function timeAgo(iso: string | null): string {
  if (!iso) return "—";
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 60_000) return "just now";
  const m = Math.round(ms / 60_000);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function RecommendationFreshnessModule(_: DashboardModuleProps) {
  const getStatus = useServerFn(getRecommendationFreshness);
  const runRefresh = useServerFn(refreshRecommendations);

  const [status, setStatus] = useState<FreshnessStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [justFinished, setJustFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await getStatus();
      setStatus(res);
    } catch {
      /* swallow — banner just stays hidden */
    }
  }, [getStatus]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setBusy(true);
    setError(null);
    setJustFinished(false);
    try {
      await runRefresh();
      setJustFinished(true);
      await load();
      window.setTimeout(() => setJustFinished(false), 6000);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [runRefresh, load]);

  // Hide the banner entirely when nothing actionable is going on.
  if (!status || !status.hasAudit) return null;
  if (!status.isStale && !justFinished && !busy) return null;

  const tone = busy
    ? "border-border bg-[color:var(--surface-soft)]"
    : justFinished
      ? "border-emerald-500/30 bg-emerald-500/[0.06]"
      : "border-[color:var(--accent)]/30 bg-[color:var(--accent)]/[0.06]";

  return (
    <section
      className={`rounded-2xl border ${tone} px-5 py-4 md:px-6 md:py-5 shadow-[var(--shadow-card)] flex flex-col md:flex-row md:items-center gap-4 md:gap-6`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="mt-0.5 shrink-0 rounded-lg bg-[color:var(--surface-alt)] p-2">
          {busy ? (
            <RefreshCw className="h-4 w-4 text-foreground-muted animate-spin" />
          ) : justFinished ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : (
            <Sparkles className="h-4 w-4 text-[color:var(--accent)]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-[0.18em] text-foreground-muted mb-0.5">
            {busy ? "Refreshing" : justFinished ? "Up to date" : "New audit insights available"}
          </div>
          <h3 className="font-display text-[16px] md:text-[17px] leading-snug text-foreground">
            {busy
              ? "Regenerating your recommendations with the latest audit…"
              : justFinished
                ? "Recommendations refreshed with the latest Business Audit."
                : "Your latest Business Audit is newer than your current recommendations."}
          </h3>
          <p className="text-[12.5px] text-foreground-muted mt-1">
            {busy
              ? "This usually takes under a minute. You can keep working — the dashboard will update when it's ready."
              : justFinished
                ? `Last refreshed ${timeAgo(status.lastRefreshedAt ?? new Date().toISOString())}.`
                : `${status.staleSources.join(", ") || "Strategy"} were generated before the latest audit. Last refreshed ${timeAgo(status.lastRefreshedAt)}.`}
          </p>
          {error && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-rose-500">
              <AlertCircle className="h-3.5 w-3.5" /> {error}
            </p>
          )}
        </div>
      </div>
      {!justFinished && (
        <div className="shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
            {busy ? "Refreshing…" : "Refresh recommendations"}
          </button>
        </div>
      )}
    </section>
  );
}