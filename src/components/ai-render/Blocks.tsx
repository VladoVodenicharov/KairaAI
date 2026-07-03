import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { ProvenanceBadge, type Provenance } from "@/components/trust/ProvenanceBadge";

export function ChecklistBlock({
  items,
  provenance,
  title,
  className,
}: {
  items: Array<string | { label: string; done?: boolean; hint?: string }>;
  provenance?: Provenance;
  title?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-md-token)] border border-[color:var(--border)] bg-[color:var(--surface)] p-4",
        className,
      )}
    >
      {(title || provenance) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title ? (
            <p className="font-display text-sm text-[color:var(--foreground)]">{title}</p>
          ) : <span />}
          {provenance ? <ProvenanceBadge kind={provenance} compact /> : null}
        </div>
      )}
      <ul className="space-y-2">
        {items.map((raw, i) => {
          const item = typeof raw === "string" ? { label: raw } : raw;
          return (
            <li key={i} className="flex items-start gap-2.5 text-sm">
              <span
                className={cn(
                  "mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border",
                  item.done
                    ? "border-[color:var(--success)] bg-[color:var(--success)] text-white"
                    : "border-[color:var(--border)] bg-[color:var(--surface-alt)]",
                )}
                aria-hidden
              >
                {item.done ? <Check className="size-3" /> : null}
              </span>
              <span className="min-w-0">
                <span className="text-[color:var(--foreground)]">{item.label}</span>
                {item.hint ? (
                  <span className="block text-xs text-[color:var(--foreground-muted)]">
                    {item.hint}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function PriorityMatrix({
  items,
  className,
}: {
  items: Array<{
    id: string;
    label: string;
    impact: "low" | "medium" | "high";
    effort: "low" | "medium" | "high";
  }>;
  className?: string;
}) {
  const order = { low: 0, medium: 1, high: 2 } as const;
  const cells: Record<string, typeof items> = {};
  for (const it of items) {
    const key = `${it.impact}-${it.effort}`;
    (cells[key] ||= []).push(it);
  }
  const rows: Array<"high" | "medium" | "low"> = ["high", "medium", "low"];
  const cols: Array<"low" | "medium" | "high"> = ["low", "medium", "high"];
  return (
    <div className={cn("space-y-2", className)}>
      <div className="grid grid-cols-[80px_1fr_1fr_1fr] gap-2 text-[11px] uppercase tracking-[0.08em] text-[color:var(--foreground-subtle)]">
        <span />
        {cols.map((c) => (
          <span key={c} className="text-center">{c} effort</span>
        ))}
      </div>
      {rows.map((r) => (
        <div key={r} className="grid grid-cols-[80px_1fr_1fr_1fr] gap-2">
          <span className="self-center text-[11px] uppercase tracking-[0.08em] text-[color:var(--foreground-subtle)]">
            {r} impact
          </span>
          {cols.map((c) => {
            const list = cells[`${r}-${c}`] || [];
            const accent = order[r] > order[c];
            return (
              <div
                key={c}
                className={cn(
                  "min-h-[64px] rounded-[var(--radius-sm-token)] border p-2 text-xs",
                  accent
                    ? "border-[color:var(--accent)]/25 bg-[color:var(--accent-soft)]"
                    : "border-[color:var(--border)] bg-[color:var(--surface-alt)]",
                )}
              >
                <ul className="space-y-1">
                  {list.map((it) => (
                    <li key={it.id} className="truncate text-[color:var(--foreground)]">
                      • {it.label}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function ComparisonCards<T extends { id: string; label: string }>({
  items,
  renderItem,
  className,
  columns,
}: {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
  className?: string;
  columns?: 2 | 3 | 4;
}) {
  const c =
    columns === 4
      ? "lg:grid-cols-4"
      : columns === 2
        ? "md:grid-cols-2"
        : "md:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={cn("grid grid-cols-1 gap-3", c, className)}>
      {items.map((item) => (
        <div
          key={item.id}
          className="rounded-[var(--radius-md-token)] border border-[color:var(--border)] bg-[color:var(--surface)] p-4"
        >
          {renderItem(item)}
        </div>
      ))}
    </div>
  );
}