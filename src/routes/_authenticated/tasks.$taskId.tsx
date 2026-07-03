import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  getTask,
  getTaskDeliverables,
  getTaskGuide,
  getTaskResearch,
  getTaskWorkspaceContext,
  acceptSuggestionFn,
  updateTaskChecklist,
  setTaskStatus,
  type ImplementationGuide,
  type ResearchInsights,
} from "@/lib/app.functions";
import { AppShell, ImpactStars, CategoryTag } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Check, Pencil, Plus, X, CheckCircle2, Clock, Wrench, Compass, Sparkles, Gauge } from "lucide-react";
import { toast } from "sonner";
import { formatDeadline } from "@/lib/dates";
import { ContentWorkspace } from "@/components/workspaces/ContentWorkspace";
import { ImplementationWorkspace } from "@/components/workspaces/ImplementationWorkspace";
import { ResearchWorkspace } from "@/components/workspaces/ResearchWorkspace";
import { MissionLineage } from "@/components/workspaces/MissionLineage";
import { SuggestedNextActions, type Suggestion } from "@/components/workspaces/SuggestedNextActions";
import { PublishingPlan, type PlanItem } from "@/components/workspaces/PublishingPlan";
import { MissionCompletion } from "@/components/workspaces/MissionCompletion";
import { AdvisorPanel } from "@/components/advisor/AdvisorPanel";
import { RouteError, RouteNotFound, RoutePending, SafeSection } from "@/components/RouteBoundary";

type ChecklistItem = { label: string; done: boolean };
type Resource = { id: string; title: string | null; content: string; type: string; task_id: string | null; kit_mode?: string | null };

export const Route = createFileRoute("/_authenticated/tasks/$taskId")({
  loader: async ({ params }) => {
    const [task, deliverables, guide, research, workspace] = await Promise.all([
      getTask({ data: { taskId: params.taskId } }),
      getTaskDeliverables({ data: { taskId: params.taskId } }),
      getTaskGuide({ data: { taskId: params.taskId } }),
      getTaskResearch({ data: { taskId: params.taskId } }),
      getTaskWorkspaceContext({ data: { taskId: params.taskId } }),
    ]);
    return { task, deliverables, guide, research, workspace };
  },
  component: TaskDetail,
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound label="this mission" backTo="/tasks" backLabel="Back to missions" />,
  pendingComponent: () => <RoutePending label="Mission" />,
});

function impactLabel(value: number) {
  if (value >= 5) return "High Impact";
  if (value >= 3) return "Medium Impact";
  return "Low Impact";
}

