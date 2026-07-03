import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeliverableGenerator } from "@/components/DeliverableGenerator";
import { DeliverableView } from "@/components/DeliverableView";
import { generateResource } from "@/lib/app.functions";
import { toast } from "sonner";

type Resource = { id: string; title: string | null; content: string; type: string; task_id: string | null; kit_mode?: string | null };

export function ContentWorkspace({
  taskId,
  initialDeliverables,
}: {
  taskId: string;
  initialDeliverables: Resource[];
}) {
  const [deliverables, setDeliverables] = useState<Resource[]>(initialDeliverables);
  const qc = useQueryClient();
  const genFn = useServerFn(generateResource);

  const generate = useMutation({
    mutationFn: () => genFn({ data: { taskId } }),
    onSuccess: (r) => {
      setDeliverables((prev) => [r as Resource, ...prev]);
      toast.success("Execution Kit ready");
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const current = deliverables[0] ?? null;

  return (
    <section className="max-w-4xl">
      {!current && !generate.isPending && (
        <div className="mb-6">
          <Button
            onClick={() => generate.mutate()}
            className="bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)] h-11 px-6"
          >
            <Sparkles className="mr-2 h-4 w-4" /> Generate Execution Kit
          </Button>
        </div>
      )}
      {generate.isPending ? (
        <DeliverableGenerator done={false} kind="content" />
      ) : current ? (
        <DeliverableView
          resource={current}
          taskId={taskId}
          onReplaced={(next) => setDeliverables((prev) => [next, ...prev.slice(1)])}
          onUpdated={(next) => setDeliverables((prev) => prev.map((r) => (r.id === next.id ? next : r)))}
        />
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-[color:var(--surface-alt)] p-10 text-center">
          <Sparkles className="mx-auto h-5 w-5 text-accent mb-3" />
          <h4 className="font-display text-[18px] mb-1">Generate the Execution Kit for this mission</h4>
          <p className="text-sm text-foreground-muted max-w-md mx-auto">
            Kaira identifies what this mission is actually producing — a video kit, outreach sequence, technical guide, research brief, or publish-ready copy — and generates everything you need to execute it.
          </p>
        </div>
      )}
    </section>
  );
}