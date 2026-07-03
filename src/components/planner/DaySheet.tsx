import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { MissionCard } from "./MissionCard";
import type { PlannerTask } from "./types";

export function DaySheet({
  dayKey,
  tasks,
  onClose,
}: {
  dayKey: string | null;
  tasks: PlannerTask[];
  onClose: () => void;
}) {
  const date = dayKey ? new Date(dayKey + "T00:00:00") : null;
  return (
    <Sheet open={!!dayKey} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[420px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {date
              ? date.toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })
              : "Day"}
          </SheetTitle>
          <SheetDescription>
            {tasks.length} mission{tasks.length === 1 ? "" : "s"} scheduled
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4 space-y-2">
          {tasks.length === 0 ? (
            <div className="text-sm text-foreground-muted text-center py-8">
              Nothing scheduled.
            </div>
          ) : (
            tasks.map((t) => <MissionCard key={t.id} task={t} compact />)
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
