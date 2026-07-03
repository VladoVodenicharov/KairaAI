import { useMemo } from "react";
import { CalendarRange, AlertTriangle, CheckCircle2, Activity, BarChart3 } from "lucide-react";
import { KpiCard } from "@/components/ui-ext/KpiCard";
import type { PlannerTask } from "./types";
import { daysUntil } from "./types";

export function InsightsStrip({ tasks }: { tasks: PlannerTask[] }) {
  const stats = useMemo(() => {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    let upcoming = 0;
    let overdue = 0;
    let completedThisMonth = 0;
    let completedTotal = 0;
    const byMonth = new Map<string, number>();
    for (const t of tasks) {
      const d = daysUntil(t.due_date);
      if (t.status !== "completed" && d !== null) {
        if (d < 0) overdue++;
        else if (d <= 7) upcoming++;
      }
      if (t.status === "completed") {
        completedTotal++;
        if (t.due_date?.startsWith(monthKey)) completedThisMonth++;
      }
      if (t.due_date) {
        const k = t.due_date.slice(0, 7);
        byMonth.set(k, (byMonth.get(k) ?? 0) + 1);
      }
    }
    const totalWithDue = tasks.filter((t) => t.due_date).length;
    const rate = totalWithDue === 0 ? 0 : Math.round((completedTotal / totalWithDue) * 100);
    // Peak month
    let peakLabel: string | null = null;
    let peakCount = 0;
    for (const [k, v] of byMonth) {
      if (v > peakCount) { peakCount = v; peakLabel = k; }
    }
    const peakDisplay = peakLabel
      ? new Date(peakLabel + "-01").toLocaleString(undefined, { month: "short", year: "2-digit" })
      : "—";
    return { upcoming, overdue, completedThisMonth, rate, peakDisplay, peakCount };
  }, [tasks]);

  return (
    <div className="mb-6 grid gap-3 grid-cols-2 md:grid-cols-5">
      <KpiCard
        label="This week"
        value={stats.upcoming}
        hint="Due in 7 days"
        icon={<CalendarRange className="h-3.5 w-3.5" />}
        provenance="analysis"
      />
      <KpiCard
        label="Overdue"
        value={stats.overdue}
        hint={stats.overdue > 0 ? "Needs attention" : "All clear"}
        icon={<AlertTriangle className="h-3.5 w-3.5" />}
        emphasis={stats.overdue > 0}
      />
      <KpiCard
        label="Done this month"
        value={stats.completedThisMonth}
        icon={<CheckCircle2 className="h-3.5 w-3.5" />}
      />
      <KpiCard
        label="Completion rate"
        value={`${stats.rate}%`}
        hint="All-time"
        icon={<Activity className="h-3.5 w-3.5" />}
      />
      <KpiCard
        label="Heaviest month"
        value={stats.peakDisplay}
        hint={stats.peakCount ? `${stats.peakCount} missions` : "No deadlines"}
        icon={<BarChart3 className="h-3.5 w-3.5" />}
      />
    </div>
  );
}
