import { cn } from "@/lib/utils";

type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "accent";

const TONE: Record<Tone, string> = {
  neutral:
    "border-[color:var(--border)] bg-[color:var(--surface-alt)] text-[color:var(--foreground-muted)]",
  info:
    "border-[color:var(--info)]/30 bg-[color:var(--info-soft)] text-[color:var(--supporting)]",
  success:
    "border-[color:var(--success)]/30 bg-[color:var(--success)]/8 text-[color:var(--success)]",
  warning:
    "border-[color:var(--warning)]/30 bg-[color:var(--warning)]/8 text-[color:var(--warning)]",
  danger:
    "border-[color:var(--danger)]/30 bg-[color:var(--danger)]/8 text-[color:var(--danger)]",
  accent:
    "border-[color:var(--accent)]/30 bg-[color:var(--accent-soft)] text-[color:var(--accent)]",
};

export function StatusBadge({
  tone = "neutral",
  children,
  icon,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap",
        TONE[tone],
        className,
      )}
    >
      {icon ? <span className="size-3 shrink-0">{icon}</span> : null}
      {children}
    </span>
  );
}