/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadActiveBusiness } from "./business.server";
import type { JourneyStep } from "./copy";

export type JourneyState = {
  step: JourneyStep;
  title: string;
  description: string;
  cta: { label: string; to: string; params?: Record<string, string> };
  why?: string;
};

/**
 * Derives the user's current step in the Profile → Audit → Plan →
 * Today → Generate → Review journey from existing data. Pure read —
 * no writes, no AI calls, safe to call from any page.
 */
export const getJourneyState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<JourneyState> => {
    const { supabase, userId } = context;
    const business = await loadActiveBusiness(supabase, userId);

    if (!business) {
      return {
        step: "profile_incomplete",
        title: "Tell us about your business",
        description: "Kaira needs a quick profile before it can plan anything for you.",
        cta: { label: "Start your profile", to: "/onboarding" },
        why: "Your profile feeds every recommendation Kaira makes.",
      };
    }

    // Has audit?
    const { data: audit } = await supabase
      .from("business_audits")
      .select("id")
      .eq("business_id", business.id)
      .eq("status", "ready")
      .order("generated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!audit) {
      return {
        step: "audit_missing",
        title: "Run your first Business Audit",
        description: "Kaira will analyse your business and surface the biggest opportunities.",
        cta: { label: "Run my audit", to: "/" },
        why: "The audit sets the foundation for your growth plan.",
      };
    }

    // Has active plan?
    const { data: strategy } = await supabase
      .from("strategies")
      .select("id")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!strategy) {
      return {
        step: "plan_missing",
        title: "Build your Growth Plan",
        description: "Turn your audit into a focused plan for the next quarter.",
        cta: { label: "Build my plan", to: "/strategy" },
        why: "Your plan is the map Kaira uses to suggest what to do each week.",
      };
    }

    // Pick today's top mission
    const { data: openTasks } = await supabase
      .from("tasks")
      .select("id,title,status,due_date,impact")
      .eq("business_id", business.id)
      .neq("status", "completed")
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5);

    const todays = (openTasks ?? [])[0] as any;
    if (todays) {
      return {
        step: "today_action",
        title: `Today's task: ${todays.title}`,
        description: "Open it and Kaira will walk you through what to do.",
        cta: { label: "Open today's task", to: "/tasks" },
        why: "One small action today compounds into visible results.",
      };
    }

    // Everything done → review
    return {
      step: "review",
      title: "Review your progress",
      description: "All current tasks are done. Check your wins and refresh your plan.",
      cta: { label: "Review progress", to: "/" },
      why: "Regular reviews keep your plan tied to real results.",
    };
  });