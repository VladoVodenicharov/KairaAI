import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCurrentBusiness } from "@/lib/app.functions";
import { KairaMark } from "./KairaMark";
import { JourneyBreadcrumb } from "./journey/JourneyBreadcrumb";
import { NAV_LABELS } from "@/lib/copy";
import {
  Home,
  Compass,
  CheckSquare,
  Sparkles,
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  Store,
  Megaphone,
  Settings as SettingsIcon,
} from "lucide-react";

const NAV = [
  { to: "/", label: NAV_LABELS.home, icon: Home },
  { to: "/strategy", label: NAV_LABELS.strategy, icon: Compass },
  { to: "/campaigns", label: NAV_LABELS.campaigns, icon: Megaphone },
  { to: "/tasks", label: NAV_LABELS.tasks, icon: CheckSquare },
  { to: "/ai-visibility", label: NAV_LABELS.aiVisibility, icon: Sparkles },
  { to: "/settings", label: NAV_LABELS.settings, icon: SettingsIcon },
] as const;

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex-1 px-3 py-2 space-y-0.5">
      {NAV.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === "/" }}
            onClick={onNavigate}
            className="group relative flex items-center gap-3 rounded-lg px-3 h-9 text-sm text-[color:var(--sidebar-fg)] hover:bg-[color:var(--sidebar-hover)] hover:text-[color:var(--sidebar-fg-active)] transition-colors data-[status=active]:bg-[color:var(--sidebar-active)] data-[status=active]:text-[color:var(--primary)] data-[status=active]:font-medium data-[status=active]:before:absolute data-[status=active]:before:left-0 data-[status=active]:before:top-1.5 data-[status=active]:before:bottom-1.5 data-[status=active]:before:w-[2px] data-[status=active]:before:rounded-r data-[status=active]:before:bg-[color:var(--sidebar-accent-bar)]"
          >
            <Icon className="h-[16px] w-[16px] opacity-70 group-hover:opacity-100 group-data-[status=active]:opacity-100" strokeWidth={1.75} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function CompanyChip() {
  const fetchBusiness = useServerFn(getCurrentBusiness);
  const { data } = useQuery({
    queryKey: ["currentBusiness"],
    queryFn: () => fetchBusiness(),
    staleTime: 60_000,
  });
  if (!data) return null;
  const host = (data.website ?? "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <div className="mx-3 mb-2 mt-3 flex items-center gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2.5">
      <div className="h-8 w-8 shrink-0 rounded-md bg-[color:var(--accent-soft)] inline-flex items-center justify-center text-[color:var(--primary)]">
        <Store className="h-4 w-4" strokeWidth={1.75} />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-medium text-[color:var(--foreground)] truncate">{data.name}</div>
        {host && <div className="text-xs text-[color:var(--foreground-muted)] truncate">{host}</div>}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-dvh bg-background text-foreground flex">
      {/* Sidebar — desktop */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-[color:var(--sidebar-border)] bg-[color:var(--sidebar-bg)] sticky top-0 h-dvh">
        <Link to="/" className="flex items-center gap-2 px-5 h-16 text-[color:var(--foreground)] border-b border-[color:var(--sidebar-border)]">
          <KairaMark className="h-5 w-5 text-[color:var(--primary)]" />
          <span className="font-display text-lg tracking-tight">
            Kaira<span className="text-[color:var(--primary)]">.</span>
          </span>
        </Link>
        <SidebarNav />
        <CompanyChip />
        <div className="px-3 pb-3 border-t border-[color:var(--sidebar-border)] pt-3">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 rounded-lg px-3 h-9 text-sm text-[color:var(--sidebar-fg)] hover:bg-[color:var(--sidebar-hover)] hover:text-[color:var(--sidebar-fg-active)] transition-colors"
          >
            <LogOut className="h-[16px] w-[16px]" strokeWidth={1.75} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-[color:var(--overlay)] motion-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full bg-[color:var(--sidebar-bg)] border-r border-[color:var(--sidebar-border)] flex flex-col motion-rise">
            <div className="flex items-center justify-between px-5 h-16 border-b border-[color:var(--sidebar-border)]">
              <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 text-[color:var(--foreground)]">
                <KairaMark className="h-5 w-5 text-[color:var(--primary)]" />
                <span className="font-display text-lg tracking-tight">
                  Kaira<span className="text-[color:var(--primary)]">.</span>
                </span>
              </Link>
              <button
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-md text-[color:var(--sidebar-fg)] hover:bg-[color:var(--sidebar-hover)] hover:text-[color:var(--sidebar-fg-active)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
            <CompanyChip />
            <div className="px-3 pb-3 border-t border-[color:var(--sidebar-border)] pt-3">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 rounded-lg px-3 h-9 text-sm text-[color:var(--sidebar-fg)] hover:bg-[color:var(--sidebar-hover)] hover:text-[color:var(--sidebar-fg-active)]"
              >
                <LogOut className="h-[16px] w-[16px]" strokeWidth={1.75} /> Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-14 flex items-center gap-3 px-5 md:px-8 border-b border-border bg-background/85 backdrop-blur">
          <button
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
            className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-secondary"
          >
            <Menu className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="hidden md:flex items-center gap-2 h-9 px-3 rounded-lg border border-border bg-[color:var(--surface-alt)] text-sm text-foreground-muted hover:text-foreground hover:bg-[color:var(--surface-hover)] transition-colors min-w-[280px]"
          >
            <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Search workspace</span>
            <kbd className="ml-auto text-[10px] tracking-wider text-foreground-muted border border-border rounded px-1.5 py-0.5">⌘K</kbd>
          </button>
          <div className="flex-1" />
          <JourneyBreadcrumb />
          <button
            aria-label="Notifications"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-secondary text-foreground-muted"
          >
            <Bell className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        <main className="flex-1 px-5 md:px-12 lg:px-16 py-10 md:py-14 motion-fade-in">
          <div className="mx-auto max-w-[960px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-12 flex items-end justify-between gap-6">
      <div className="max-w-2xl">
        {eyebrow && <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted mb-4">{eyebrow}</div>}
        <h1 className="font-display text-[44px] md:text-[52px] text-foreground leading-[1.05] tracking-[-0.025em]">{title}</h1>
        {description && <p className="mt-5 text-[15px] text-foreground-muted leading-relaxed max-w-xl">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ImpactStars({ value }: { value: number }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Impact ${value} of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={i < value ? "text-accent" : "text-[color:var(--divider)]"}>★</span>
      ))}
    </div>
  );
}

const CATEGORY_LABEL: Record<string, string> = {
  strategy: "Strategy",
  authority: "Authority",
  ai_visibility: "AI Visibility",
  content: "Content",
  trust: "Trust",
};

export function CategoryTag({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center text-[11px] uppercase tracking-[0.16em] text-foreground-muted">
      {CATEGORY_LABEL[category] ?? category}
    </span>
  );
}