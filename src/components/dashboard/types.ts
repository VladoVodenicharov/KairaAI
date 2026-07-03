import type { ComponentType } from "react";

export type ModuleSize = "hero" | "full" | "half" | "third";

export type ModuleId =
  | "recommendation-freshness"
  | "business-audit"
  | "executive-summary"
  | "weekly-priorities"
  | "recommended-next-step"
  | "strategy-snapshot"
  | "mission-progress"
  | "campaign-performance"
  | "ai-visibility";

export interface DashboardModuleContext {
  businessId: string;
  businessName: string;
}

export interface DashboardModuleProps {
  ctx: DashboardModuleContext;
}

export interface DashboardModule {
  id: ModuleId;
  title: string;
  size: ModuleSize;
  priority: number;
  component: ComponentType<DashboardModuleProps>;
}