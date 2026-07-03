import { type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

/**
 * Shared shell for every Executive Dashboard module. All spacing,
 * typography, and surface treatment lives here so individual modules
 * stay focused on content.
 */
export function ModuleCard({
  eyebrow,
  title,
  badge,
  action,
  children,
  footer,
  tone = "default",
  className = "",
}: {
  eyebrow?: ReactNode;
  title?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  tone?: "default" | "hero";
  className?: string;
}) {
  const padding = tone === "hero" ? "p-6 md:p-8" : "p-5 md:p-6";
  const surface =
    tone === "hero"
      ? "bg-[color:var(--surface-soft)] border-border"
      : "bg-card border-border";
  return (
    <section
      className={`rounded-2xl border ${surface} ${padding} shadow-[var(--shadow-card)] min-w-0 ${className}`}
    >
      {(eyebrow || title || badge || action) && (
        <header className="flex items-start justify-between gap-4 mb-5">
          <div className="min-w-0">
            {eyebrow && (
              <div className="text-[11px] uppercase tracking-[0.18em] text-foreground-muted mb-1.5">
                {eyebrow}
              </div>
            )}
            {title && (
              <h2 className="font-display text-[20px] md:text-[22px] leading-tight tracking-[-0.02em] text-foreground truncate">
                {title}
              </h2>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {badge}
            {action}
          </div>
        </header>
      )}
      <div className="min-w-0">{children}</div>
      {footer && <div className="mt-5 pt-4 border-t border-border">{footer}</div>}
    </section>
  );
}

export function ModuleEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-[color:var(--surface-alt)] px-4 py-6 text-[13px] text-foreground-muted text-center">
      {children}
    </div>
  );
}

export function ModuleSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-4 rounded bg-[color:var(--surface-alt)]" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

export function ModuleLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to as never}
      className="inline-flex items-center gap-1 text-[13px] text-foreground-muted hover:text-foreground font-medium"
    >
      {children} <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}