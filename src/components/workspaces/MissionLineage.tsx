import { ChevronRight, Target, Layers, Calendar, Lightbulb, Sparkles } from "lucide-react";

type Lineage = {
  strategy: { goal_headline?: string | null; current_stage?: string | null } | null;
  pillar: { name?: string | null; why_it_matters?: string | null } | null;
  objective: { title?: string | null; quarter?: number | null } | null;
  initiative: { title?: string | null } | null;
};

export function MissionLineage({ lineage, taskTitle }: { lineage: Lineage | null; taskTitle: string }) {
  if (!lineage || (!lineage.strategy && !lineage.pillar && !lineage.objective && !lineage.initiative)) return null;

  const Item = ({ icon: Icon, label, value }: { icon: typeof Target; label: string; value: string }) => (
    <div className="flex items-center gap-2 min-w-0">
      <Icon className="h-3.5 w-3.5 text-foreground-muted shrink-0" strokeWidth={1.75} />
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-[0.16em] text-foreground-muted">{label}</div>
        <div className="text-[13px] text-foreground truncate">{value}</div>
      </div>
    </div>
  );

  const sep = <ChevronRight className="h-3.5 w-3.5 text-foreground-muted shrink-0" strokeWidth={1.75} />;

  return (
    <section className="mb-8 rounded-xl border border-border bg-[color:var(--surface-soft)] p-4">
      <div className="text-[10px] uppercase tracking-[0.18em] text-accent mb-3">Strategic lineage</div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        {lineage.strategy?.goal_headline && (
          <>
            <Item icon={Target} label="Business goal" value={lineage.strategy.goal_headline} />
            {(lineage.pillar || lineage.objective || lineage.initiative) && sep}
          </>
        )}
        {lineage.pillar?.name && (
          <>
            <Item icon={Layers} label="Strategic pillar" value={lineage.pillar.name} />
            {(lineage.objective || lineage.initiative) && sep}
          </>
        )}
        {lineage.objective?.title && (
          <>
            <Item icon={Calendar} label={`Q${lineage.objective.quarter ?? ""} objective`} value={lineage.objective.title} />
            {lineage.initiative && sep}
          </>
        )}
        {lineage.initiative?.title && (
          <>
            <Item icon={Lightbulb} label="Initiative" value={lineage.initiative.title} />
            {sep}
          </>
        )}
        <Item icon={Sparkles} label="Mission" value={taskTitle} />
      </div>
    </section>
  );
}