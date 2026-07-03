import { createFileRoute, Link, Outlet, useMatches } from "@tanstack/react-router";
import { listCampaignsFn } from "@/lib/app.functions";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Megaphone, ArrowRight, CheckCircle2 } from "lucide-react";
import { RouteError, RoutePending } from "@/components/RouteBoundary";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const Route = createFileRoute("/_authenticated/campaigns")({
  loader: () => listCampaignsFn(),
  component: CampaignsLayout,
  errorComponent: RouteError,
  pendingComponent: () => <RoutePending label="Campaigns" />,
});

function CampaignsLayout() {
  const matches = useMatches();
  const isDetail = matches.some((m) => m.routeId === "/_authenticated/campaigns/$campaignId");
  if (isDetail) return <Outlet />;
  return <CampaignsList />;
}

function quarterLabel(q: number | null | undefined) {
  if (!q) return "Unscheduled";
  return `Q${q}`;
}

function CampaignsList() {
  const campaigns = Route.useLoaderData() as any[];

  const byQuarter = new Map<string, any[]>();
  for (const c of campaigns) {
    const key = quarterLabel(c.quarter);
    const arr = byQuarter.get(key) ?? [];
    arr.push(c);
    byQuarter.set(key, arr);
  }
  const order = ["Q1", "Q2", "Q3", "Q4", "Unscheduled"];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Campaigns"
        title="Marketing campaigns, end to end."
        description="Each campaign rolls up to a quarterly objective. Missions and deliverables compound inside it."
      />

      {campaigns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-[color:var(--surface-alt)] p-10 text-center">
          <Megaphone className="mx-auto h-6 w-6 text-accent mb-3" />
          <h3 className="font-display text-[20px] mb-2">No campaigns yet</h3>
          <p className="text-sm text-foreground-muted max-w-md mx-auto">
            Generate or reassess your strategy on the Strategy page — every initiative becomes a campaign automatically.
          </p>
          <Link
            to="/strategy"
            className="inline-flex items-center gap-1.5 mt-5 text-sm text-accent hover:underline"
          >
            Go to strategy <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-12">
          {order
            .filter((k) => byQuarter.has(k))
            .map((key) => (
              <section key={key}>
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className="font-display text-[22px] tracking-[-0.02em]">{key}</h2>
                  <span className="text-[12px] text-foreground-muted">{byQuarter.get(key)!.length} campaign{byQuarter.get(key)!.length === 1 ? "" : "s"}</span>
                </div>
                <ul className="grid sm:grid-cols-2 gap-4">
                  {byQuarter.get(key)!.map((c) => (
                    <li key={c.id}>
                      <Link
                        to="/campaigns/$campaignId"
                        params={{ campaignId: c.id }}
                        className="block rounded-xl border border-border bg-card hover:border-accent/40 hover:shadow-sm transition-all p-5 h-full"
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="text-[10px] uppercase tracking-[0.16em] text-foreground-muted inline-flex items-center gap-1.5">
                            <Megaphone className="h-3 w-3" /> Campaign
                          </div>
                          {c.status === "completed" ? (
                            <span className="text-[11px] uppercase tracking-[0.16em] text-[color:var(--success)] inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Done</span>
                          ) : (
                            <span className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted">{c.stats.pct}%</span>
                          )}
                        </div>
                        <h3 className="font-display text-[18px] tracking-[-0.01em] mb-2 leading-snug">{c.title}</h3>
                        {c.goal && <p className="text-[13px] text-foreground-muted leading-relaxed line-clamp-2 mb-3">{c.goal}</p>}
                        <div className="h-1.5 rounded-full bg-[color:var(--surface-hover)] overflow-hidden mb-3">
                          <div className="h-full bg-accent" style={{ width: `${c.stats.pct}%` }} />
                        </div>
                        <div className="flex items-center justify-between text-[12px] text-foreground-muted">
                          <span>{c.stats.done} / {c.stats.total} missions</span>
                          {c.channels.length > 0 && (
                            <span className="truncate ml-3 max-w-[60%] text-right">{c.channels.slice(0, 3).join(" · ")}</span>
                          )}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </div>
      )}
    </AppShell>
  );
}