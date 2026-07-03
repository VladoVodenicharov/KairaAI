/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getBusinessProfile } from "@/lib/settings.functions";
import { refreshRecommendations } from "@/lib/recommendation-refresh.functions";
import { SECTION_WEIGHTS, buildSmartRecommendations, type SectionId } from "@/lib/settings.shared";
import { AppShell, PageHeader } from "@/components/AppShell";
import {
  BusinessSection, BrandSection, AudienceSection, ProductsSection,
  CompetitorsSection, MarketingSection, IntegrationsSection, AiPreferencesSection,
} from "./Sections";
import { Building2, Palette, Users, Package, Swords, Target, Plug, BrainCircuit, ArrowRight, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Disclosure } from "@/components/ui-ext";

const SECTIONS: Array<{ id: SectionId; label: string; icon: any }> = [
  { id: "business", label: "Business", icon: Building2 },
  { id: "brand", label: "Brand", icon: Palette },
  { id: "audience", label: "Audience", icon: Users },
  { id: "products", label: "Products & Services", icon: Package },
  { id: "competitors", label: "Competitors", icon: Swords },
  { id: "marketing", label: "Marketing", icon: Target },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "ai_preferences", label: "AI Preferences", icon: BrainCircuit },
];

function pct(n: number) { return `${Math.round(n * 100)}%`; }

