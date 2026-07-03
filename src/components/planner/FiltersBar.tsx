import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEFAULT_FILTERS, type PlannerFilters } from "./hooks/usePlannerPrefs";
import type { PlannerContext } from "./types";

export function FiltersBar({
  filters,
  setFilters,
  resetFilters,
  context,
}: {
  filters: PlannerFilters;
  setFilters: (updater: (f: PlannerFilters) => PlannerFilters) => void;
  resetFilters: () => void;
  context: PlannerContext;
}) {
  const initiatives = filters.pillarId === "any"
    ? context.initiatives
    : context.initiatives.filter((i) => i.pillar_id === filters.pillarId);

  const isDirty = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[220px] max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-muted" />
        <Input
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          placeholder="Search missions"
          className="h-9 pl-8 text-sm"
        />
      </div>

      <FilterSelect
        value={filters.status}
        onChange={(v) => setFilters((f) => ({ ...f, status: v as PlannerFilters["status"] }))}
        placeholder="Status"
        options={[
          { value: "any", label: "Any status" },
          { value: "active", label: "Active" },
          { value: "completed", label: "Completed" },
        ]}
      />
      <FilterSelect
        value={filters.priority}
        onChange={(v) => setFilters((f) => ({ ...f, priority: v as PlannerFilters["priority"] }))}
        placeholder="Priority"
        options={[
          { value: "any", label: "Any priority" },
          { value: "high", label: "High" },
          { value: "medium", label: "Medium" },
          { value: "low", label: "Low" },
        ]}
      />
      <FilterSelect
        value={filters.quarter}
        onChange={(v) => setFilters((f) => ({ ...f, quarter: v as PlannerFilters["quarter"] }))}
        placeholder="Quarter"
        options={[
          { value: "any", label: "Any quarter" },
          { value: "1", label: "Q1" },
          { value: "2", label: "Q2" },
          { value: "3", label: "Q3" },
          { value: "4", label: "Q4" },
        ]}
      />
      {context.pillars.length > 0 && (
        <FilterSelect
          value={filters.pillarId}
          onChange={(v) => setFilters((f) => ({ ...f, pillarId: v, initiativeId: "any" }))}
          placeholder="Pillar"
          options={[
            { value: "any", label: "Any pillar" },
            ...context.pillars.map((p) => ({ value: p.id, label: p.title })),
          ]}
        />
      )}
      {initiatives.length > 0 && (
        <FilterSelect
          value={filters.initiativeId}
          onChange={(v) => setFilters((f) => ({ ...f, initiativeId: v }))}
          placeholder="Initiative"
          options={[
            { value: "any", label: "Any initiative" },
            ...initiatives.map((i) => ({ value: i.id, label: i.title })),
          ]}
        />
      )}
      {context.campaigns.length > 0 && (
        <FilterSelect
          value={filters.campaignId}
          onChange={(v) => setFilters((f) => ({ ...f, campaignId: v }))}
          placeholder="Campaign"
          options={[
            { value: "any", label: "Any campaign" },
            ...context.campaigns.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      )}
      <FilterSelect
        value={filters.due}
        onChange={(v) => setFilters((f) => ({ ...f, due: v as PlannerFilters["due"] }))}
        placeholder="Due"
        options={[
          { value: "any", label: "Any time" },
          { value: "overdue", label: "Overdue" },
          { value: "today", label: "Today" },
          { value: "week", label: "This week" },
          { value: "month", label: "This month" },
          { value: "no_date", label: "No date" },
        ]}
      />
      {isDirty && (
        <Button variant="ghost" size="sm" onClick={resetFilters} className="h-9 text-foreground-muted">
          <X className="h-3.5 w-3.5" /> Clear
        </Button>
      )}
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-auto min-w-[120px] text-sm">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}