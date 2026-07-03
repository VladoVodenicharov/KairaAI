import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Target, ListChecks, ArrowRight } from "lucide-react";
import { ModuleCard, ModuleEmpty, ModuleSkeleton, ModuleLink } from "../ModuleCard";
import type { DashboardModuleProps } from "../types";
import { getDashboard } from "@/lib/app.functions";

type DashData = Awaited<ReturnType<typeof getDashboard>>;

function useDashboard() {
  const fn = useServerFn(getDashboard);
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const res = await fn();
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [fn]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, loading };
}

function aiVisibilityWord(score: number): string {
  if (score >= 75) return "AI assistants are likely to recommend you.";
  if (score >= 50) return "AI assistants mention you sometimes.";
  if (score > 0) return "AI assistants rarely surface your store yet.";
  return "We haven't checked AI assistants yet.";
}

export function WeeklyPrioritiesModule(_: DashboardModuleProps) {
  const { data, loading } = useDashboard();
  const items = data ? [data.topTask, ...(data.nextUp ?? [])].filter(Boolean).slice(0, 3) : [];
  return (
    <ModuleCard
      eyebrow="This week"
      title="What to work on this week"
      badge={<ListChecks className="h-4 w-4 text-foreground-muted" />}
      action={<ModuleLink to="/tasks">See all</ModuleLink>}
    >
      {loading ? (
        <ModuleSkeleton rows={3} />
      ) : items.length === 0 ? (
        <ModuleEmpty>Nothing to work on yet. Refresh your audit to get next steps.</ModuleEmpty>
      ) : (
        <ul className="space-y-2">
          {items.map((t: any, i: number) => (
            <li key={t.id} className="flex items-center gap-3">
              <span className="font-display text-[12px] tabular-nums text-foreground-muted w-5">{i + 1}</span>
              <a href={`/tasks/${t.id}`} className="text-[13px] text-foreground hover:text-accent truncate flex-1">
                {t.title}
              </a>
            </li>
          ))}
        </ul>
      )}
    </ModuleCard>
  );
}

export function RecommendedNextStepModule(_: DashboardModuleProps) {
  const { data, loading } = useDashboard();
  const top = data?.topTask;
  return (
    <ModuleCard eyebrow="Recommended next" title="Do this next" badge={<Target className="h-4 w-4 text-foreground-muted" />}>
      {loading ? (
        <ModuleSkeleton rows={2} />
      ) : top ? (
        <div className="space-y-3">
          <p className="text-[15px] font-display tracking-[-0.01em] text-foreground">{top.title}</p>
          <p className="text-[13px] text-foreground-muted line-clamp-3">{top.description}</p>
          <a
            href={`/tasks/${top.id}`}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent hover:underline"
          >
            Start this <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : (
        <ModuleEmpty>Nothing to do yet. New work appears here after your audit.</ModuleEmpty>
      )}
    </ModuleCard>
  );
}

export function AIVisibilityModule(_: DashboardModuleProps) {
  const { data, loading } = useDashboard();
  const score = data?.aiVisibility?.score ?? 0;
  return (
    <ModuleCard
      eyebrow="AI assistants"
      title="How AI assistants see you"
      action={<ModuleLink to="/ai-visibility">See details</ModuleLink>}
    >
      {loading ? (
        <ModuleSkeleton rows={2} />
      ) : (
        <div className="space-y-2">
          <p className="text-[15px] font-display tracking-[-0.01em] text-foreground">
            {aiVisibilityWord(score)}
          </p>
          {data?.aiVisibility?.summary && (
            <p className="text-[13px] text-foreground-muted line-clamp-3">{data.aiVisibility.summary}</p>
          )}
        </div>
      )}
    </ModuleCard>
  );
}