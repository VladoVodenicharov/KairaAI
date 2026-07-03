import { useMemo } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { derivedBoardStatus, type PlannerTask } from "./types";
import { MissionCard } from "./MissionCard";
import { usePlanner } from "./hooks/usePlannerStore";
import { cn } from "@/lib/utils";

type Col = "planned" | "in_progress" | "waiting" | "blocked" | "completed";

const COLUMNS: { key: Col; label: string; hint: string }[] = [
  { key: "planned", label: "Planned", hint: "Not started" },
  { key: "in_progress", label: "In Progress", hint: "Some steps complete" },
  { key: "waiting", label: "Waiting", hint: "Pending input" },
  { key: "blocked", label: "Blocked", hint: "Needs unblock" },
  { key: "completed", label: "Completed", hint: "Mission shipped" },
];

function columnOf(t: PlannerTask): Col {
  const ws = (t as PlannerTask & { workflow_status?: string | null }).workflow_status;
  if (ws === "waiting") return "waiting";
  if (ws === "blocked") return "blocked";
  return derivedBoardStatus(t);
}

export function BoardView({ tasks }: { tasks: PlannerTask[] }) {
  const { patch } = usePlanner();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const grouped = useMemo(() => {
    const map: Record<Col, PlannerTask[]> = {
      planned: [], in_progress: [], waiting: [], blocked: [], completed: [],
    };
    for (const t of tasks) map[columnOf(t)].push(t);
    return map;
  }, [tasks]);

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over) return;
    const overId = String(e.over.id);
    if (!overId.startsWith("col:")) return;
    const dest = overId.slice(4) as Col;
    const data = e.active.data.current as { taskId: string } | undefined;
    if (!data) return;
    if (dest === "completed") {
      void patch(data.taskId, { status: "completed" });
    } else {
      void patch(data.taskId, { status: "active" });
    }
  };

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        {COLUMNS.map((col) => (
          <Column key={col.key} col={col} items={grouped[col.key]} />
        ))}
      </div>
    </DndContext>
  );
}

function Column({
  col, items,
}: {
  col: { key: Col; label: string; hint: string };
  items: PlannerTask[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${col.key}` });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-2xl border border-border bg-[color:var(--surface-alt)]/40 p-3 flex flex-col min-h-[360px] transition-colors",
        isOver && "bg-[color:var(--lavender-haze)]/12 border-[color:var(--lavender-haze)]/50",
      )}
    >
      <div className="flex items-center justify-between px-1.5 py-1.5 mb-2">
        <div>
          <div className="text-sm font-medium text-foreground">{col.label}</div>
          <div className="text-[11px] text-foreground-muted">{col.hint}</div>
        </div>
        <div className="text-[11px] text-foreground-muted rounded-full bg-card border border-border px-2 py-0.5">
          {items.length}
        </div>
      </div>
      <div className="space-y-2 flex-1">
        {items.length === 0 ? (
          <div className="text-[12px] text-foreground-muted px-2 py-6 text-center">No missions.</div>
        ) : (
          items.map((t) => <DraggableCard key={t.id} task={t} />)
        )}
      </div>
    </div>
  );
}

function DraggableCard({ task }: { task: PlannerTask }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `card:${task.id}`,
    data: { taskId: task.id },
  });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn("cursor-grab active:cursor-grabbing", isDragging && "opacity-50")}
    >
      <MissionCard task={task} compact />
    </div>
  );
}
