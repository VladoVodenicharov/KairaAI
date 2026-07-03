import type { DashboardModule } from "./types";
import { BusinessAuditModule } from "./modules/BusinessAuditModule";
import {
  AIVisibilityModule,
  RecommendedNextStepModule,
  WeeklyPrioritiesModule,
} from "./modules/SimpleModules";

/**
 * Default (Essential) dashboard modules. These are the only modules
 * rendered above the fold — every other module lives under
 * `ADVANCED_DASHBOARD_MODULES` and is revealed via the page's
 * "Show all metrics" toggle. Edit either list to evolve the dashboard
 * without touching the page layout itself. Each module is wrapped in
 * a `SafeSection` at the grid level.
 */
export const DASHBOARD_MODULES: DashboardModule[] = [
  { id: "business-audit", title: "How your business is doing", size: "hero", priority: 10, component: BusinessAuditModule },
  { id: "recommended-next-step", title: "Do this next", size: "half", priority: 20, component: RecommendedNextStepModule },
  { id: "ai-visibility", title: "How AI assistants see you", size: "half", priority: 30, component: AIVisibilityModule },
  { id: "weekly-priorities", title: "This week", size: "full", priority: 40, component: WeeklyPrioritiesModule },
];

/**
 * Reference modules — derived stats and secondary surfaces that are
 * useful but not next-action-driving. Hidden by default; revealed via
 * the dashboard's Advanced toggle.
 */
export const ADVANCED_DASHBOARD_MODULES: DashboardModule[] = [];