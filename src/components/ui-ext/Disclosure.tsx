import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

/**
 * Lightweight "Learn more" disclosure used to fold Supporting content
 * out of the default view. Always-visible trigger; content expands
 * inline. Pure client state — no animation libraries.
 */
export function Disclosure({
  label,
  hideLabel,
  defaultOpen = false,
  align = "start",
  tone = "muted",
  children,
}: {
  label: ReactNode;
  hideLabel?: ReactNode;
  defaultOpen?: boolean;
  align?: "start" | "end";
  tone?: "muted" | "accent";
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const colorCls =
    tone === "accent"
      ? "text-accent hover:opacity-80"
      : "text-foreground-muted hover:text-foreground";
  return (
    <div>
      <div className={`flex ${align === "end" ? "justify-end" : "justify-start"}`}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${colorCls}`}
        >
          {open ? (hideLabel ?? label) : label}
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}