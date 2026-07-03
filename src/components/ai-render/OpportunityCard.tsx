import { cn } from "@/lib/utils";
import { ProvenanceBadge, type Provenance } from "@/components/trust/ProvenanceBadge";
import { StatusBadge } from "@/components/ui-ext/StatusBadge";
import { ArrowUpRight } from "lucide-react";

export function OpportunityCard({
  title,
  category,
  impact,
  effort,
  summary,
  rationale,
  provenance = "ai_inference",
  action,
  className,
}: {
  title: string;
  category?: string;
  impact?: "low" | "medium" | "high";
  effort?: "low" | "medium" | "high";
  summary?: string;
  rationale?: string;
  provenance?: Provenance;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "group flex h-full flex-col gap-3 rounded-[var(--radius-md-token)] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 transition-shadow hover:shadow-[var(--shadow-sm)]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {category ? (
            <span className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[color:var(--foreground-subtle)]">
              {category}
            </span>
          ) : null}
          <h3 className="font-display text-base leading-snug text-[color:var(--foreground)]">
            {title}
          </h3>
        </div>
        <ProvenanceBadge kind={provenance} compact />
      </div>
      {summary ? (
        <p className="text-sm text-[color:var(--foreground-muted)]">{summary}</p>
      ) : null}
      <div className="mt-auto flex flex-wrap items-center gap-1.5">
        {impact ? (
          <StatusBadge tone={impact === "high" ? "accent" : "neutral"}>
            Impact: {impact}
          </StatusBadge>
        ) : null}
        {effort ? (
          <StatusBadge tone={effort === "low" ? "success" : effort === "high" ? "warning" : "neutral"}>
            Effort: {effort}
          </StatusBadge>
        ) : null}
        {action ? <span className="ml-auto">{action}</span> : null}
      </div>
      {rationale ? (
        <details className="group/details mt-1 border-t border-[color:var(--divider)] pt-2 text-xs">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-[color:var(--foreground-muted)] hover:text-[color:var(--foreground)]">
            Why this matters
            <ArrowUpRight className="size-3 transition-transform group-open/details:rotate-45" />
          </summary>
          <p className="mt-2 leading-relaxed text-[color:var(--foreground-muted)]">
            {rationale}
          </p>
        </details>
      ) : null}
    </article>
  );
}