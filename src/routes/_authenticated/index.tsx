import { createFileRoute, redirect } from "@tanstack/react-router";
import { getDashboard } from "@/lib/app.functions";
import { AppShell } from "@/components/AppShell";
import { WelcomeSpark } from "@/components/WelcomeSpark";
import { RouteError, RoutePending } from "@/components/RouteBoundary";
import { DashboardGrid } from "@/components/dashboard/DashboardGrid";
import { MarketingPage } from "@/components/marketing/MarketingPage";

/**
 * Executive Dashboard — modular workspace. The page itself is intentionally
 * thin: every section is a registered module rendered via `DashboardGrid`.
 * To add, reorder, or replace modules, edit `src/components/dashboard/registry.ts`.
 */
export const Route = createFileRoute("/_authenticated/")({
  loader: async ({ context }) => {
    // Parent gate may pass { user: null } when an unauthenticated visitor
    // hits "/" — skip the protected fetch and let the component render the
    // marketing page in place.
    const user = (context as { user: { id: string } | null }).user;
    if (!user) return { __marketing: true as const };
    const data = await getDashboard();
    if (!data) throw redirect({ to: "/onboarding" });
    return data;
  },
  component: DashboardPage,
  errorComponent: RouteError,
  pendingComponent: () => <RoutePending label="Dashboard" />,
});

function DashboardPage() {
  const data = Route.useLoaderData() as { __marketing?: true; business?: { id: string; name: string } } & Record<string, unknown>;
  if (data.__marketing) return <MarketingPage />;
  const business = data.business as { id: string; name: string };

  return (
    <AppShell>
      <WelcomeSpark userId={business.id} businessName={business.name} />
      <div className="min-w-0 max-w-[1200px] mx-auto">
        <header className="mb-6 md:mb-8">
          <h1 className="font-display text-[28px] md:text-[32px] leading-tight tracking-[-0.025em] text-foreground">
            {business.name}
          </h1>
        </header>
        <DashboardGrid ctx={{ businessId: business.id, businessName: business.name }} />
      </div>
    </AppShell>
  );
}
