import { createElement } from "react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  className,
  level = 2,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  level?: 1 | 2 | 3;
}) {
  const headingTag = `h${level}` as "h1" | "h2" | "h3";
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[color:var(--foreground-subtle)]">
            {eyebrow}
          </div>
        ) : null}
        {createElement(
          headingTag,
          {
            className: cn(
              "font-display text-[color:var(--foreground)]",
              level === 1 && "text-3xl md:text-[2rem] leading-tight",
              level === 2 && "text-xl md:text-[1.375rem] leading-snug",
              level === 3 && "text-base md:text-lg leading-snug",
            ),
          },
          title,
        )}
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm text-[color:var(--foreground-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}