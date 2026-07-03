import type { ReactNode } from "react";

/**
 * Soft "app window" frame used by the hero and every product story step.
 * Muted traffic-light header, rounded corners, calm shadow.
 */
export function AppFrame({
  children,
  className = "",
  tone = "light",
}: {
  children: ReactNode;
  className?: string;
  tone?: "light" | "dark";
}) {
  const isDark = tone === "dark";
  return (
    <div
      className={
        "relative rounded-2xl overflow-hidden ring-1 " +
        (isDark
          ? "bg-[color:var(--surface-soft)] ring-[color:var(--border)] shadow-[0_24px_60px_-20px_rgba(109,94,245,0.28)]"
          : "bg-white ring-[color:var(--border)] shadow-[0_24px_60px_-20px_rgba(109,94,245,0.18)]") +
        " " +
        className
      }
    >
      <div
        className={
          "flex items-center gap-1.5 px-4 h-8 border-b " +
          (isDark ? "border-[color:var(--border)]" : "border-[color:var(--divider)]")
        }
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--border)]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--border)]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--border)]" />
      </div>
      {children}
    </div>
  );
}