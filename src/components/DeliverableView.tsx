import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/lib/markdown";
import { updateResourceContent, deleteResource, generateResource } from "@/lib/app.functions";
import { toast } from "sonner";
import { Pencil, Copy, Download, RefreshCcw, Check, X, Store } from "lucide-react";

type Resource = { id: string; title: string | null; content: string; type: string; task_id: string | null; kit_mode?: string | null };

export function DeliverableView({
  resource,
  taskId,
  onReplaced,
  onUpdated,
}: {
  resource: Resource;
  taskId: string;
  onReplaced: (next: Resource) => void;
  onUpdated: (next: Resource) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(resource.content);

  const updateFn = useServerFn(updateResourceContent);
  const deleteFn = useServerFn(deleteResource);
  const genFn = useServerFn(generateResource);

  const save = useMutation({
    mutationFn: () => updateFn({ data: { resourceId: resource.id, content: draft } }),
    onSuccess: () => {
      onUpdated({ ...resource, content: draft });
      setEditing(false);
      toast.success("Saved");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const regen = useMutation({
    mutationFn: async () => {
      await deleteFn({ data: { resourceId: resource.id } });
      return genFn({ data: { taskId } });
    },
    onSuccess: (next) => {
      onReplaced(next as Resource);
      toast.success("Regenerated");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const copy = async () => {
    await navigator.clipboard.writeText(resource.content);
    toast.success("Copied to clipboard");
  };

  const download = () => {
    const blob = new Blob([resource.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug = (resource.title ?? "execution-kit").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    a.download = `${slug || "execution-kit"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <article className="rounded-2xl border border-border bg-card overflow-hidden motion-rise">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-b border-divider bg-[color:var(--surface-alt)]">
        <div className="text-[11px] uppercase tracking-[0.16em] text-foreground-muted mr-auto inline-flex items-center gap-2">
          Execution Kit
          {resource.kit_mode === "template" && (
            <span className="inline-flex items-center text-[10px] tracking-[0.14em] uppercase px-2 py-0.5 rounded bg-[color:var(--warning)]/10 text-[color:var(--warning)] border border-[color:var(--warning)]/30">
              Template · fill placeholders
            </span>
          )}
        </div>
        {editing ? (
          <>
            <Button size="sm" variant="outline" onClick={() => { setDraft(resource.content); setEditing(false); }} className="h-8">
              <X className="mr-1.5 h-3.5 w-3.5" /> Cancel
            </Button>
            <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending} className="h-8 bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)]">
              <Check className="mr-1.5 h-3.5 w-3.5" /> {save.isPending ? "Saving…" : "Save"}
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)} className="h-8">
              <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
            </Button>
            <Button size="sm" variant="ghost" onClick={copy} className="h-8">
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
            </Button>
            <Button size="sm" variant="ghost" onClick={download} className="h-8">
              <Download className="mr-1.5 h-3.5 w-3.5" /> Download
            </Button>
            <Button size="sm" variant="ghost" onClick={() => regen.mutate()} disabled={regen.isPending} className="h-8">
              <RefreshCcw className={`mr-1.5 h-3.5 w-3.5 ${regen.isPending ? "animate-spin" : ""}`} /> {regen.isPending ? "Regenerating…" : "Regenerate"}
            </Button>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-foreground-muted ml-2 px-2 py-1 rounded bg-[color:var(--surface-hover)]">
              <Store className="h-3 w-3" /> Publish · soon
            </span>
          </>
        )}
      </div>

      {/* Body */}
      <div className="p-6 md:p-10">
        {editing ? (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full min-h-[500px] font-mono text-[13px] leading-relaxed text-foreground bg-[color:var(--surface-alt)] border border-border rounded-lg p-4 focus:outline-none focus:border-accent"
          />
        ) : (
          <Markdown source={resource.content} />
        )}
      </div>
    </article>
  );
}