function relTime(iso: string | null): string {
  if (!iso) return "Never";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

function scrollTo(id: SectionId) {
  const el = document.getElementById(`section-${id}`);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.classList.add("ring-2", "ring-[color:var(--accent)]/30", "rounded-2xl");
  setTimeout(() => el.classList.remove("ring-2", "ring-[color:var(--accent)]/30", "rounded-2xl"), 1600);
}

export function SettingsShell() {
  const fetchProfile = useServerFn(getBusinessProfile);
  const refreshFn = useServerFn(refreshRecommendations);
  const { data, isLoading } = useQuery({
    queryKey: ["businessProfile"],
    queryFn: () => fetchProfile(),
  });
  const [active, setActive] = useState<SectionId>("business");
  const [refreshing, setRefreshing] = useState(false);

  const recs = useMemo(
    () => (data?.business ? buildSmartRecommendations(data.business as Record<string, unknown>) : []),
    [data?.business],
  );

  if (isLoading || !data) {
    return (
      <AppShell>
        <PageHeader title="Settings" />
        <div className="text-foreground-muted text-sm">Loading your business profile…</div>
      </AppShell>
    );
  }

  const { business, completion, lastAuditAt, lastRefreshAt, profileUpdatedAt } = data;
  const aiKnowledge = Math.round(completion.overall * 100);

  const profileChangedAfterRefresh =
    profileUpdatedAt && lastRefreshAt
      ? new Date(profileUpdatedAt).getTime() > new Date(lastRefreshAt).getTime() + 5000
      : !!profileUpdatedAt && !lastRefreshAt;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshFn();
      toast.success("Recommendations refreshed");
    } catch (e: any) {
      toast.error(e?.message ?? "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  };

  const go = (id: SectionId) => {
    setActive(id);
    setTimeout(() => scrollTo(id), 50);
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Profile"
        title="What Kaira knows about you."
        description="Every recommendation is grounded in the details below. Keep this fresh to keep the work sharp."
      />

      {/* AI knowledge — single headline KPI; recency stats fold in */}
      <div className="mb-8 rounded-2xl border border-border bg-[color:var(--surface-soft)]/40 p-5">
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-foreground-muted mb-1.5">AI knowledge score</div>
            <div className="font-display text-[36px] text-foreground tabular-nums tracking-[-0.02em] leading-none">{aiKnowledge}<span className="text-foreground-muted text-[16px] ml-1">/100</span></div>
            <p className="text-[13px] text-foreground-muted mt-2 max-w-[42ch]">
              {aiKnowledge >= 80
                ? "Kaira has enough to plan most things."
                : aiKnowledge >= 50
                ? "Good baseline. Fill the gaps below for sharper recommendations."
                : "More context here gives Kaira a lot more to work with."}
            </p>
          </div>
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="ml-auto h-9 px-4 rounded-lg bg-[color:var(--accent)] text-[color:var(--accent-foreground)] text-sm font-medium hover:bg-[color:var(--accent-hover)] disabled:opacity-50 inline-flex items-center gap-2"
          >
            {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Refresh recommendations
          </button>
        </div>
        <div className="mt-4">
          <Disclosure label="Show recency stats" hideLabel="Hide recency stats">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
              <KpiCard label="Profile completion" value={pct(completion.overall)} accent />
              <KpiCard label="Profile updated" value={relTime(profileUpdatedAt)} />
              <KpiCard label="Last audit" value={relTime(lastAuditAt)} />
              <KpiCard label="Last refresh" value={relTime(lastRefreshAt)} />
            </div>
          </Disclosure>
        </div>
      </div>

      {/* Refresh banner */}
      {profileChangedAfterRefresh && (
        <div className="mb-8 rounded-xl border border-border bg-[color:var(--surface-soft)]/40 px-5 py-4 flex items-center gap-4 motion-rise">
          <Sparkles className="h-4 w-4 text-[color:var(--accent)] shrink-0" />
          <div className="flex-1 text-sm">
            <span className="text-foreground">Your profile has changed.</span>{" "}
            <span className="text-foreground-muted">Future recommendations will use the updated information automatically. Refresh now to apply it to your current strategy.</span>
          </div>
          <button onClick={onRefresh} disabled={refreshing} className="h-9 px-4 rounded-lg bg-[color:var(--accent)] text-[color:var(--accent-foreground)] text-sm font-medium hover:bg-[color:var(--accent-hover)] disabled:opacity-50 inline-flex items-center gap-2">
            {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Refresh recommendations
          </button>
        </div>
      )}

      {/* Smart recommendations rail */}
      {recs.length > 0 && (
        <div className="mb-12">
          <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted mb-3">Smart suggestions</div>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
            {recs.map((r) => (
              <button key={r.id} onClick={() => go(r.section)} className="shrink-0 w-[280px] text-left rounded-2xl border border-border bg-background hover:border-[color:var(--accent)]/40 hover:shadow-sm p-4 transition-all">
                <div className="text-sm font-medium text-foreground">{r.title}</div>
                <p className="text-xs text-foreground-muted leading-relaxed mt-1.5">{r.reason}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs text-[color:var(--accent)] font-medium">{r.actionLabel} <ArrowRight className="h-3 w-3" /></span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Two-column: nav + content */}
      <div className="flex flex-col lg:flex-row gap-10">
        <aside className="lg:w-56 shrink-0">
          <nav className="lg:sticky lg:top-20 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
            {SECTIONS.map(({ id, label, icon: Icon }) => {
              const score = completion.perSection[id] ?? 0;
              const isActive = active === id;
              return (
                <button
                  key={id}
                  onClick={() => go(id)}
                  className={`flex items-center gap-3 h-10 px-3 rounded-lg text-sm transition-colors shrink-0 ${
                    isActive ? "bg-[color:var(--surface-soft)] text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 opacity-70" strokeWidth={1.75} />
                  <span className="flex-1 text-left">{label}</span>
                  <span className="text-[10px] tabular-nums text-foreground-muted">{Math.round(score * 100)}%</span>
                </button>
              );
            })}
          </nav>
          <div className="hidden lg:block mt-6 text-[10px] uppercase tracking-[0.18em] text-foreground-muted/70">
            Section weighting:{" "}
            {(Object.keys(SECTION_WEIGHTS) as SectionId[])
              .map((k) => `${k.replace("_", " ")} ${Math.round(SECTION_WEIGHTS[k] * 100)}%`)
              .join(" · ")}
          </div>
        </aside>

        <div className="flex-1 min-w-0 space-y-16">
          <BusinessSection business={business} />
          <BrandSection business={business} />
          <AudienceSection business={business} />
          <ProductsSection business={business} />
          <CompetitorsSection business={business} />
          <MarketingSection business={business} />
          <IntegrationsSection business={business} />
          <AiPreferencesSection business={business} />
        </div>
      </div>
    </AppShell>
  );
}

function KpiCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border border-border p-4 ${accent ? "bg-[color:var(--surface-soft)]/40" : "bg-background"}`}>
      <div className="text-[10px] uppercase tracking-[0.2em] text-foreground-muted mb-1.5">{label}</div>
      <div className="font-display text-xl text-foreground tabular-nums tracking-[-0.02em]">{value}</div>
    </div>
  );
}