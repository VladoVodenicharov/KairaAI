import { useEffect, useState } from "react";
import { SparkOrb } from "./SparkOrb";

/**
 * One-shot welcome overlay rendered when the user first lands on the
 * dashboard for a given userId. Persisted via localStorage.
 */
export function WelcomeSpark({
  userId,
  businessName,
}: {
  userId: string | null | undefined;
  businessName: string;
}) {
  const [phase, setPhase] = useState<"hidden" | "in" | "out">("hidden");

  useEffect(() => {
    if (!userId) return;
    if (typeof window === "undefined") return;
    const key = `kaira:welcomed:${userId}`;
    try {
      if (window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, "1");
    } catch {
      return;
    }
    setPhase("in");
    const t1 = window.setTimeout(() => setPhase("out"), 2400);
    const t2 = window.setTimeout(() => setPhase("hidden"), 2900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [userId]);

  useEffect(() => {
    if (phase !== "in") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPhase("out");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  if (phase === "hidden") return null;

  return (
    <div
      onClick={() => setPhase("out")}
      className={`fixed inset-0 z-[60] flex items-center justify-center bg-background/85 backdrop-blur-sm transition-opacity duration-500 ${
        phase === "out" ? "opacity-0 pointer-events-none" : "motion-fade-in opacity-100"
      }`}
      role="dialog"
      aria-label="Welcome"
    >
      <div className="flex flex-col items-center gap-7 px-6 text-center">
        <SparkOrb size={260} intensity="burst" orbits={3} />
        <div className="space-y-2">
          <h2
            className="font-display text-[34px] md:text-[40px] tracking-[-0.025em] motion-rise"
            style={{ animationDelay: "150ms" }}
          >
            Welcome back, <span className="text-accent">{businessName}</span>.
          </h2>
          <p
            className="text-foreground-muted text-[15px] motion-rise"
            style={{ animationDelay: "500ms" }}
          >
            Your spark is ready.
          </p>
        </div>
        <span className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted/70 motion-fade-in" style={{ animationDelay: "900ms" }}>
          Click anywhere to continue
        </span>
      </div>
    </div>
  );
}