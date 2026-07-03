import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

export function InsufficientData({
  title = "Not enough data to estimate yet",
  hint,
  action,
  className,
  compact,
}: {
  title?: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[var(--radius-md-token)] border border-dashed border-[color:var(--border)] bg-[color:var(--surface-alt)]",
        compact ? "p-3" : "p-4",
        className,
      )}
      role="status"
    >
      <div className="grid size-8 place-items-center rounded-full bg-[color:var(--accent-soft)] text-[color:var(--accent)]">
        <Sparkles className="size-4" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[color:var(--foreground)]">{title}</p>
        {hint ? (
          <p className="mt-0.5 text-xs text-[color:var(--foreground-muted)]">{hint}</p>
        ) : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </div>
  );
}