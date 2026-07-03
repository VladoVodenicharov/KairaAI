import { cn } from "@/lib/utils";
import { Inbox } from "lucide-react";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-[var(--radius-md-token)] border border-dashed border-[color:var(--border)] bg-[color:var(--surface-alt)] px-6 py-10 text-center",
        className,
      )}
    >
      <div className="grid size-10 place-items-center rounded-full bg-[color:var(--surface)] text-[color:var(--foreground-subtle)]">
        {icon ?? <Inbox className="size-5" aria-hidden />}
      </div>
      <div>
        <p className="font-display text-base text-[color:var(--foreground)]">{title}</p>
        {description ? (
          <p className="mt-1 max-w-md text-sm text-[color:var(--foreground-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}