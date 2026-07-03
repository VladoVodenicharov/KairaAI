import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Compass, RefreshCcw, Copy, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeliverableGenerator } from "@/components/DeliverableGenerator";
import { generateResearchInsights, type ResearchInsights } from "@/lib/app.functions";
import { toast } from "sonner";

type ResearchRow = { id: string; content: ResearchInsights };

export function ResearchWorkspace({
  taskId,
  initialResearch,
}: {
  taskId: string;
  initialResearch: ResearchRow | null;
}) {
  const [research, setResearch] = useState<ResearchRow | null>(initialResearch);
  const qc = useQueryClient();
  const genFn = useServerFn(generateResearchInsights);

  const generate = useMutation({
    mutationFn: () => genFn({ data: { taskId } }),
    onSuccess: (r) => {
      setResearch(r as unknown as ResearchRow);
      toast.success("Opportunities ready");
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const copyAll = async () => {
    if (!research) return;
    const lines = [
      research.content.summary,
      "",
      ...research.content.findings.map((f, i) => `${i + 1}. ${f.title}\n   ${f.detail}\n   Why: ${f.why_relevant}\n   Action: ${f.action}`),
      "",
      "Recommendations:",
      ...research.content.recommendations.map((r) => `- ${r}`),
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    toast.success("Copied all findings");
  };

  if (!research && !generate.isPending) {
    return (
      <section className="max-w-4xl">
        <div className="mb-6">
          <Button
            onClick={() => generate.mutate()}
            className="bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)] h-11 px-6"
          >
            <Compass className="mr-2 h-4 w-4" /> Discover Opportunities
          </Button>
        </div>
        <div className="rounded-2xl border border-dashed border-border bg-[color:var(--surface-alt)] p-10 text-center">
          <Compass className="mx-auto h-5 w-5 text-accent mb-3" />
          <h4 className="font-display text-[18px] mb-1">Surface named, concrete opportunities</h4>
          <p className="text-sm text-foreground-muted max-w-md mx-auto">
            Kaira will return a prioritized list of specific opportunities for this mission — keywords, competitors, podcasts, influencers, or customer questions — with the next step for each.
          </p>
        </div>
      </section>
    );
  }

  if (generate.isPending) {
    return (
      <section className="max-w-4xl">
        <DeliverableGenerator done={false} kind="research" />
      </section>
    );
  }

  const content = research!.content;
  return (
    <section className="max-w-4xl">
      <div className="rounded-2xl border border-border bg-card overflow-hidden motion-rise">
        <div className="px-6 py-5 border-b border-divider bg-[color:var(--surface-alt)] flex flex-wrap items-center gap-3">
          <div className="text-[11px] uppercase tracking-[0.16em] text-accent">Research findings</div>
          <span className="text-foreground-muted">·</span>
          <span className="text-[12px] text-foreground-muted">{content.findings.length} opportunities</span>
          <div className="ml-auto flex gap-1">
            <Button size="sm" variant="ghost" onClick={copyAll} className="h-8">
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy all
            </Button>
            <Button size="sm" variant="ghost" onClick={() => generate.mutate()} disabled={generate.isPending} className="h-8">
              <RefreshCcw className={`mr-1.5 h-3.5 w-3.5 ${generate.isPending ? "animate-spin" : ""}`} /> Regenerate
            </Button>
          </div>
        </div>

        <div className="p-6 md:p-8">
          <p className="text-[15px] text-foreground leading-relaxed mb-8 max-w-3xl">{content.summary}</p>

          <ol className="space-y-4">
            {content.findings.map((f, i) => (
              <li key={i} className="rounded-xl border border-border bg-[color:var(--surface-alt)] p-5">
                <div className="flex items-start gap-4">
                  <span className="text-[11px] tabular-nums text-foreground-muted pt-1 w-8">{String(i + 1).padStart(2, "0")}</span>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-display text-[18px] tracking-[-0.01em] mb-2">{f.title}</h4>
                    {f.detail && <p className="text-[14px] text-foreground leading-relaxed mb-3">{f.detail}</p>}
                    {f.why_relevant && (
                      <p className="text-[13px] text-foreground-muted leading-relaxed mb-3">
                        <span className="uppercase tracking-[0.16em] text-[10px] text-accent mr-2">Why</span>
                        {f.why_relevant}
                      </p>
                    )}
                    {f.action && (
                      <div className="flex items-start gap-2 text-[13px] text-foreground">
                        <ArrowRight className="h-3.5 w-3.5 mt-1 text-accent shrink-0" />
                        <span><span className="font-medium">Next:</span> {f.action}</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={async () => { await navigator.clipboard.writeText(`${f.title}\n${f.detail}\nNext: ${f.action}`); toast.success("Copied"); }}
                    aria-label="Copy finding"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-md text-foreground-muted hover:text-foreground hover:bg-[color:var(--surface-hover)]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ol>

          {content.recommendations.length > 0 && (
            <div className="mt-10 rounded-xl border border-border bg-[color:var(--surface-soft)] p-6">
              <div className="text-[11px] uppercase tracking-[0.16em] text-accent mb-3">Recommendations</div>
              <ul className="space-y-2 text-[14px] text-foreground leading-relaxed">
                {content.recommendations.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-foreground-muted">·</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}