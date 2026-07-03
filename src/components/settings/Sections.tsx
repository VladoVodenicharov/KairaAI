/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { updateBusinessSection } from "@/lib/settings.functions";
import {
  INTEGRATIONS,
  uid,
  type Persona,
  type Product,
  type Competitor,
  type QuarterlyGoal,
  type AiPreferences,
  type SectionId,
} from "@/lib/settings.shared";
import { Plus, Trash2, Sparkles, Check } from "lucide-react";
import { toast } from "sonner";

/* ---------------- Building blocks ---------------- */

function SectionShell({
  id, title, description, children, onSave, dirty, saving,
}: {
  id: SectionId; title: string; description?: string;
  children: React.ReactNode; onSave: () => void; dirty: boolean; saving: boolean;
}) {
  return (
    <section id={`section-${id}`} className="scroll-mt-24 motion-fade-in">
      <header className="mb-8 flex items-end justify-between gap-6">
        <div>
          <h2 className="font-display text-[28px] tracking-[-0.02em] text-foreground">{title}</h2>
          {description && <p className="text-sm text-foreground-muted mt-2 max-w-xl leading-relaxed">{description}</p>}
        </div>
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={onSave}
          className="h-9 px-4 rounded-lg bg-[color:var(--accent)] text-[color:var(--accent-foreground)] text-sm font-medium hover:bg-[color:var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2"
        >
          {saving ? "Saving…" : dirty ? "Save changes" : <><Check className="h-3.5 w-3.5" /> Saved</>}
        </button>
      </header>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-[12px] uppercase tracking-[0.16em] text-foreground-muted mb-2">{label}</div>
      {children}
      {hint && <div className="text-xs text-foreground-muted mt-1.5">{hint}</div>}
    </label>
  );
}

const inputCls =
  "w-full h-10 px-3 rounded-lg border border-border bg-[color:var(--surface-alt)] text-sm text-foreground placeholder:text-foreground-muted/70 focus:outline-none focus:border-[color:var(--accent)] focus:bg-background transition-colors";
const textareaCls =
  "w-full min-h-[88px] px-3 py-2 rounded-lg border border-border bg-[color:var(--surface-alt)] text-sm text-foreground placeholder:text-foreground-muted/70 focus:outline-none focus:border-[color:var(--accent)] focus:bg-background transition-colors leading-relaxed";

function ChipInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (!t) return;
    if (value.includes(t)) { setDraft(""); return; }
    onChange([...value, t]);
    setDraft("");
  };
  return (
    <div className="rounded-lg border border-border bg-[color:var(--surface-alt)] p-2 flex flex-wrap gap-1.5 min-h-10">
      {value.map((chip) => (
        <span key={chip} className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-background border border-border text-xs text-foreground">
          {chip}
          <button type="button" onClick={() => onChange(value.filter((c) => c !== chip))} className="text-foreground-muted hover:text-foreground" aria-label={`Remove ${chip}`}>
            <Trash2 className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
          if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
        placeholder={placeholder ?? "Type and press Enter"}
        className="flex-1 min-w-[160px] h-7 px-1 bg-transparent text-sm text-foreground placeholder:text-foreground-muted/70 focus:outline-none"
      />
    </div>
  );
}

/* ---------------- Hook ---------------- */

function useSectionForm<T>(initial: T, section: SectionId, onSaved?: () => void) {
  const [state, setState] = useState<T>(initial);
  const [pristine, setPristine] = useState<T>(initial);
  const qc = useQueryClient();
  const fn = useServerFn(updateBusinessSection);
  const m = useMutation({
    mutationFn: (patch: Record<string, unknown>) => fn({ data: { section, patch } }),
    onSuccess: () => {
      toast.success("Saved");
      setPristine(state);
      qc.invalidateQueries({ queryKey: ["businessProfile"] });
      qc.invalidateQueries({ queryKey: ["currentBusiness"] });
      qc.invalidateQueries({ queryKey: ["recFreshness"] });
      onSaved?.();
    },
    onError: (e: any) => toast.error(e?.message ?? "Save failed"),
  });
  const dirty = JSON.stringify(state) !== JSON.stringify(pristine);
  const save = () => m.mutate(state as unknown as Record<string, unknown>);
  return { state, setState, dirty, save, saving: m.isPending };
}

/* ---------------- Business ---------------- */

export function BusinessSection({ business }: { business: any }) {
  const form = useSectionForm(
    {
      name: business.name ?? "",
      website: business.website ?? "",
      industry: business.industry ?? "",
      business_stage: business.business_stage ?? "",
      company_size: business.company_size ?? "",
      country: business.country ?? "",
      time_zone: business.time_zone ?? "",
      primary_language: business.primary_language ?? "",
    },
    "business",
  );
  const { state, setState, dirty, save, saving } = form;
  const set = (k: keyof typeof state) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setState({ ...state, [k]: e.target.value });
  return (
    <SectionShell id="business" title="Business" description="Core facts Kaira uses in every recommendation." onSave={save} dirty={dirty} saving={saving}>
      <div className="grid md:grid-cols-2 gap-5">
        <Field label="Business name"><input className={inputCls} value={state.name} onChange={set("name")} /></Field>
        <Field label="Website"><input className={inputCls} value={state.website} onChange={set("website")} placeholder="https://" /></Field>
        <Field label="Industry"><input className={inputCls} value={state.industry} onChange={set("industry")} placeholder="e.g. Skincare" /></Field>
        <Field label="Business stage">
          <select className={inputCls} value={state.business_stage} onChange={set("business_stage")}>
            <option value="">Select…</option>
            {["Idea", "Pre-launch", "Early traction", "Growing", "Scaling", "Mature"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Company size">
          <select className={inputCls} value={state.company_size} onChange={set("company_size")}>
            <option value="">Select…</option>
            {["Solo", "2–10", "11–50", "51–200", "200+"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Country"><input className={inputCls} value={state.country} onChange={set("country")} /></Field>
        <Field label="Time zone"><input className={inputCls} value={state.time_zone} onChange={set("time_zone")} placeholder="Europe/Amsterdam" /></Field>
        <Field label="Primary language"><input className={inputCls} value={state.primary_language} onChange={set("primary_language")} placeholder="English" /></Field>
      </div>
    </SectionShell>
  );
}

/* ---------------- Brand ---------------- */

export function BrandSection({ business }: { business: any }) {
  const { state, setState, dirty, save, saving } = useSectionForm(
    {
      brand_mission: business.brand_mission ?? "",
      brand_vision: business.brand_vision ?? "",
      brand_values: (business.brand_values ?? []) as string[],
      brand_personality: (business.brand_personality ?? []) as string[],
      tone_of_voice: business.tone_of_voice ?? "",
      communication_style: business.communication_style ?? "",
      brand_positioning: business.brand_positioning ?? "",
    },
    "brand",
  );
  return (
    <SectionShell id="brand" title="Brand" description="Mission, voice, and personality — the soul of every deliverable." onSave={save} dirty={dirty} saving={saving}>
      <div className="grid md:grid-cols-2 gap-5">
        <Field label="Mission"><textarea className={textareaCls} value={state.brand_mission} onChange={(e) => setState({ ...state, brand_mission: e.target.value })} placeholder="What you do, for whom, and why it matters." /></Field>
        <Field label="Vision"><textarea className={textareaCls} value={state.brand_vision} onChange={(e) => setState({ ...state, brand_vision: e.target.value })} placeholder="The world you're building toward." /></Field>
        <Field label="Positioning"><textarea className={textareaCls} value={state.brand_positioning} onChange={(e) => setState({ ...state, brand_positioning: e.target.value })} placeholder="How you stand apart in your category." /></Field>
        <Field label="Tone of voice"><input className={inputCls} value={state.tone_of_voice} onChange={(e) => setState({ ...state, tone_of_voice: e.target.value })} placeholder="Warm, direct, considered" /></Field>
        <Field label="Brand values"><ChipInput value={state.brand_values} onChange={(v) => setState({ ...state, brand_values: v })} placeholder="Add a value" /></Field>
        <Field label="Brand personality"><ChipInput value={state.brand_personality} onChange={(v) => setState({ ...state, brand_personality: v })} placeholder="Add a trait" /></Field>
        <Field label="Communication style"><input className={inputCls} value={state.communication_style} onChange={(e) => setState({ ...state, communication_style: e.target.value })} placeholder="Editorial, casual, technical…" /></Field>
      </div>

      <div className="rounded-2xl border border-border bg-[color:var(--surface-soft)]/30 p-6">
        <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted mb-2 inline-flex items-center gap-2"><Sparkles className="h-3 w-3" /> Voice preview</div>
        <p className="font-display text-lg leading-relaxed text-foreground">
          {previewVoice({
            tone: state.tone_of_voice,
            style: state.communication_style,
            values: state.brand_values,
          })}
        </p>
      </div>

      <div className="text-xs text-foreground-muted">Brand colours and logo upload — <span className="text-foreground">coming soon</span>.</div>
    </SectionShell>
  );
}

function previewVoice({ tone, style, values }: { tone: string; style: string; values: string[] }) {
  const t = tone?.trim() || "considered";
  const s = style?.trim() || "editorial";
  const v = values.slice(0, 2).join(" and ") || "craft";
  return `Every line Kaira writes will sound ${t}, in a ${s} register, and quietly champions ${v}.`;
}

/* ---------------- Audience ---------------- */

export function AudienceSection({ business }: { business: any }) {
  const { state, setState, dirty, save, saving } = useSectionForm(
    {
      target_audience: business.target_audience ?? "",
      audience_personas: (business.audience_personas ?? []) as Persona[],
    },
    "audience",
  );
  const addPersona = (kind: "primary" | "secondary") =>
    setState({
      ...state,
      audience_personas: [
        ...state.audience_personas,
        { id: uid("persona"), label: kind === "primary" ? "Primary persona" : "Secondary persona", kind, demographics: "", interests: [], pain_points: [], motivations: [], goals: [], channels: [] },
      ],
    });
  const update = (id: string, patch: Partial<Persona>) =>
    setState({ ...state, audience_personas: state.audience_personas.map((p) => p.id === id ? { ...p, ...patch } : p) });
  const remove = (id: string) =>
    setState({ ...state, audience_personas: state.audience_personas.filter((p) => p.id !== id) });

  return (
    <SectionShell id="audience" title="Audience" description="Personas tune Kaira to the right reader." onSave={save} dirty={dirty} saving={saving}>
      <Field label="Audience summary">
        <textarea className={textareaCls} value={state.target_audience} onChange={(e) => setState({ ...state, target_audience: e.target.value })} placeholder="A one-paragraph picture of who you serve." />
      </Field>

      <div className="grid md:grid-cols-2 gap-4">
        {state.audience_personas.map((p) => (
          <article key={p.id} className="rounded-2xl border border-border bg-background p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <input className={inputCls} value={p.label} onChange={(e) => update(p.id, { label: e.target.value })} />
                <div className="mt-2 inline-flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted">Type</span>
                  <select className="h-7 px-2 rounded-md border border-border bg-background text-xs" value={p.kind} onChange={(e) => update(p.id, { kind: e.target.value as Persona["kind"] })}>
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                  </select>
                </div>
              </div>
              <button type="button" onClick={() => remove(p.id)} className="h-8 w-8 inline-flex items-center justify-center rounded-md text-foreground-muted hover:bg-secondary hover:text-foreground" aria-label="Remove persona">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <Field label="Demographics"><textarea className={textareaCls} value={p.demographics ?? ""} onChange={(e) => update(p.id, { demographics: e.target.value })} placeholder="Age, location, role, income…" /></Field>
            <Field label="Interests"><ChipInput value={p.interests} onChange={(v) => update(p.id, { interests: v })} /></Field>
            <Field label="Pain points"><ChipInput value={p.pain_points} onChange={(v) => update(p.id, { pain_points: v })} /></Field>
            <Field label="Buying motivations"><ChipInput value={p.motivations} onChange={(v) => update(p.id, { motivations: v })} /></Field>
            <Field label="Customer goals"><ChipInput value={p.goals} onChange={(v) => update(p.id, { goals: v })} /></Field>
            <Field label="Preferred channels"><ChipInput value={p.channels} onChange={(v) => update(p.id, { channels: v })} /></Field>
          </article>
        ))}

        <button type="button" onClick={() => addPersona(state.audience_personas.length === 0 ? "primary" : "secondary")} className="rounded-2xl border border-dashed border-border bg-[color:var(--surface-alt)]/40 hover:bg-[color:var(--surface-alt)] p-6 text-sm text-foreground-muted hover:text-foreground transition-colors inline-flex items-center justify-center gap-2 min-h-[120px]">
          <Plus className="h-4 w-4" /> Add persona
        </button>
      </div>
    </SectionShell>
  );
}

/* ---------------- Products ---------------- */

export function ProductsSection({ business }: { business: any }) {
  const { state, setState, dirty, save, saving } = useSectionForm(
    {
      products_services: business.products_services ?? "",
      products: (business.products ?? []) as Product[],
    },
    "products",
  );
  const add = () => setState({ ...state, products: [...state.products, { id: uid("prod"), name: "", kind: "product", differentiators: [] }] });
  const update = (id: string, patch: Partial<Product>) =>
    setState({ ...state, products: state.products.map((p) => p.id === id ? { ...p, ...patch } : p) });
  const remove = (id: string) => setState({ ...state, products: state.products.filter((p) => p.id !== id) });

  return (
    <SectionShell id="products" title="Products & Services" description="What you sell, and what makes each one different." onSave={save} dirty={dirty} saving={saving}>
      <Field label="Summary"><textarea className={textareaCls} value={state.products_services} onChange={(e) => setState({ ...state, products_services: e.target.value })} placeholder="High-level summary of your catalogue." /></Field>

      <div className="grid md:grid-cols-2 gap-4">
        {state.products.map((p) => (
          <article key={p.id} className="rounded-2xl border border-border bg-background p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <input className={inputCls} placeholder="Name" value={p.name} onChange={(e) => update(p.id, { name: e.target.value })} />
              <button type="button" onClick={() => remove(p.id)} className="h-8 w-8 inline-flex items-center justify-center rounded-md text-foreground-muted hover:bg-secondary hover:text-foreground" aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select className={inputCls} value={p.kind} onChange={(e) => update(p.id, { kind: e.target.value as Product["kind"] })}>
                <option value="product">Product</option>
                <option value="service">Service</option>
              </select>
              <select className={inputCls} value={p.pricing_level ?? ""} onChange={(e) => update(p.id, { pricing_level: (e.target.value || undefined) as Product["pricing_level"] })}>
                <option value="">Pricing level…</option>
                {(["budget", "mid", "premium", "luxury"] as const).map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <Field label="Category"><input className={inputCls} value={p.category ?? ""} onChange={(e) => update(p.id, { category: e.target.value })} /></Field>
            <Field label="Unique selling proposition"><textarea className={textareaCls} value={p.usp ?? ""} onChange={(e) => update(p.id, { usp: e.target.value })} /></Field>
            <Field label="Key differentiators"><ChipInput value={p.differentiators} onChange={(v) => update(p.id, { differentiators: v })} /></Field>
          </article>
        ))}
        <button type="button" onClick={add} className="rounded-2xl border border-dashed border-border bg-[color:var(--surface-alt)]/40 hover:bg-[color:var(--surface-alt)] p-6 text-sm text-foreground-muted hover:text-foreground inline-flex items-center justify-center gap-2 min-h-[120px]">
          <Plus className="h-4 w-4" /> Add product or service
        </button>
      </div>
    </SectionShell>
  );
}

/* ---------------- Competitors ---------------- */

export function CompetitorsSection({ business }: { business: any }) {
  const { state, setState, dirty, save, saving } = useSectionForm(
    { competitor_profiles: (business.competitor_profiles ?? []) as Competitor[] },
    "competitors",
  );
  const add = () => setState({ ...state, competitor_profiles: [...state.competitor_profiles, { id: uid("comp"), name: "", strengths: [], weaknesses: [] }] });
  const update = (id: string, patch: Partial<Competitor>) =>
    setState({ ...state, competitor_profiles: state.competitor_profiles.map((c) => c.id === id ? { ...c, ...patch } : c) });
  const remove = (id: string) => setState({ ...state, competitor_profiles: state.competitor_profiles.filter((c) => c.id !== id) });

  return (
    <SectionShell id="competitors" title="Competitors" description="Who you're up against — fuel for future competitive analysis." onSave={save} dirty={dirty} saving={saving}>
      <div className="grid md:grid-cols-2 gap-4">
        {state.competitor_profiles.map((c) => (
          <article key={c.id} className="rounded-2xl border border-border bg-background p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-2">
                <input className={inputCls} placeholder="Competitor name" value={c.name} onChange={(e) => update(c.id, { name: e.target.value })} />
                <input className={inputCls} placeholder="https://" value={c.website ?? ""} onChange={(e) => update(c.id, { website: e.target.value })} />
              </div>
              <button type="button" onClick={() => remove(c.id)} className="h-8 w-8 inline-flex items-center justify-center rounded-md text-foreground-muted hover:bg-secondary hover:text-foreground" aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <Field label="Notes"><textarea className={textareaCls} value={c.notes ?? ""} onChange={(e) => update(c.id, { notes: e.target.value })} /></Field>
            <Field label="Strengths"><ChipInput value={c.strengths} onChange={(v) => update(c.id, { strengths: v })} /></Field>
            <Field label="Weaknesses"><ChipInput value={c.weaknesses} onChange={(v) => update(c.id, { weaknesses: v })} /></Field>
          </article>
        ))}
        <button type="button" onClick={add} className="rounded-2xl border border-dashed border-border bg-[color:var(--surface-alt)]/40 hover:bg-[color:var(--surface-alt)] p-6 text-sm text-foreground-muted hover:text-foreground inline-flex items-center justify-center gap-2 min-h-[120px]">
          <Plus className="h-4 w-4" /> Add competitor
        </button>
      </div>
    </SectionShell>
  );
}

/* ---------------- Marketing ---------------- */

export function MarketingSection({ business }: { business: any }) {
  const { state, setState, dirty, save, saving } = useSectionForm(
    {
      objectives: (business.objectives ?? []) as string[],
      quarterly_goals: (business.quarterly_goals ?? []) as QuarterlyGoal[],
      budget: business.budget ?? "",
      acquisition_channels: (business.acquisition_channels ?? business.channels ?? []) as string[],
      priority_markets: (business.priority_markets ?? []) as string[],
      growth_stage: business.growth_stage ?? "",
    },
    "marketing",
  );
  const addGoal = () => setState({ ...state, quarterly_goals: [...state.quarterly_goals, { id: uid("g"), quarter: "Q1", goal: "" }] });
  const updateGoal = (id: string, patch: Partial<QuarterlyGoal>) =>
    setState({ ...state, quarterly_goals: state.quarterly_goals.map((g) => g.id === id ? { ...g, ...patch } : g) });
  const removeGoal = (id: string) => setState({ ...state, quarterly_goals: state.quarterly_goals.filter((g) => g.id !== id) });

  return (
    <SectionShell id="marketing" title="Marketing" description="Objectives, budget, and channels Kaira should prioritise." onSave={save} dirty={dirty} saving={saving}>
      <div className="grid md:grid-cols-3 gap-4">
        <KpiBlock label="Monthly budget" value={state.budget || "—"} />
        <KpiBlock label="Growth stage" value={state.growth_stage || "—"} />
        <KpiBlock label="Active channels" value={String(state.acquisition_channels.length)} />
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <Field label="Monthly budget"><input className={inputCls} value={state.budget} onChange={(e) => setState({ ...state, budget: e.target.value })} placeholder="$ / €" /></Field>
        <Field label="Growth stage">
          <select className={inputCls} value={state.growth_stage} onChange={(e) => setState({ ...state, growth_stage: e.target.value })}>
            <option value="">Select…</option>
            {["Awareness", "Acquisition", "Activation", "Retention", "Referral", "Revenue"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Business objectives"><ChipInput value={state.objectives} onChange={(v) => setState({ ...state, objectives: v })} placeholder="Add an objective" /></Field>
        <Field label="Preferred acquisition channels"><ChipInput value={state.acquisition_channels} onChange={(v) => setState({ ...state, acquisition_channels: v })} placeholder="SEO, email, paid social…" /></Field>
        <Field label="Priority markets"><ChipInput value={state.priority_markets} onChange={(v) => setState({ ...state, priority_markets: v })} placeholder="Country / region" /></Field>
      </div>

      <div>
        <div className="text-[12px] uppercase tracking-[0.16em] text-foreground-muted mb-3">Quarterly goals</div>
        <div className="space-y-2">
          {state.quarterly_goals.map((g) => (
            <div key={g.id} className="flex items-center gap-2">
              <select className="h-10 w-24 px-2 rounded-lg border border-border bg-[color:var(--surface-alt)] text-sm" value={g.quarter} onChange={(e) => updateGoal(g.id, { quarter: e.target.value })}>
                {["Q1", "Q2", "Q3", "Q4"].map((q) => <option key={q}>{q}</option>)}
              </select>
              <input className={inputCls} placeholder="Goal" value={g.goal} onChange={(e) => updateGoal(g.id, { goal: e.target.value })} />
              <button type="button" onClick={() => removeGoal(g.id)} className="h-9 w-9 inline-flex items-center justify-center rounded-md text-foreground-muted hover:bg-secondary hover:text-foreground" aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={addGoal} className="text-sm text-foreground-muted hover:text-foreground inline-flex items-center gap-1.5"><Plus className="h-3.5 w-3.5" /> Add quarterly goal</button>
        </div>
      </div>
    </SectionShell>
  );
}

function KpiBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background p-5">
      <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted mb-2">{label}</div>
      <div className="font-display text-2xl text-foreground tracking-[-0.02em]">{value}</div>
    </div>
  );
}

/* ---------------- Integrations ---------------- */

export function IntegrationsSection({ business }: { business: any }) {
  const integrations = (business.integrations ?? {}) as Record<string, { status: string }>;
  return (
    <section id="section-integrations" className="scroll-mt-24 motion-fade-in">
      <header className="mb-8">
        <h2 className="font-display text-[28px] tracking-[-0.02em] text-foreground">Integrations</h2>
        <p className="text-sm text-foreground-muted mt-2 max-w-xl leading-relaxed">Connect data sources so Kaira can ground its recommendations in real performance.</p>
      </header>
      <div className="grid md:grid-cols-2 gap-4">
        {INTEGRATIONS.map((i) => {
          const connected = integrations[i.id]?.status === "connected";
          return (
            <article key={i.id} className="rounded-2xl border border-border bg-background p-5 flex items-start gap-4">
              <div className="h-10 w-10 rounded-lg bg-[color:var(--surface-soft)] inline-flex items-center justify-center text-[color:var(--accent)] font-display text-lg">
                {i.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-foreground">{i.name}</h3>
                  <span className={`text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 rounded ${connected ? "bg-[color:var(--accent-soft)] text-[color:var(--accent)]" : "bg-secondary text-foreground-muted"}`}>
                    {connected ? "Connected" : "Not connected"}
                  </span>
                </div>
                <p className="text-xs text-foreground-muted mt-1.5 leading-relaxed">{i.description}</p>
                <button type="button" disabled className="mt-3 h-8 px-3 rounded-md border border-border text-xs text-foreground-muted cursor-not-allowed">
                  Connect · Coming soon
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- AI Preferences ---------------- */

export function AiPreferencesSection({ business }: { business: any }) {
  const initial: AiPreferences = (business.ai_preferences ?? {}) as AiPreferences;
  const { state, setState, dirty, save, saving } = useSectionForm(
    { ai_preferences: {
      writing_style: initial.writing_style ?? "editorial",
      output_length: initial.output_length ?? "balanced",
      creativity: initial.creativity ?? 3,
      english_variant: initial.english_variant ?? "US",
      default_formats: initial.default_formats ?? [],
    } as AiPreferences },
    "ai_preferences",
  );
  const p = state.ai_preferences;
  const setP = (patch: Partial<AiPreferences>) => setState({ ai_preferences: { ...p, ...patch } });

  return (
    <SectionShell id="ai_preferences" title="AI Preferences" description="Shape how Kaira writes and recommends." onSave={save} dirty={dirty} saving={saving}>
      <div className="grid md:grid-cols-2 gap-5">
        <Field label="Preferred writing style">
          <select className={inputCls} value={p.writing_style} onChange={(e) => setP({ writing_style: e.target.value as AiPreferences["writing_style"] })}>
            {["professional", "conversational", "playful", "authoritative", "editorial"].map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Output length">
          <select className={inputCls} value={p.output_length} onChange={(e) => setP({ output_length: e.target.value as AiPreferences["output_length"] })}>
            {["concise", "balanced", "detailed"].map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Field>
        <Field label={`Creativity · ${p.creativity}/5`} hint="Lower is more on-brand; higher is more inventive.">
          <input type="range" min={1} max={5} step={1} value={p.creativity ?? 3} onChange={(e) => setP({ creativity: Number(e.target.value) })} className="w-full" />
        </Field>
        <Field label="English variant">
          <select className={inputCls} value={p.english_variant} onChange={(e) => setP({ english_variant: e.target.value as AiPreferences["english_variant"] })}>
            {["US", "UK", "AU", "CA"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Default content formats"><ChipInput value={p.default_formats ?? []} onChange={(v) => setP({ default_formats: v })} placeholder="Blog, email, landing page…" /></Field>
      </div>
      <p className="text-xs text-foreground-muted leading-relaxed max-w-xl">
        These preferences become defaults across Execution Kits and recommendation summaries. You can still override them per mission.
      </p>
    </SectionShell>
  );
}