function TaskDetail() {
  const loaderData = Route.useLoaderData();
  if (!loaderData?.task) {
    return <RouteNotFound label="this mission" backTo="/tasks" backLabel="Back to missions" />;
  }
  const { task, deliverables: initialDeliverables, guide: initialGuide, research: initialResearch, workspace } = loaderData;
  const safeWorkspace = workspace ?? { suggestions: [], publishing_plan: [], campaign: null, lineage: null };
  const router = useRouter();
  const qc = useQueryClient();
  const taskKind = ((task as { task_kind?: string }).task_kind ?? "content") as "content" | "implementation" | "research";

  const [checklist, setChecklist] = useState<ChecklistItem[]>(
    Array.isArray(task.checklist) ? (task.checklist as ChecklistItem[]) : [],
  );
  const [editingChecklist, setEditingChecklist] = useState(false);
  const [draftChecklist, setDraftChecklist] = useState<ChecklistItem[]>(checklist);

  const [justCompleted, setJustCompleted] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>((safeWorkspace.suggestions ?? []) as Suggestion[]);

  const updateFn = useServerFn(updateTaskChecklist);
  const statusFn = useServerFn(setTaskStatus);
  const acceptFn = useServerFn(acceptSuggestionFn);

  const saveChecklist = useMutation({
    mutationFn: (next: ChecklistItem[]) => updateFn({ data: { taskId: task.id, checklist: next } }),
  });

  const toggleItem = (idx: number) => {
    if (editingChecklist) return;
    const next = checklist.map((c, i) => (i === idx ? { ...c, done: !c.done } : c));
    setChecklist(next);
    saveChecklist.mutate(next);
  };

  const commitChecklistEdit = () => {
    const cleaned = draftChecklist.map((c) => ({ label: c.label.trim(), done: c.done })).filter((c) => c.label);
    setChecklist(cleaned);
    setEditingChecklist(false);
    saveChecklist.mutate(cleaned);
    toast.success("Checklist updated");
  };

  const completeMutation = useMutation({
    mutationFn: () => statusFn({ data: { taskId: task.id, status: task.status === "completed" ? "active" : "completed" } }),
    onSuccess: () => {
      if (task.status !== "completed") {
        setJustCompleted(true);
      }
      toast.success(task.status === "completed" ? "Reopened" : "Mission complete");
      qc.invalidateQueries();
      router.invalidate();
    },
  });

  // Hydrate suggestions when loader refreshes (e.g. after completion triggered AI)
  useEffect(() => {
    setSuggestions((safeWorkspace.suggestions ?? []) as Suggestion[]);
  }, [safeWorkspace.suggestions]);

  const acceptOne = (suggestionId: string) => {
    acceptFn({ data: { suggestionId } })
      .then(() => {
        setSuggestions((prev) => prev.map((s) => (s.id === suggestionId ? { ...s, status: "accepted" } : s)));
        toast.success("Mission added");
        router.invalidate();
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed"));
  };

  const deadline = formatDeadline(task.due_date);

  const kindMeta = {
    content: { label: "Content mission", icon: Sparkles },
    implementation: { label: "Implementation mission", icon: Wrench },
    research: { label: "Research mission", icon: Compass },
  }[taskKind];
  const KindIcon = kindMeta.icon;

  const taskAny = task as Record<string, unknown>;
  const channel = taskAny.channel as string | null;
  const difficulty = taskAny.difficulty as string | null;
  const estimatedTime = taskAny.estimated_time as string | null;

  return (
    <AppShell>
      <Link to="/tasks" className="inline-flex items-center text-sm text-foreground-muted hover:text-foreground mb-8 gap-1.5">
        <ArrowLeft className="h-4 w-4" /> Back to missions
      </Link>

      {/* Strategic lineage */}
      <SafeSection label="mission lineage" silent>
        <MissionLineage lineage={safeWorkspace.lineage} taskTitle={task.title} />
      </SafeSection>

      {/* Kind badge */}
      <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-accent mb-4">
        <KindIcon className="h-3.5 w-3.5" />
        {kindMeta.label}
        {channel && <span className="text-foreground-muted">· {channel}</span>}
      </div>

      {/* Prominent deadline pill */}
      {deadline && (
        <div className="mb-4">
          <span className={`inline-flex items-center gap-1.5 text-[13px] font-medium px-3 py-1.5 rounded-full ${
            deadline.tone === "danger" ? "bg-[color:var(--danger)]/10 text-[color:var(--danger)] border border-[color:var(--danger)]/20" :
            deadline.tone === "warning" ? "bg-[color:var(--warning)]/10 text-[color:var(--warning)] border border-[color:var(--warning)]/30" :
            "bg-[color:var(--surface-soft)] text-foreground border border-border"
          }`}>
            <Clock className="h-3.5 w-3.5" /> {deadline.label}
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent">
          <ImpactStars value={task.impact} />
          {impactLabel(task.impact)}
        </span>
        <span className="text-foreground-muted">·</span>
        <CategoryTag category={task.category} />
        {(estimatedTime || task.effort) && (
          <>
            <span className="text-foreground-muted">·</span>
            <span className="inline-flex items-center gap-1 text-[12px] text-foreground-muted">
              <Clock className="h-3 w-3" /> {estimatedTime || task.effort}
            </span>
          </>
        )}
        {taskKind === "implementation" && difficulty && (
          <>
            <span className="text-foreground-muted">·</span>
            <span className="inline-flex items-center gap-1 text-[12px] text-foreground-muted">
              <Gauge className="h-3 w-3" /> {difficulty}
            </span>
          </>
        )}
        {task.status === "completed" && (
          <>
            <span className="text-foreground-muted">·</span>
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[color:var(--success)]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Completed
            </span>
          </>
        )}
      </div>

      <h1 className="font-display text-[40px] md:text-[44px] leading-[1.05] tracking-[-0.025em] mb-5 max-w-3xl">
        {task.title}
      </h1>
      <p className="text-[15px] text-foreground-muted leading-relaxed max-w-3xl mb-10">{task.description}</p>

      {/* Why */}
      <section className="mb-10 rounded-xl border border-border bg-[color:var(--surface-soft)] p-6 max-w-3xl">
        <div className="text-[11px] uppercase tracking-[0.18em] text-accent mb-2">Why this matters</div>
        <p className="text-foreground leading-relaxed">{task.why}</p>
      </section>

      {/* AI Strategy Advisor */}
      <SafeSection label="the AI Strategy Advisor">
        {(() => {
          const advisor = (task as { advisor?: unknown }).advisor;
          if (!advisor) return null;
          return (
            <section className="mb-10 max-w-3xl">
              <AdvisorPanel advisor={advisor} collapsible />
            </section>
          );
        })()}
      </SafeSection>

      {/* Checklist — content & research only; implementation has its own step UI */}
      {taskKind !== "implementation" && (
        <section className="mb-10 max-w-3xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-[20px] tracking-[-0.02em]">Checklist</h3>
          {!editingChecklist ? (
            <button
              onClick={() => { setDraftChecklist(checklist); setEditingChecklist(true); }}
              className="inline-flex items-center gap-1.5 text-sm text-foreground-muted hover:text-foreground"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditingChecklist(false)} className="h-8">Cancel</Button>
              <Button size="sm" onClick={commitChecklistEdit} className="h-8 bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)]">Save</Button>
            </div>
          )}
        </div>

        {editingChecklist ? (
          <ul className="space-y-2">
            {draftChecklist.map((c, i) => (
              <li key={i} className="flex items-center gap-2">
                <Input
                  value={c.label}
                  onChange={(e) =>
                    setDraftChecklist((d) => d.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)))
                  }
                  placeholder="Step description"
                />
                <button
                  onClick={() => setDraftChecklist((d) => d.filter((_, idx) => idx !== i))}
                  aria-label="Remove step"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-md text-foreground-muted hover:text-[color:var(--danger)] hover:bg-[color:var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
            <li>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDraftChecklist((d) => [...d, { label: "", done: false }])}
                className="border-dashed"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add step
              </Button>
            </li>
          </ul>
        ) : (
          <ul className="space-y-1">
            {checklist.map((c, i) => (
              <li key={i}>
                <button
                  onClick={() => toggleItem(i)}
                  className="w-full text-left flex items-start gap-3 py-2.5 px-3 -mx-3 rounded-md hover:bg-[color:var(--surface-hover)] transition-colors group"
                >
                  <span className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-all ${c.done ? "bg-primary border-primary" : "border-border group-hover:border-foreground-muted"}`}>
                    {c.done && <Check className="h-3 w-3 text-primary-foreground" />}
                  </span>
                  <span className={`text-[14px] leading-relaxed ${c.done ? "text-foreground-muted line-through" : "text-foreground"}`}>
                    {c.label}
                  </span>
                </button>
              </li>
            ))}
            {checklist.length === 0 && (
              <li className="text-sm text-foreground-muted">No steps yet — add some from the Edit menu.</li>
            )}
          </ul>
        )}
        </section>
      )}

      {/* Workspace by kind */}
      <div className="mb-8">
        <SafeSection label="the mission workspace">
          {taskKind === "content" && (
            <ContentWorkspace taskId={task.id} initialDeliverables={(initialDeliverables ?? []) as Resource[]} />
          )}
          {taskKind === "implementation" && (
            <ImplementationWorkspace taskId={task.id} initialGuide={initialGuide as unknown as { id: string; content: ImplementationGuide } | null} />
          )}
          {taskKind === "research" && (
            <ResearchWorkspace taskId={task.id} initialResearch={initialResearch as unknown as { id: string; content: ResearchInsights } | null} />
          )}
        </SafeSection>
      </div>

      {/* Suggested next actions — only meaningful for content/research */}
      {taskKind !== "implementation" && (
        <SafeSection label="suggested next actions">
          <SuggestedNextActions
            taskId={task.id}
            initial={suggestions}
            canGenerate={task.status === "completed" || ((initialDeliverables ?? []) as Resource[]).length > 0 || initialResearch != null}
          />
        </SafeSection>
      )}

      {/* Publishing plan */}
      {safeWorkspace.campaign && (
        <SafeSection label="the publishing plan" silent>
          <PublishingPlan
            campaignId={(safeWorkspace.campaign as { id: string }).id}
            initial={(safeWorkspace.publishing_plan ?? []) as PlanItem[]}
          />
        </SafeSection>
      )}

      {/* Mark complete */}
      <div className="mb-12">
        <Button
          onClick={() => completeMutation.mutate()}
          disabled={completeMutation.isPending}
          variant="outline"
          className="h-11 px-6 border-border"
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          {task.status === "completed" ? "Reopen mission" : "Mark mission complete"}
        </Button>
      </div>

      {/* Completion screen */}
      {justCompleted && (
        <MissionCompletion
          taskId={task.id}
          taskTitle={task.title}
          suggestions={suggestions}
          onClose={() => setJustCompleted(false)}
          onAcceptSuggestion={acceptOne}
        />
      )}
    </AppShell>
  );
}