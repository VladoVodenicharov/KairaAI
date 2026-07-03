import { useState } from "react";
import { ChevronDown, ChevronUp, Sparkles, Clock, Gauge, Target, AlertTriangle, Compass } from "lucide-react";
import { normalizeAdvisor, type Advisor } from "@/lib/advisor.shared";

// Coerce any incoming value into a usable Advisor or null. Treats
// missing / empty payloads (no narrative text at all) as "nothing to show".
function coerce(advisor: unknown): Advisor | null {
  if (advisor == null) return null;
  try {
    const a = normalizeAdvisor(advisor);
    const hasAnyContent =
      !!a.why_matters || !!a.why_now || !!a.ask_kaira || !!a.skip_cost ||
      (a.alternatives && a.alternatives.length > 0);
    return hasAnyContent ? a : null;
  } catch {
    return null;
  }
}

function Stars({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(5, Math.round(value ?? 0)));
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="text-[12px] text-foreground-muted">{label}</div>
      <div className="flex items-center gap-0.5 text-[13px] tabular-nums text-accent">
        {Array.from({ length: 5 }).map((_, i) => (
          <span key={i} className={i < v ? "" : "opacity-25"}>★</span>
        ))}
      </div>
    </div>
  );
}

function ConfidenceMeter({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const tone = v >= 85 ? "bg-[color:var(--success)]" : v >= 65 ? "bg-accent" : "bg-[color:var(--warning)]";
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 flex-1 rounded-full bg-[color:var(--divider)] overflow-hidden">
        <div className={`h-full ${tone} transition-all`} style={{ width: `${v}%` }} />
      </div>
      <span className="text-[13px] tabular-nums font-medium text-foreground">{v}%</span>
    </div>
  );
}

