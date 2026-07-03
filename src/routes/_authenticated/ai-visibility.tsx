import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getAiVisibility } from "@/lib/app.functions";
import {
  getAIVisibilityDetail,
  getAIVisibilityRunStatus,
  startAIVisibilityProbe,
} from "@/lib/ai-visibility.functions";
import { AppShell, PageHeader } from "@/components/AppShell";
import { RouteError, RoutePending } from "@/components/RouteBoundary";
import { Disclosure } from "@/components/ui-ext";
import { useGenerateFix } from "@/lib/generate-fix";
import { Loader2, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_authenticated/ai-visibility")({
  loader: () => getAiVisibility(),
  component: AiVisibilityPage,
  errorComponent: RouteError,
  pendingComponent: () => <RoutePending label="AI Visibility" />,
});

const ENGINE_LABEL: Record<string, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  perplexity: "Perplexity",
  gemini: "Gemini",
};

function visibilityHeadline(score: number): string {
  if (score >= 75) return "AI assistants are likely to recommend you.";
  if (score >= 50) return "AI assistants mention you sometimes.";
  if (score > 0) return "AI assistants rarely surface your store yet.";
  return "We haven't checked AI assistants for your store yet.";
}

function engineWord(score: number): string {
  if (score >= 75) return "Strong";
  if (score >= 50) return "Mixed";
  if (score > 0) return "Weak";
  return "Not yet seen";
}

