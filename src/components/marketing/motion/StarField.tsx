import { KairaMark } from "@/components/KairaMark";

/**
 * Sparse, slow-drifting field of 8-point stars used as a calm background
 * layer behind hero/dark sections. All motion respects prefers-reduced-motion
 * via the global rule in styles.css.
 */

type Star = {
  top: string;
  left: string;
  size: number;
  opacity: number;
  delay: string;
  drift: "slow" | "slower";
  tone: "accent" | "lavender" | "blue";
};

const DEFAULT_STARS: Star[] = [
  { top: "8%",  left: "6%",  size: 14, opacity: 0.18, delay: "0s",   drift: "slow",   tone: "accent" },
  { top: "18%", left: "82%", size: 10, opacity: 0.14, delay: "-6s",  drift: "slower", tone: "lavender" },
  { top: "34%", left: "22%", size: 8,  opacity: 0.10, delay: "-2s",  drift: "slower", tone: "blue" },
  { top: "44%", left: "68%", size: 16, opacity: 0.16, delay: "-12s", drift: "slow",   tone: "accent" },
  { top: "62%", left: "12%", size: 12, opacity: 0.12, delay: "-4s",  drift: "slow",   tone: "lavender" },
  { top: "70%", left: "78%", size: 9,  opacity: 0.10, delay: "-9s",  drift: "slower", tone: "blue" },
  { top: "86%", left: "44%", size: 11, opacity: 0.14, delay: "-3s",  drift: "slow",   tone: "accent" },
  { top: "26%", left: "48%", size: 7,  opacity: 0.09, delay: "-15s", drift: "slower", tone: "lavender" },
];

const TONE: Record<Star["tone"], string> = {
  accent: "var(--accent)",
  lavender: "var(--lavender-haze)",
  blue: "var(--dusky-blue)",
};

export function StarField({
  stars = DEFAULT_STARS,
  className = "",
}: {
  stars?: Star[];
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={"pointer-events-none absolute inset-0 overflow-hidden " + className}
    >
      {stars.map((s, i) => (
        <span
          key={i}
          className={
            "absolute will-change-transform " +
            (s.drift === "slow" ? "motion-drift-slow" : "motion-drift-slower")
          }
          style={{
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            opacity: s.opacity,
            color: TONE[s.tone],
            animationDelay: s.delay,
          }}
        >
          <KairaMark className="h-full w-full" />
        </span>
      ))}
    </div>
  );
}