export function AdvisorPanel({
  advisor,
  compact = false,
  collapsible = false,
}: {
  advisor: unknown;
  compact?: boolean;
  /**
   * When true, the panel renders a one-line summary by default and
   * reveals the full body behind a "Why this matters" toggle.
   * Use on detail pages where the advisor is supporting context.
   */
  collapsible?: boolean;
}) {
  const [askOpen, setAskOpen] = useState(false);
  const [bodyOpen, setBodyOpen] = useState(false);
  const a = coerce(advisor);
  if (!a) return null;

  if (collapsible && !bodyOpen) {
    return (
      <section className="rounded-2xl border border-border bg-[color:var(--surface-alt)] p-4 flex flex-wrap items-center gap-3">
        <header className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-accent">
          <Sparkles className="h-3 w-3" /> AI Strategy Advisor
        </header>
        <div className="flex-1 min-w-0">
          <AdvisorSummary advisor={a} />
        </div>
        <button
          type="button"
          onClick={() => setBodyOpen(true)}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:opacity-80"
        >
          Why this matters <ChevronDown className="h-3 w-3" />
        </button>
      </section>
    );
  }

  return (
    <section
      className={`rounded-2xl border border-border bg-[color:var(--surface-alt)] ${compact ? "p-5" : "p-6"} space-y-5`}
    >
      <header className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-accent">
          <Sparkles className="h-3 w-3" /> AI Strategy Advisor
        </span>
        {collapsible && (
          <button
            type="button"
            onClick={() => setBodyOpen(false)}
            className="inline-flex items-center gap-1 text-[12px] text-foreground-muted hover:text-foreground"
          >
            Hide <ChevronUp className="h-3 w-3" />
          </button>
        )}
      </header>

      {/* Why this matters */}
      {a.why_matters && (
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-1.5">Why this matters</div>
          <p className="text-[14px] leading-relaxed text-foreground">{a.why_matters}</p>
        </div>
      )}

      {/* Why now */}
      {a.why_now && (
        <div className="border-l-2 border-accent pl-3">
          <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-1">Why now</div>
          <p className="text-[13px] leading-relaxed text-foreground">{a.why_now}</p>
        </div>
      )}

      {/* Impact grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1 pt-1 border-t border-border">
        <div className="pt-3">
          <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-1.5">Expected business impact</div>
          <div className="space-y-0.5">
            <Stars value={a.impact?.revenue} label="Revenue growth" />
            <Stars value={a.impact?.traffic} label="Organic traffic" />
            <Stars value={a.impact?.authority} label="Authority" />
            <Stars value={a.impact?.leads} label="Lead generation" />
            <Stars value={a.impact?.trust} label="Customer trust" />
          </div>
        </div>

        <div className="pt-3 space-y-4">
          {a.time_to_results && (
            <div className="flex items-start gap-3">
              <Clock className="h-3.5 w-3.5 text-accent mt-1 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted">Time to results</div>
                <div className="text-[14px] text-foreground">{a.time_to_results}</div>
              </div>
            </div>
          )}
          {a.effort && (
            <div className="flex items-start gap-3">
              <Gauge className="h-3.5 w-3.5 text-accent mt-1 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted">Estimated effort</div>
                <div className="text-[14px] text-foreground">{a.effort}</div>
                {a.effort_reason && <div className="text-[12px] text-foreground-muted mt-0.5 leading-relaxed">{a.effort_reason}</div>}
              </div>
            </div>
          )}
          {typeof a.confidence === "number" && (
            <div>
              <div className="flex items-start gap-3">
                <Target className="h-3.5 w-3.5 text-accent mt-1 shrink-0" />
                <div className="flex-1">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-2">Confidence</div>
                  <ConfidenceMeter value={a.confidence} />
                  {a.confidence_reason && (
                    <div className="text-[12px] text-foreground-muted mt-2 leading-relaxed">{a.confidence_reason}</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Alternatives */}
      {a.alternatives && a.alternatives.length > 0 && (
        <div className="pt-2 border-t border-border">
          <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-3">Alternatives considered</div>
          <div className="space-y-2.5">
            {a.alternatives.map((alt, i) => (
              <div key={i} className="rounded-lg border border-border bg-background p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Compass className="h-3 w-3 text-foreground-muted" />
                  <span className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted">Alternative</span>
                  <span className="text-[13px] font-medium text-foreground">{alt.title}</span>
                </div>
                {alt.why_not && <p className="text-[12px] text-foreground-muted leading-relaxed pl-5">{alt.why_not}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Skip cost */}
      {a.skip_cost && (
        <div className="pt-2 border-t border-border">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-3.5 w-3.5 text-[color:var(--warning)] mt-0.5 shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mb-1">If you skip this</div>
              <p className="text-[13px] text-foreground leading-relaxed">{a.skip_cost}</p>
            </div>
          </div>
        </div>
      )}

      {/* Ask Kaira Why */}
      {a.ask_kaira && (
        <div className="pt-2 border-t border-border">
          <button
            onClick={() => setAskOpen((v) => !v)}
            className="w-full flex items-center justify-between text-left group"
          >
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-accent group-hover:opacity-80">
              <Sparkles className="h-3.5 w-3.5" />
              Ask Kaira why
            </span>
            {askOpen ? <ChevronUp className="h-4 w-4 text-foreground-muted" /> : <ChevronDown className="h-4 w-4 text-foreground-muted" />}
          </button>
          {askOpen && (
            <p className="mt-3 text-[13px] leading-relaxed text-foreground italic border-l-2 border-accent/40 pl-3">
              {a.ask_kaira}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

// Compact summary surface for list items
export function AdvisorSummary({ advisor }: { advisor: unknown }) {
  const a = coerce(advisor);
  if (!a) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-foreground-muted">
      {typeof a.confidence === "number" && (
        <span className="inline-flex items-center gap-1">
          <Target className="h-3 w-3 text-accent" />
          <span className="tabular-nums">{Math.round(a.confidence)}%</span> confidence
        </span>
      )}
      {a.time_to_results && (
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3 text-accent" />
          {a.time_to_results}
        </span>
      )}
      {a.effort && (
        <span className="inline-flex items-center gap-1">
          <Gauge className="h-3 w-3 text-accent" />
          {a.effort} effort
        </span>
      )}
    </div>
  );
}