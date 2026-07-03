import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { SparkOrb } from "./SparkOrb";

const STEPS_BY_KIND: Record<"content" | "implementation" | "research", string[]> = {
  content: [
    "Analyzing your business",
    "Studying competitors",
    "Finding search intent",
    "Identifying AI search opportunities",
    "Structuring the execution kit",
    "Writing the copy",
    "Optimizing for SEO",
    "Optimizing for GEO",
    "Final review",
  ],
  implementation: [
    "Understanding the mission",
    "Mapping the technical landscape",
    "Selecting recommended tools",
    "Sequencing the steps",
    "Adding best practices",
    "Flagging common mistakes",
    "Defining success criteria",
    "Final review",
  ],
  research: [
    "Framing the research question",
    "Scanning the category",
    "Surfacing real opportunities",
    "Prioritizing by relevance",
    "Drafting next-step actions",
    "Final review",
  ],
};

const COPY_BY_KIND = {
  content: { eyebrow: "Crafting your execution kit", done: "Execution kit ready" },
  implementation: { eyebrow: "Building your implementation kit", done: "Kit ready" },
  research: { eyebrow: "Discovering opportunities", done: "Findings ready" },
} as const;

export function DeliverableGenerator({
  done,
  kind = "content",
}: {
  done: boolean;
  kind?: "content" | "implementation" | "research";
}) {
  const STEPS = STEPS_BY_KIND[kind];
  const copy = COPY_BY_KIND[kind];
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (done) {
      setActive(STEPS.length);
      return;
    }
    setActive(0);
    const id = setInterval(() => {
      setActive((a) => (a < STEPS.length - 1 ? a + 1 : a));
    }, 1200);
    return () => clearInterval(id);
  }, [done, STEPS.length]);

  const currentLabel = done
    ? copy.done
    : STEPS[Math.min(active, STEPS.length - 1)];
  const progress = Math.min(active / STEPS.length, 1);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 motion-fade-in">
      {/* Ambient bloom backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-72 w-72 motion-spark-bloom"
        style={{
          background:
            "radial-gradient(circle at center, var(--spark-glow-soft) 0%, transparent 70%)",
          opacity: 0.6,
        }}
      />

      <div className="relative flex flex-col items-center text-center mb-8">
        <SparkOrb size={180} intensity={done ? "burst" : "active"} orbits={3} />
        <div className="mt-6 text-[11px] uppercase tracking-[0.22em] text-accent">
          {done ? copy.done : copy.eyebrow}
        </div>
        <div
          key={currentLabel}
          className="mt-2 font-display text-[22px] tracking-[-0.02em] motion-fade-in"
        >
          {currentLabel}
        </div>
      </div>

      {/* Progress rail */}
      <div className="relative h-[2px] w-full bg-divider rounded-full overflow-hidden mb-6">
        <div
          className="absolute inset-y-0 left-0 bg-accent transition-all duration-500 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <ol className="space-y-2.5">
        {STEPS.map((label, i) => {
          const complete = i < active || done;
          const current = i === active && !done;
          return (
            <li
              key={label}
              className={`flex items-center gap-3 text-[14px] transition-all duration-300 ${
                complete ? "opacity-100" : current ? "opacity-100" : "opacity-40"
              }`}
            >
              <span
                className={`relative h-5 w-5 rounded-full inline-flex items-center justify-center shrink-0 transition-colors duration-300 ${
                  complete
                    ? "bg-accent text-white"
                    : current
                    ? "bg-[color:var(--surface-soft)] border border-accent"
                    : "bg-[color:var(--surface-alt)] border border-divider"
                }`}
              >
                {complete ? (
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                ) : current ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-accent motion-spark-pulse" />
                ) : null}
              </span>
              <span
                className={
                  complete
                    ? "text-foreground-muted"
                    : current
                    ? "text-foreground font-medium"
                    : "text-foreground-muted"
                }
              >
                {label}
                {complete ? "" : current ? "…" : ""}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}