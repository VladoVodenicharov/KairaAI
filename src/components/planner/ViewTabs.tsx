import { CalendarDays, KanbanSquare, GanttChartSquare } from "lucide-react";
import type { PlannerView } from "./hooks/usePlannerPrefs";

const TABS: { value: PlannerView; label: string; icon: typeof CalendarDays }[] = [
  { value: "calendar", label: "Calendar", icon: CalendarDays },
  { value: "board", label: "Board", icon: KanbanSquare },
  { value: "timeline", label: "Timeline", icon: GanttChartSquare },
];

export function ViewTabs({ view, onChange }: { view: PlannerView; onChange: (v: PlannerView) => void }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-[color:var(--surface-alt)] p-1">
      {TABS.map((t) => {
        const Icon = t.icon;
        const active = view === t.value;
        return (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={`inline-flex items-center gap-2 rounded-md px-3 h-7 text-sm transition-colors ${
              active
                ? "bg-card text-foreground shadow-xs"
                : "text-foreground-muted hover:text-foreground"
            }`}
            aria-pressed={active}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}