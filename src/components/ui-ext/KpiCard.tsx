import { cn } from "@/lib/utils";
import { ProvenanceBadge, type Provenance } from "@/components/trust/ProvenanceBadge";

export function KpiCard({
  label,
  value,
  hint,
  trend,
  provenance,
  icon,
  className,
  emphasis,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  trend?: { direction: "up" | "down" | "flat"; text: string } | null;
  provenance?: Provenance;
  icon?: React.ReactNode;
  className?: string;
  emphasis?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-[var(--radius-md-token)] border bg-[color:var(--surface)] p-4",
        emphasis
          ? "border-[color:var(--accent)]/30 shadow-[var(--shadow-sm)]"
          : "border-[color:var(--border)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-medium uppercase tracking-[0.1em] text-[color:var(--foreground-subtle)]">
          {label}
        </span>
        {icon ? (
          <span className="text-[color:var(--foreground-subtle)]">{icon}</span>
        ) : null}
      </div>
      <div className="font-display text-2xl leading-none text-[color:var(--foreground)]">
        {value}
      </div>
      {(hint || trend) && (
        <div className="flex items-center gap-2 text-xs text-[color:var(--foreground-muted)]">
          {trend ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 font-medium",
                trend.direction === "up" && "text-[color:var(--success)]",
                trend.direction === "down" && "text-[color:var(--danger)]",
              )}
            >
              {trend.direction === "up" ? "▲" : trend.direction === "down" ? "▼" : "—"}{" "}
              {trend.text}
            </span>
          ) : null}
          {hint ? <span className="truncate">{hint}</span> : null}
        </div>
      )}
      {provenance ? (
        <div className="mt-1">
          <ProvenanceBadge kind={provenance} compact />
        </div>
      ) : null}
    </div>
  );
}