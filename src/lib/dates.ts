export type DeadlineTone = "muted" | "foreground" | "warning" | "danger";

export type DeadlineInfo = {
  label: string;
  tone: DeadlineTone;
  days: number;
};

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function formatDeadline(due: string | null | undefined): DeadlineInfo | null {
  if (!due) return null;
  const today = startOfDay(new Date());
  const target = startOfDay(new Date(due));
  if (Number.isNaN(target.getTime())) return null;
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff < 0) {
    const n = Math.abs(diff);
    return { label: `Overdue by ${n} day${n === 1 ? "" : "s"}`, tone: "danger", days: diff };
  }
  if (diff === 0) return { label: "Due today", tone: "warning", days: 0 };
  if (diff === 1) return { label: "🔥 Due tomorrow", tone: "warning", days: 1 };
  if (diff <= 7) return { label: `Due in ${diff} days`, tone: "foreground", days: diff };
  return {
    label: `Due ${target.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`,
    tone: "muted",
    days: diff,
  };
}

export function deadlineToneClass(tone: DeadlineTone) {
  switch (tone) {
    case "danger":
      return "text-[color:var(--danger)]";
    case "warning":
      return "text-[color:var(--warning)]";
    case "foreground":
      return "text-foreground";
    default:
      return "text-foreground-muted";
  }
}