import { Component, type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { AlertTriangle, Home, RotateCcw, Inbox } from "lucide-react";
import { AppShell } from "@/components/AppShell";

/**
 * Shared route-level boundaries. Every authenticated route wires these so a
 * loader throw, a malformed AI payload, or a missing record never blanks the app.
 */

export function RouteError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  // Always log so devs can still inspect what happened.
  if (typeof console !== "undefined") console.error("[RouteError]", error);
  const message = (error && error.message) || "Something unexpected happened.";
  return (
    <AppShell>
      <div className="max-w-xl py-10">
        <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[color:var(--warning)] mb-4">
          <AlertTriangle className="h-3.5 w-3.5" /> Something went wrong
        </div>
        <h1 className="font-display text-[32px] leading-[1.1] tracking-[-0.02em] mb-3">
          We couldn't load this page.
        </h1>
        <p className="text-[15px] text-foreground-muted leading-relaxed mb-6">
          Kaira hit an error while preparing this view. The rest of the app is still
          working — you can try again or head somewhere else.
        </p>
        <pre className="text-[12px] text-foreground-muted bg-[color:var(--surface-alt)] border border-border rounded-lg p-3 mb-6 whitespace-pre-wrap break-words max-h-40 overflow-auto">
          {message}
        </pre>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-[color:var(--primary-hover)]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Try again
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-[color:var(--surface-hover)]"
          >
            <Home className="h-3.5 w-3.5" /> Go home
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

export function RouteNotFound({ label = "this item", backTo = "/", backLabel = "Go home" }: {
  label?: string;
  backTo?: string;
  backLabel?: string;
}) {
  return (
    <AppShell>
      <div className="max-w-xl py-10">
        <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-foreground-muted mb-4">
          <Inbox className="h-3.5 w-3.5" /> Not found
        </div>
        <h1 className="font-display text-[32px] leading-[1.1] tracking-[-0.02em] mb-3">
          We couldn't find {label}.
        </h1>
        <p className="text-[15px] text-foreground-muted leading-relaxed mb-6">
          It may have been removed, or the link is out of date.
        </p>
        <Link
          to={backTo as never}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-[color:var(--primary-hover)]"
        >
          {backLabel}
        </Link>
      </div>
    </AppShell>
  );
}

export function RoutePending({ label = "Loading" }: { label?: string }) {
  return (
    <AppShell>
      <div className="max-w-3xl py-10 animate-pulse">
        <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted mb-4">{label}</div>
        <div className="h-10 w-3/4 rounded-md bg-[color:var(--surface-alt)] mb-4" />
        <div className="h-4 w-1/2 rounded bg-[color:var(--surface-alt)] mb-2" />
        <div className="h-4 w-1/3 rounded bg-[color:var(--surface-alt)] mb-10" />
        <div className="grid gap-3 md:grid-cols-2">
          <div className="h-32 rounded-xl bg-[color:var(--surface-alt)]" />
          <div className="h-32 rounded-xl bg-[color:var(--surface-alt)]" />
        </div>
      </div>
    </AppShell>
  );
}

/**
 * SafeSection — drop-in error boundary for any optional sub-section
 * (AI Advisor, AI-generated workspaces, etc). A failure inside the
 * children renders the fallback inline instead of breaking the page.
 */
type SafeSectionProps = {
  children: ReactNode;
  fallback?: ReactNode;
  /** Short label used in the default fallback, e.g. "AI Strategy Advisor". */
  label?: string;
  /** Hide entirely on error (no fallback UI). Useful for purely decorative sections. */
  silent?: boolean;
};

type SafeSectionState = { error: Error | null };

export class SafeSection extends Component<SafeSectionProps, SafeSectionState> {
  state: SafeSectionState = { error: null };

  static getDerivedStateFromError(error: Error): SafeSectionState {
    return { error };
  }

  componentDidCatch(error: Error, info: unknown) {
    if (typeof console !== "undefined") {
      console.error("[SafeSection]", this.props.label ?? "section", error, info);
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.silent) return null;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <div className="rounded-xl border border-dashed border-border bg-[color:var(--surface-alt)] p-5 text-[13px] text-foreground-muted">
        <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[color:var(--warning)] mb-1.5">
          <AlertTriangle className="h-3 w-3" /> Section unavailable
        </div>
        <p className="leading-relaxed">
          We couldn't display {this.props.label ?? "this section"} right now. The rest of the page is still working.
        </p>
        <button
          onClick={this.reset}
          className="mt-3 inline-flex items-center gap-1.5 text-[12px] text-accent hover:underline"
        >
          <RotateCcw className="h-3 w-3" /> Try again
        </button>
      </div>
    );
  }
}