/**
 * Single source of truth for user-facing vocabulary.
 *
 * Internal types, column names, and AI prompts keep their original
 * marketing terminology. The UI imports labels from here so we can
 * present plain business language without touching the data model.
 *
 * Sprint 1 — Simplification & Guided Journey, Phase 1.
 */

export const NAV_LABELS = {
  home: "Today",
  strategy: "Growth Plan",
  campaigns: "Campaigns",
  tasks: "Missions",
  aiVisibility: "Brand in AI Search",
  settings: "Business Profile",
} as const;

export const TERMS = {
  pillar: "Focus area",
  pillars: "Focus areas",
  initiative: "Project",
  initiatives: "Projects",
  objective: "Goal",
  objectives: "Goals",
  mission: "Task",
  missions: "Tasks",
  executionKit: "Content",
  deliverable: "Content",
  channelStrategy: "Where we'll show up",
  authority: "Reputation",
  geo: "Visibility",
  seo: "Visibility",
  aiSearch: "AI search visibility",
  maturity: "Readiness",
  reassess: "Refresh plan",
  regenerate: "Refresh",
} as const;

export type JourneyStep =
  | "profile_incomplete"
  | "audit_missing"
  | "plan_missing"
  | "today_action"
  | "generate"
  | "review";

export const JOURNEY_ORDER: JourneyStep[] = [
  "profile_incomplete",
  "audit_missing",
  "plan_missing",
  "today_action",
  "generate",
  "review",
];

export const JOURNEY_LABELS: Record<JourneyStep, string> = {
  profile_incomplete: "Profile",
  audit_missing: "Audit",
  plan_missing: "Plan",
  today_action: "Today",
  generate: "Generate",
  review: "Review",
};