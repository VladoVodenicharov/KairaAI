/* eslint-disable @typescript-eslint/no-explicit-any */
// Shared advisor types + small helpers usable from server + client.

export type AdvisorImpact = {
  revenue: number;          // 1-5
  traffic: number;
  authority: number;
  leads: number;
  trust: number;
};

export type AdvisorAlternative = {
  title: string;
  why_not: string;          // why the recommended option was chosen over this
};

export type Advisor = {
  why_matters: string;
  why_now: string;
  impact: AdvisorImpact;
  time_to_results: string;  // e.g. "2–4 Weeks"
  effort: "Low" | "Medium" | "High";
  effort_reason: string;
  confidence: number;       // 0-100
  confidence_reason: string;
  alternatives: AdvisorAlternative[];
  skip_cost: string;
  ask_kaira: string;        // long-form CMO explanation
};

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function clampInt(v: unknown, min: number, max: number, fb: number): number {
  const n = typeof v === "number" ? v : Number.parseInt(String(v ?? "").replace(/[^0-9-]/g, ""), 10);
  if (!Number.isFinite(n)) return fb;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function asStr(v: unknown, fb = "") {
  return typeof v === "string" && v.trim() ? v.trim() : fb;
}

function asArr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

export function normalizeAdvisor(raw: unknown, fb?: Partial<Advisor>): Advisor {
  const r = isRecord(raw) ? raw : {};
  const impactRaw = isRecord(r.impact) ? r.impact : {};
  const impact: AdvisorImpact = {
    revenue: clampInt((impactRaw as any).revenue ?? (impactRaw as any).revenue_growth, 1, 5, fb?.impact?.revenue ?? 3),
    traffic: clampInt((impactRaw as any).traffic ?? (impactRaw as any).organic_traffic, 1, 5, fb?.impact?.traffic ?? 3),
    authority: clampInt((impactRaw as any).authority, 1, 5, fb?.impact?.authority ?? 3),
    leads: clampInt((impactRaw as any).leads ?? (impactRaw as any).lead_generation, 1, 5, fb?.impact?.leads ?? 3),
    trust: clampInt((impactRaw as any).trust ?? (impactRaw as any).customer_trust, 1, 5, fb?.impact?.trust ?? 3),
  };
  const eff = String(r.effort ?? "").toLowerCase();
  const effort: Advisor["effort"] = eff.includes("high") ? "High" : eff.includes("low") ? "Low" : "Medium";
  return {
    why_matters: asStr(r.why_matters ?? (r as any).why ?? (r as any).reason, fb?.why_matters ?? ""),
    why_now: asStr(r.why_now ?? (r as any).now ?? (r as any).timing, fb?.why_now ?? ""),
    impact,
    time_to_results: asStr(r.time_to_results ?? (r as any).time ?? (r as any).timeline, fb?.time_to_results ?? "1–3 Months"),
    effort,
    effort_reason: asStr(r.effort_reason ?? (r as any).effort_why, fb?.effort_reason ?? ""),
    confidence: clampInt(r.confidence, 0, 100, fb?.confidence ?? 75),
    confidence_reason: asStr(r.confidence_reason ?? (r as any).confidence_why, fb?.confidence_reason ?? ""),
    alternatives: asArr(r.alternatives).slice(0, 3).map((a) => {
      const ar = isRecord(a) ? a : {};
      return {
        title: asStr((ar as any).title ?? (ar as any).name, ""),
        why_not: asStr((ar as any).why_not ?? (ar as any).reason ?? (ar as any).rationale, ""),
      };
    }).filter((a) => a.title),
    skip_cost: asStr(r.skip_cost ?? (r as any).opportunity_cost ?? (r as any).if_skipped, fb?.skip_cost ?? ""),
    ask_kaira: asStr(r.ask_kaira ?? (r as any).explanation ?? (r as any).reasoning ?? (r as any).detail, fb?.ask_kaira ?? ""),
  };
}

export function fallbackAdvisor(args: {
  title: string;
  business?: { name?: string; industry?: string } | null;
  why?: string;
}): Advisor {
  const biz = args.business?.name ?? "your business";
  const ind = args.business?.industry ?? "your category";
  return {
    why_matters: args.why || `This recommendation directly supports ${biz}'s growth in ${ind} by strengthening the marketing foundation customers and AI assistants rely on.`,
    why_now: "This is the next logical step in the active strategy and unlocks compounding work downstream.",
    impact: { revenue: 3, traffic: 3, authority: 3, leads: 3, trust: 3 },
    time_to_results: "1–3 Months",
    effort: "Medium",
    effort_reason: "Achievable for a small team within a normal working week.",
    confidence: 75,
    confidence_reason: "Confidence reflects alignment with the active strategy and standard ecommerce best practice.",
    alternatives: [],
    skip_cost: "Delaying this work allows competitors to keep accumulating authority and visibility ahead of you.",
    ask_kaira: `As your CMO, I'd prioritise "${args.title}" because it advances the active strategy with a sensible effort-to-impact ratio. The expected return outweighs the cost of waiting.`,
  };
}