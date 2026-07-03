import { JOURNEY_ORDER, JOURNEY_LABELS, type JourneyStep } from "@/lib/copy";
import { useJourneyState } from "./useJourneyState";

/**
 * Compact dot strip showing the user's position in the
 * Profile → Audit → Plan → Today → Generate → Review journey.
 * Renders nothing while loading.
 */
export function JourneyBreadcrumb() {
  const { data } = useJourneyState();
  if (!data) return null;
  const currentIdx = JOURNEY_ORDER.indexOf(data.step as JourneyStep);

  return (
    <div className="hidden md:flex items-center gap-1.5" aria-label="Journey progress">
      {JOURNEY_ORDER.map((step, i) => {
        const isCurrent = i === currentIdx;
        const isDone = i < currentIdx;
        return (
          <div key={step} className="flex items-center gap-1.5">
            <span
              title={JOURNEY_LABELS[step]}
              className={
                "inline-block h-1.5 rounded-full transition-all " +
                (isCurrent
                  ? "w-6 bg-accent"
                  : isDone
                    ? "w-1.5 bg-accent/60"
                    : "w-1.5 bg-[color:var(--divider)]")
              }
            />
            {isCurrent && (
              <span className="text-[11px] uppercase tracking-[0.18em] text-foreground-muted">
                {JOURNEY_LABELS[step]}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}