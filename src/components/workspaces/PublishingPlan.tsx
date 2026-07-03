import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Calendar, Loader2, RefreshCw, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  generatePublishingPlanFn,
  updatePublishingItemFn,
  deletePublishingItemFn,
  getPlatformCadenceFn,
} from "@/lib/app.functions";

export type PlanItem = {
  id: string;
  campaign_id: string | null;
  task_id: string | null;
  channel: string;
  format: string | null;
  title: string;
  scheduled_for: string | null;
  notes: string | null;
  status: string;
  order: number;
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export function PublishingPlan({
  campaignId,
  initial,
}: {
  campaignId: string | null;
  initial: PlanItem[];
}) {
  const [items, setItems] = useState<PlanItem[]>(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ scheduled_for: string; notes: string }>({ scheduled_for: "", notes: "" });
  const qc = useQueryClient();

  const genFn = useServerFn(generatePublishingPlanFn);
  const updateFn = useServerFn(updatePublishingItemFn);
  const deleteFn = useServerFn(deletePublishingItemFn);
  const cadenceFn = useServerFn(getPlatformCadenceFn);

  const cadenceQuery = useQuery({
    queryKey: ["platform-cadence"],
    queryFn: () => cadenceFn(),
    staleTime: 5 * 60_000,
  });

  const generate = useMutation({
    mutationFn: () => genFn({ data: { campaignId: campaignId! } }),
    onSuccess: (rows) => {
      setItems(rows as PlanItem[]);
      toast.success("Publishing plan ready");
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const update = useMutation({
    mutationFn: (p: { id: string; scheduled_for?: string; notes?: string; status?: "planned" | "published" | "skipped" }) =>
      updateFn({ data: { itemId: p.id, scheduled_for: p.scheduled_for, notes: p.notes, status: p.status } }),
  });

  const removeItem = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { itemId: id } }),
    onSuccess: (_x, id) => setItems((prev) => prev.filter((i) => i.id !== id)),
  });

  const startEdit = (item: PlanItem) => {
    setEditingId(item.id);
    setDraft({ scheduled_for: item.scheduled_for ?? "", notes: item.notes ?? "" });
  };
  const saveEdit = (id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, scheduled_for: draft.scheduled_for || null, notes: draft.notes || null } : i)));
    update.mutate({ id, scheduled_for: draft.scheduled_for || undefined, notes: draft.notes });
    setEditingId(null);
  };
  const setStatus = (id: string, status: "planned" | "published" | "skipped") => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    update.mutate({ id, status });
  };

  if (!campaignId) return null;

  return (
    <section className="mb-10">
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-accent mb-1">Publishing plan</div>
          <h3 className="font-display text-[22px] tracking-[-0.02em]">Intelligent publishing schedule</h3>
          <p className="text-[13px] text-foreground-muted mt-1 max-w-xl">
            Sequenced for compounding reach. Every date is editable.
          </p>
        </div>
        <Button
          size="sm"
          variant={items.length === 0 ? "default" : "outline"}
          onClick={() => generate.mutate()}
          disabled={generate.isPending}
          className={items.length === 0 ? "bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)] h-10 px-5" : "h-9"}
        >
          {generate.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : items.length === 0 ? <Calendar className="h-3.5 w-3.5 mr-1.5" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
          {items.length === 0 ? "Generate plan" : "Regenerate"}
        </Button>
      </div>

      {items.length > 0 ? (
        <ul className="rounded-xl border border-border bg-card divide-y divide-[color:var(--divider)]">
          {items.map((item) => (
            <li key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="w-32 shrink-0">
                {editingId === item.id ? (
                  <Input
                    type="date"
                    value={draft.scheduled_for}
                    onChange={(e) => setDraft((d) => ({ ...d, scheduled_for: e.target.value }))}
                    className="h-8 text-[12px]"
                  />
                ) : (
                  <div>
                    <div className="text-[13px] font-medium text-foreground">{formatDate(item.scheduled_for)}</div>
                    <div className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted mt-0.5">{item.channel}</div>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`text-[14px] ${item.status === "published" ? "text-foreground-muted line-through" : "text-foreground"}`}>
                  {item.title}
                </div>
                {editingId === item.id ? (
                  <Input
                    value={draft.notes}
                    onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
                    placeholder="Notes"
                    className="h-8 text-[12px] mt-2"
                  />
                ) : item.notes ? (
                  <p className="text-[12px] text-foreground-muted mt-1 italic">{item.notes}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {editingId === item.id ? (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="h-8 w-8 p-0"><X className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" onClick={() => saveEdit(item.id)} className="h-8 w-8 p-0 bg-primary text-primary-foreground"><Check className="h-3.5 w-3.5" /></Button>
                  </>
                ) : (
                  <>
                    <select
                      value={item.status}
                      onChange={(e) => setStatus(item.id, e.target.value as "planned" | "published" | "skipped")}
                      className="h-8 text-[12px] rounded-md border border-border bg-[color:var(--surface-alt)] px-2"
                    >
                      <option value="planned">Planned</option>
                      <option value="published">Published</option>
                      <option value="skipped">Skipped</option>
                    </select>
                    <Button size="sm" variant="ghost" onClick={() => startEdit(item)} className="h-8 px-2 text-[12px]">Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => removeItem.mutate(item.id)} className="h-8 w-8 p-0 text-foreground-muted hover:text-[color:var(--danger)]"><X className="h-3.5 w-3.5" /></Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-[color:var(--surface-alt)] p-6 text-sm text-foreground-muted">
          Add suggested missions to your campaign, then generate a publishing schedule that sequences them across channels.
        </div>
      )}

      {/* Cadence */}
      {cadenceQuery.data && cadenceQuery.data.length > 0 && (
        <div className="mt-6 rounded-xl border border-border bg-[color:var(--surface-soft)] p-4">
          <div className="text-[10px] uppercase tracking-[0.18em] text-accent mb-3">Recommended ongoing cadence</div>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
            {(cadenceQuery.data as Array<{ id: string; channel: string; recommended_min: number; recommended_max: number; unit: string }>)
              .filter((c) => (c.recommended_min ?? 0) + (c.recommended_max ?? 0) > 0)
              .map((c) => (
                <li key={c.id} className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="text-foreground">{c.channel}</span>
                  <span className="text-foreground-muted">
                    {c.recommended_min === c.recommended_max ? c.recommended_min : `${c.recommended_min}–${c.recommended_max}`}{" "}
                    {c.unit === "per_month" ? "/ month" : "/ week"}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}
    </section>
  );
}