function AiVisibilityPage() {
  const data = Route.useLoaderData();
  const fetchDetail = useServerFn(getAIVisibilityDetail);
  const startProbe = useServerFn(startAIVisibilityProbe);
  const fetchStatus = useServerFn(getAIVisibilityRunStatus);
  const [detail, setDetail] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadDetail = useCallback(async () => {
    try {
      const d = await fetchDetail();
      setDetail(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [fetchDetail]);

  useEffect(() => { loadDetail(); return () => { if (pollRef.current) clearTimeout(pollRef.current); }; }, [loadDetail]);

  const handleProbe = async () => {
    setError(null); setRunning(true);
    try {
      const { runId } = await startProbe();
      // Poll status until terminal
      const poll = async () => {
        try {
          const status = await fetchStatus({ data: { runId } });
          if (status?.status === "ready" || status?.status === "failed") {
            setRunning(false);
            if (status?.status === "failed") setError(status.error ?? "Probe failed");
            await loadDetail();
            return;
          }
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
          setRunning(false);
          return;
        }
        pollRef.current = setTimeout(poll, 2500);
      };
      pollRef.current = setTimeout(poll, 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRunning(false);
    }
  };

  if (!data) {
    return (
      <AppShell>
        <PageHeader title="AI Visibility" description="No data yet. Complete onboarding first." />
      </AppShell>
    );
  }

  const priorities = Array.isArray(data.priorities)
    ? (data.priorities as Array<{ title: string; description: string }>)
    : [];

  const viz = detail?.visibility;
  const engineScores: Record<string, any> = viz?.engine_scores ?? {};
  const available: string[] = detail?.availableEngines ?? [];
  const allEngines: string[] = (detail?.allEngines as string[]) ?? ["chatgpt", "claude", "perplexity", "gemini"];
  const lastProbed = viz?.last_probed_at ? new Date(viz.last_probed_at) : null;
  const headlineScore = viz?.score ?? data.score ?? 0;

  return (
    <AppShell>
      <PageHeader
        title="How AI assistants see you."
        description="What ChatGPT, Gemini, Claude, and Perplexity are likely to say when a shopper asks about stores like yours."
      />

      <div className="mb-6 flex flex-wrap items-center gap-3 text-[12px] text-foreground-muted">
        <span>
          {lastProbed
            ? <>Last checked <span className="text-foreground">{lastProbed.toLocaleDateString()}</span></>
            : "Not checked yet"}
        </span>
        <button
          onClick={handleProbe}
          disabled={running || available.length === 0}
          className="ml-auto text-[12px] font-medium text-foreground-muted hover:text-foreground disabled:opacity-50"
        >
          {running ? "Checking…" : "Refresh"}
        </button>
      </div>
      {error && <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2 text-[13px] text-destructive">{error}</div>}

      <div className="rounded-2xl border border-border bg-[color:var(--surface-soft)] p-8 md:p-10 mb-16 motion-rise">
        <h2 className="font-display text-[28px] md:text-[34px] leading-tight tracking-[-0.025em] text-foreground mb-4 max-w-3xl">
          {visibilityHeadline(headlineScore)}
        </h2>
        {(viz?.summary || data.summary) && (
          <p className="text-[15px] leading-relaxed text-foreground-muted max-w-2xl">
            {viz?.summary || data.summary}
          </p>
        )}
      </div>

      <h2 className="font-display text-[22px] tracking-[-0.02em] mb-6">What to improve next</h2>
      <ol className="space-y-1 border-y border-border divide-y divide-border mb-16">
        {(Array.isArray(viz?.priorities) && viz.priorities.length > 0 ? viz.priorities : priorities).map((p: any, i: number) => (
          <PriorityRow key={i} index={i} priority={p} />
        ))}
      </ol>

      <Disclosure label="Learn more — per-assistant detail" hideLabel="Hide">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {allEngines.map((eng) => {
            const s = engineScores[eng];
            const hasKey = available.includes(eng);
            const status = s ? engineWord(s.score) : (hasKey ? "Not checked yet" : "Not connected");
            return (
              <div key={eng} className="rounded-xl border border-border bg-[color:var(--surface-soft)] p-4 flex items-center justify-between">
                <div className="font-display text-[15px] tracking-[-0.01em]">{ENGINE_LABEL[eng]}</div>
                <div className="text-[12px] text-foreground-muted">{status}</div>
              </div>
            );
          })}
        </div>
        {available.length === 0 && (
          <p className="mt-4 text-[12px] text-foreground-muted leading-relaxed">
            To check live, an API key is needed for each assistant. Assistants without a key are skipped — never faked.
          </p>
        )}
      </Disclosure>

      {/* Raw probe responses — Reference, only for advanced users */}
      {detail?.responses?.length > 0 && (
        <div className="mt-16">
        <Disclosure label="Learn more — raw AI responses (advanced)" hideLabel="Hide">
          <ul className="space-y-3">
            {detail.responses.slice(0, 12).map((r: any, i: number) => (
              <li key={i} className="rounded-lg border border-border bg-[color:var(--surface-soft)] px-4 py-3">
                <div className="flex items-center gap-3 mb-1 text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
                  <span>{ENGINE_LABEL[r.engine] ?? r.engine}</span>
                  <span>·</span>
                  <span>{r.classification ?? "error"}</span>
                </div>
                {r.prompt?.prompt && <div className="text-[13px] text-foreground mb-1">“{r.prompt.prompt}”</div>}
                {r.raw_answer && <div className="text-[12px] text-foreground-muted line-clamp-3">{r.raw_answer}</div>}
              </li>
            ))}
          </ul>
        </Disclosure>
        </div>
      )}
    </AppShell>
  );
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "priority";
}

function PriorityRow({ index, priority }: { index: number; priority: { title: string; description: string } }) {
  const { generate, isPending } = useGenerateFix();
  const key = slugify(priority.title);
  const busy = isPending(`ai_priority:${key}`);
  return (
    <li className="py-6 flex gap-6">
      <div className="font-display text-[22px] text-foreground-muted tabular-nums w-8 shrink-0">
        {String(index + 1).padStart(2, "0")}
      </div>
      <div className="flex-1">
        <h3 className="text-[15px] font-medium mb-1">{priority.title}</h3>
        <p className="text-sm text-foreground-muted leading-relaxed mb-2">{priority.description}</p>
        <button
          type="button"
          onClick={() =>
            generate({
              source: { kind: "ai_priority", key },
              title: priority.title,
              description: priority.description,
              category: "ai_visibility",
              task_kind: "implementation",
              checklist: priority.description ? [priority.description] : [],
            })
          }
          disabled={busy}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent hover:underline disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {busy ? "Starting…" : "Generate the fix →"}
        </button>
      </div>
    </li>
  );
}