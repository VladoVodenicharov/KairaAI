import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Sparkles, BookOpen, X, Copy, LayoutList, Megaphone, CalendarRange } from "lucide-react";
import { toast } from "sonner";
import { usePlanner } from "./hooks/usePlannerStore";

export function QuickActions() {
  const [open, setOpen] = useState(false);
  const { selectedIds } = usePlanner();
  const soon = (label: string) => () => {
    toast.message(`${label} coming soon`, { description: "Available in Phase 2 of the planner." });
    setOpen(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-30 flex flex-col items-end gap-2">
      {open && (
        <div className="flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <ActionButton icon={Plus} label="New Mission" onClick={soon("New mission")} />
          <ActionButton icon={Sparkles} label="Generate AI Mission" onClick={soon("AI mission generation")} />
          <ActionLink icon={BookOpen} label="Import From Strategy" to="/strategy" onClick={() => setOpen(false)} />
          <ActionButton icon={Copy} label="Duplicate Mission" onClick={soon("Duplicate mission")} />
          <ActionButton
            icon={LayoutList}
            label={selectedIds.size > 0 ? `Bulk Edit (${selectedIds.size})` : "Bulk Edit"}
            onClick={() => {
              if (selectedIds.size === 0) {
                toast.message("Select missions first", {
                  description: "Hold ⌘ or Ctrl and click to select.",
                });
              } else {
                toast.message("Use the action bar below", {
                  description: "Bulk actions are available in the floating bar.",
                });
              }
              setOpen(false);
            }}
          />
          <ActionButton icon={Megaphone} label="Create Campaign" onClick={soon("Create campaign")} />
          <ActionButton icon={CalendarRange} label="Schedule Week" onClick={soon("Schedule week")} />
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--lavender-haze)] text-[color:var(--night-indigo)] shadow-lg shadow-[color:var(--night-indigo)]/30 hover:brightness-105 transition"
        aria-label={open ? "Close actions" : "Open quick actions"}
      >
        {open ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
      </button>
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Plus;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full bg-card border border-border px-3.5 h-9 text-sm text-foreground shadow-sm hover:bg-[color:var(--surface-hover)] transition"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function ActionLink({
  icon: Icon,
  label,
  to,
  onClick,
}: {
  icon: typeof Plus;
  label: string;
  to: string;
  onClick: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full bg-card border border-border px-3.5 h-9 text-sm text-foreground shadow-sm hover:bg-[color:var(--surface-hover)] transition"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </Link>
  );
}