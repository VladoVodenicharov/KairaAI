import { cn } from "@/lib/utils";

function Block({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-[var(--radius-sm-token)] bg-[color:var(--surface-hover)]",
        className,
      )}
    />
  );
}

export function LoadingShell({
  variant = "page",
  className,
  rows = 3,
}: {
  variant?: "page" | "card" | "list" | "kpi" | "tabs";
  className?: string;
  rows?: number;
}) {
  if (variant === "card") {
    return (
      <div
        className={cn(
          "space-y-3 rounded-[var(--radius-md-token)] border border-[color:var(--border)] bg-[color:var(--surface)] p-5",
          className,
        )}
      >
        <Block className="h-3 w-24" />
        <Block className="h-6 w-3/4" />
        <Block className="h-3 w-full" />
        <Block className="h-3 w-5/6" />
      </div>
    );
  }
  if (variant === "kpi") {
    return (
      <div className={cn("grid grid-cols-2 gap-3 md:grid-cols-4", className)}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="space-y-2 rounded-[var(--radius-md-token)] border border-[color:var(--border)] bg-[color:var(--surface)] p-4"
          >
            <Block className="h-3 w-20" />
            <Block className="h-7 w-16" />
            <Block className="h-2.5 w-24" />
          </div>
        ))}
      </div>
    );
  }
  if (variant === "list") {
    return (
      <div className={cn("space-y-2", className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-[var(--radius-md-token)] border border-[color:var(--border)] bg-[color:var(--surface)] p-4"
          >
            <Block className="size-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <Block className="h-3 w-1/3" />
              <Block className="h-2.5 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (variant === "tabs") {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Block key={i} className="h-8 w-24" />
          ))}
        </div>
        <LoadingShell variant="card" />
      </div>
    );
  }
  // page
  return (
    <div className={cn("space-y-6 p-6 md:p-8", className)}>
      <div className="space-y-2">
        <Block className="h-3 w-32" />
        <Block className="h-8 w-2/3 max-w-md" />
        <Block className="h-3 w-1/2 max-w-sm" />
      </div>
      <LoadingShell variant="kpi" />
      <LoadingShell variant="list" rows={rows} />
    </div>
  );
}