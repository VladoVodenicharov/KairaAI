import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useJourneyState } from "./useJourneyState";

type Props = {
  /** Override the auto-derived journey state (e.g. page-specific next step). */
  override?: {
    title: string;
    description?: string;
    cta: { label: string; to: string; params?: Record<string, string> };
    why?: string;
  };
  /** Optional eyebrow label above the title. */
  eyebrow?: string;
  /** Optional extra content slotted below the description. */
  children?: ReactNode;
};

/**
 * The single primary action on a page. One headline, one button, one
 * optional "Why this?" disclosure. Reused across every authenticated
 * route so users always know what to do next.
 */
export function NextStepCard({ override, eyebrow = "Next step", children }: Props) {
  const query = useJourneyState();
  const data = override ?? query.data;
  const [showWhy, setShowWhy] = useState(false);

  if (!data && query.isLoading) {
    return (
      <div className="mt-12 rounded-2xl border border-border bg-[color:var(--surface-alt)] p-6 h-[140px] animate-pulse" />
    );
  }
  if (!data) return null;

  return (
    <section className="mt-12 rounded-2xl border border-border bg-gradient-to-br from-[color:var(--surface-alt)] to-[color:var(--surface)] p-6 md:p-8">
      <div className="flex items-start gap-5">
        <div className="hidden sm:flex h-10 w-10 shrink-0 rounded-xl bg-[color:var(--accent-soft)] items-center justify-center text-accent">
          <Sparkles className="h-4 w-4" strokeWidth={1.75} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted mb-2">
            {eyebrow}
          </div>
          <h2 className="font-display text-[22px] md:text-[26px] leading-tight tracking-[-0.01em] text-foreground">
            {data.title}
          </h2>
          {data.description && (
            <p className="mt-2 text-[14px] text-foreground-muted leading-relaxed max-w-xl">
              {data.description}
            </p>
          )}
          {children}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to={data.cta.to as never}
              params={data.cta.params as never}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-accent text-accent-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              {data.cta.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {data.why && (
              <button
                type="button"
                onClick={() => setShowWhy((v) => !v)}
                className="text-xs text-foreground-muted hover:text-foreground transition-colors"
              >
                {showWhy ? "Hide why" : "Why this?"}
              </button>
            )}
          </div>
          {showWhy && data.why && (
            <p className="mt-3 text-[13px] text-foreground-muted leading-relaxed border-l-2 border-[color:var(--divider)] pl-3">
              {data.why}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}