import { SafeSection } from "@/components/RouteBoundary";
import { ADVANCED_DASHBOARD_MODULES, DASHBOARD_MODULES } from "./registry";
import type { DashboardModuleContext, ModuleSize } from "./types";
import { Disclosure } from "@/components/ui-ext";

const COL_CLASS: Record<ModuleSize, string> = {
  hero: "col-span-12",
  full: "col-span-12",
  half: "col-span-12 md:col-span-6",
  third: "col-span-12 sm:col-span-6 lg:col-span-4",
};

/**
 * Responsive 12-column grid that renders every registered dashboard
 * module wrapped in an isolated SafeSection. Modules are sorted by
 * `priority` so the registry stays the single source of truth.
 */
export function DashboardGrid({ ctx }: { ctx: DashboardModuleContext }) {
  const ordered = [...DASHBOARD_MODULES].sort((a, b) => a.priority - b.priority);
  const advanced = [...ADVANCED_DASHBOARD_MODULES].sort((a, b) => a.priority - b.priority);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-12 gap-4 md:gap-5">
        {ordered.map((mod) => {
          const Module = mod.component;
          return (
            <div key={mod.id} className={`${COL_CLASS[mod.size]} min-w-0`}>
              <SafeSection label={mod.title}>
                <Module ctx={ctx} />
              </SafeSection>
            </div>
          );
        })}
      </div>
      {advanced.length > 0 && (
        <Disclosure label="Show all metrics" hideLabel="Hide all metrics" align="end">
          <div className="grid grid-cols-12 gap-4 md:gap-5">
            {advanced.map((mod) => {
              const Module = mod.component;
              return (
                <div key={mod.id} className={`${COL_CLASS[mod.size]} min-w-0`}>
                  <SafeSection label={mod.title}>
                    <Module ctx={ctx} />
                  </SafeSection>
                </div>
              );
            })}
          </div>
        </Disclosure>
      )}
    </div>
  );
}