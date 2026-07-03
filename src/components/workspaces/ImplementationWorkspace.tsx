import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Wrench, RefreshCcw, ChevronDown, Check, AlertTriangle, Lightbulb, Hammer, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DeliverableGenerator } from "@/components/DeliverableGenerator";
import { generateImplementationGuide, type ImplementationGuide } from "@/lib/app.functions";
import { toast } from "sonner";

type GuideRow = { id: string; content: ImplementationGuide };

export function ImplementationWorkspace({
  taskId,
  initialGuide,
}: {
  taskId: string;
  initialGuide: GuideRow | null;
}) {
  const [guide, setGuide] = useState<GuideRow | null>(initialGuide);
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});
  const qc = useQueryClient();
  const genFn = useServerFn(generateImplementationGuide);

  const generate = useMutation({
    mutationFn: () => genFn({ data: { taskId } }),
    onSuccess: (r) => {
      setGuide(r as unknown as GuideRow);
      setDoneSteps({});
      toast.success("Implementation guide ready");
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const steps = guide?.content.steps ?? [];
  const completed = Object.values(doneSteps).filter(Boolean).length;
  const progress = steps.length ? Math.round((completed / steps.length) * 100) : 0;

  if (!guide && !generate.isPending) {
    return (
      <section className="max-w-4xl">
        <div className="mb-6">
          <Button
            onClick={() => generate.mutate()}
            className="bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)] h-11 px-6"
          >
            <Wrench className="mr-2 h-4 w-4" /> Start Implementation
          </Button>
        </div>
        <div className="rounded-2xl border border-dashed border-border bg-[color:var(--surface-alt)] p-10 text-center">
          <Wrench className="mx-auto h-5 w-5 text-accent mb-3" />
          <h4 className="font-display text-[18px] mb-1">Get a step-by-step implementation guide</h4>
          <p className="text-sm text-foreground-muted max-w-md mx-auto">
            Kaira will produce a precise, tool-aware playbook — what to do, in what order, with the best practices and common mistakes to avoid.
          </p>
        </div>
      </section>
    );
  }

  if (generate.isPending) {
    return (
      <section className="max-w-4xl">
        <DeliverableGenerator done={false} kind="implementation" />
      </section>
    );
  }

  return (
    <section className="max-w-4xl">
      <div className="rounded-2xl border border-border bg-card overflow-hidden motion-rise">
        <div className="px-6 py-5 border-b border-divider bg-[color:var(--surface-alt)]">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <div className="text-[11px] uppercase tracking-[0.16em] text-accent">Implementation guide</div>
            <span className="text-foreground-muted">·</span>
            <span className="text-[12px] text-foreground-muted">{completed} of {steps.length} steps complete</span>
            <div className="ml-auto">
              <Button size="sm" variant="ghost" onClick={() => generate.mutate()} disabled={generate.isPending} className="h-8">
                <RefreshCcw className={`mr-1.5 h-3.5 w-3.5 ${generate.isPending ? "animate-spin" : ""}`} /> Regenerate
              </Button>
            </div>
          </div>
          <p className="text-[14px] text-foreground leading-relaxed">{guide?.content.overview}</p>
          <div className="mt-4 h-[3px] w-full bg-divider rounded-full overflow-hidden">
            <div className="h-full bg-accent transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <Accordion type="multiple" className="px-2 py-2">
          {steps.map((step, i) => {
            const isDone = !!doneSteps[i];
            return (
              <AccordionItem key={i} value={`step-${i}`} className="border-b border-divider last:border-0">
                <div className="flex items-center gap-3 pr-3">
                  <button
                    onClick={(e) => { e.stopPropagation(); setDoneSteps((s) => ({ ...s, [i]: !s[i] })); }}
                    aria-label={isDone ? "Mark step as not done" : "Mark step as done"}
                    className={`ml-4 h-6 w-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${isDone ? "bg-accent border-accent" : "border-border bg-card hover:border-foreground-muted"}`}
                  >
                    {isDone && <Check className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />}
                  </button>
                  <AccordionTrigger className="flex-1 hover:no-underline py-4 [&>svg]:hidden text-left">
                    <div className="flex items-center gap-3 w-full">
                      <span className="text-[11px] tabular-nums text-foreground-muted w-6">{String(i + 1).padStart(2, "0")}</span>
                      <span className={`flex-1 text-[15px] font-medium ${isDone ? "text-foreground-muted line-through" : "text-foreground"}`}>{step.title}</span>
                      <ChevronDown className="h-4 w-4 text-foreground-muted transition-transform duration-200 [[data-state=open]_&]:rotate-180" />
                    </div>
                  </AccordionTrigger>
                </div>
                <AccordionContent className="pb-6">
                  <div className="pl-[3.25rem] pr-4 space-y-5 text-[14px]">
                    <p className="text-foreground-muted italic">{step.why}</p>
                    <GuideBlock icon={<Hammer className="h-3.5 w-3.5" />} label="Step-by-step instructions" items={step.instructions} />
                    <GuideBlock icon={<Lightbulb className="h-3.5 w-3.5" />} label="Best practices" items={step.best_practices} />
                    <GuideBlock icon={<Wrench className="h-3.5 w-3.5" />} label="Recommended tools" items={step.tools} />
                    <GuideBlock icon={<AlertTriangle className="h-3.5 w-3.5" />} label="Common mistakes" items={step.common_mistakes} />
                    <GuideBlock icon={<Target className="h-3.5 w-3.5" />} label="Success criteria" items={step.success_criteria} />
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </section>
  );
}

function GuideBlock({ icon, label, items }: { icon: React.ReactNode; label: string; items: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-accent mb-2">
        {icon} {label}
      </div>
      <ul className="space-y-1.5 text-foreground leading-relaxed">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span className="text-foreground-muted mt-1">·</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}