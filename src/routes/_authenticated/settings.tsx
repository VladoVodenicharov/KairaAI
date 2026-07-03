import { createFileRoute } from "@tanstack/react-router";
import { SettingsShell } from "@/components/settings/SettingsShell";
import { RouteError, RoutePending } from "@/components/RouteBoundary";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsShell,
  errorComponent: RouteError,
  pendingComponent: () => <RoutePending label="Settings" />,
});