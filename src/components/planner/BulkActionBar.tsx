import { useState } from "react";
import { X, Calendar, Flag, CheckCircle2, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePlanner } from "./hooks/usePlannerStore";

export function BulkActionBar() {
  const { selectedIds, clearSelection, bulkPatch, remove } = usePlanner();
  const ids = Array.from(selectedIds);
  const [days, setDays] = useState("1");

  if (ids.length === 0) return null;

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-full border border-border bg-card px-2 h-12 shadow-lg shadow-[color:var(--night-indigo)]/30"
      role="toolbar"
      aria-label="Bulk mission actions"
    >
      <span className="px-3 text-sm text-foreground font-medium">
        {ids.length} selected
      </span>
      <span className="h-6 w-px bg-border" aria-hidden />

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Shift dates
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-60 space-y-3" align="center">
          <div className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
            Move by days
          </div>
          <Input
            type="number"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="h-8"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1"
              onClick={() => {
                const n = parseInt(days, 10);
                if (Number.isFinite(n)) {
                  bulkPatch(ids, { start_date_delta_days: -n, due_date_delta_days: -n });
                }
              }}
            >
              − Earlier
            </Button>
            <Button
              size="sm"
              className="flex-1"
              onClick={() => {
                const n = parseInt(days, 10);
                if (Number.isFinite(n)) {
                  bulkPatch(ids, { start_date_delta_days: n, due_date_delta_days: n });
                }
              }}
            >
              + Later
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1.5">
            <Flag className="h-3.5 w-3.5" /> Priority
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-48 space-y-2" align="center">
          <div className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
            Set priority
          </div>
          <Select onValueChange={(v) => bulkPatch(ids, { priority: parseInt(v, 10) })}>
            <SelectTrigger className="h-8"><SelectValue placeholder="Choose…" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="9">High (9)</SelectItem>
              <SelectItem value="5">Medium (5)</SelectItem>
              <SelectItem value="1">Low (1)</SelectItem>
            </SelectContent>
          </Select>
        </PopoverContent>
      </Popover>

      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5"
        onClick={() => bulkPatch(ids, { status: "completed" })}
      >
        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5"
        onClick={() => bulkPatch(ids, { status: "active" })}
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reopen
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 text-[color:var(--destructive)]"
        onClick={() => {
          if (confirm(`Delete ${ids.length} mission${ids.length === 1 ? "" : "s"}?`)) {
            remove(ids);
          }
        }}
      >
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </Button>

      <span className="h-6 w-px bg-border" aria-hidden />
      <Button variant="ghost" size="icon" onClick={clearSelection} aria-label="Clear selection">
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
