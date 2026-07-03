import { cn } from "@/lib/utils";
import { ProvenanceBadge, type Provenance } from "@/components/trust/ProvenanceBadge";

export type ScorecardCell = {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  provenance?: Provenance;
  tone?: "default" | "muted" | "accent";
};

export function Scorecard({
  cells,
  columns = 3,
  className,
}: {
  cells: ScorecardCell[];
  columns?: 2 | 3 | 4;
  className?: string;
}) {
  const colCls =
    columns === 4
      ? "grid-cols-2 lg:grid-cols-4"
      : columns === 3
        ? "grid-cols-2 md:grid-cols-3"
        : "grid-cols-2";
  return (
    <div className={cn("grid gap-3", colCls, className)}>
      {cells.map((c, i) => (
        <div
          key={i}
          className={cn(
            "flex min-h-[88px] flex-col gap-1.5 rounded-[var(--radius-sm-token)] border p-3",
            c.tone === "accent"
              ? "border-[color:var(--accent)]/25 bg-[color:var(--accent-soft)]"
              : c.tone === "muted"
                ? "border-[color:var(--border)] bg-[color:var(--surface-alt)]"
                : "border-[color:var(--border)] bg-[color:var(--surface)]",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-[color:var(--foreground-subtle)]">
              {c.label}
            </span>
            {c.provenance ? (
              <ProvenanceBadge kind={c.provenance} compact className="opacity-90" />
            ) : null}
          </div>
          <div className="font-display text-base leading-snug text-[color:var(--foreground)]">
            {c.value}
          </div>
          {c.hint ? (
            <p className="text-[11.5px] leading-snug text-[color:var(--foreground-muted)]">
              {c.hint}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}