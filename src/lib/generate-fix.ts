import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { createMissionFromSeed } from "./planner.functions";

export type GenerateFixSeed = {
  source: { kind: "audit_opportunity" | "ai_priority" | "channel"; key: string };
  title: string;
  description?: string;
  category?: string | null;
  task_kind?: "content" | "implementation" | "research";
  content_format?: string | null;
  channel?: string | null;
  checklist?: string[];
};

export function useGenerateFix() {
  const navigate = useNavigate();
  const fn = useServerFn(createMissionFromSeed);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  async function generate(seed: GenerateFixSeed) {
    const key = `${seed.source.kind}:${seed.source.key}`;
    if (pendingKey) return;
    setPendingKey(key);
    try {
      const res = (await fn({ data: seed })) as { taskId: string; reused?: boolean };
      if (res?.reused) toast.message("Opening your mission");
      else toast.success("Mission ready");
      await navigate({ to: "/tasks/$taskId", params: { taskId: res.taskId } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not start this mission";
      toast.error(msg);
    } finally {
      setPendingKey(null);
    }
  }

  return { generate, pendingKey, isPending: (key: string) => pendingKey === key };
}