import { cn } from "@/lib/utils";
import { Info, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";

type Tone = "info" | "success" | "warning" | "accent";

const META: Record<Tone, { cls: string; icon: typeof Info }> = {
  info: {
    cls:
      "border-[color:var(--info)]/25 bg-[color:var(--info-soft)] text-[color:var(--foreground)]",
    icon: Info,
  },
  success: {
    cls:
      "border-[color:var(--success)]/25 bg-[color:var(--success)]/6 text-[color:var(--foreground)]",
    icon: CheckCircle2,
  },
  warning: {
    cls:
      "border-[color:var(--warning)]/30 bg-[color:var(--warning)]/8 text-[color:var(--foreground)]",
    icon: AlertTriangle,
  },
  accent: {
    cls:
      "border-[color:var(--accent)]/25 bg-[color:var(--accent-soft)] text-[color:var(--foreground)]",
    icon: Sparkles,
  },
};

export function Callout({
  tone = "accent",
  title,
  children,
  action,
  className,
  icon,
}: {
  tone?: Tone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
}) {
  const m = META[tone];
  const Icon = m.icon;
  return (
    <div
      className={cn(
        "flex gap-3 rounded-[var(--radius-md-token)] border p-4",
        m.cls,
        className,
      )}
    >
      <div className="mt-0.5 shrink-0">
        {icon ?? <Icon className="size-4" aria-hidden />}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        {title ? (
          <p className="font-display text-sm text-[color:var(--foreground)]">{title}</p>
        ) : null}
        {children ? (
          <div className="text-sm text-[color:var(--foreground-muted)]">{children}</div>
        ) : null}
        {action ? <div className="pt-1">{action}</div> : null}
      </div>
    </div>
  );
}

export function SuccessInline({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs text-[color:var(--success)]",
        className,
      )}
      role="status"
    >
      <CheckCircle2 className="size-3.5" aria-hidden />
      {children}
    </span>
  );
}