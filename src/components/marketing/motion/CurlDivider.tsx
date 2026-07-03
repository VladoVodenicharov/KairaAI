import { useId } from "react";

/**
 * Flowing purple curl divider used between marketing sections.
 * Two Bézier curls in a Twilight Purple → Lavender Haze gradient, stroke
 * draws on, and a small 8-point star travels the lead curve via offset-path.
 */
export function CurlDivider({
  variant = "right",
  tone = "light",
  className = "",
}: {
  variant?: "left" | "right";
  tone?: "light" | "dark";
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const gradId = `curl-${id}`;

  const lead =
    variant === "right"
      ? "M -20 130 C 240 30, 520 170, 760 80 S 1180 60, 1240 90"
      : "M -20 90  C 240 170, 520 30, 760 110 S 1180 130, 1240 70";
  const echo =
    variant === "right"
      ? "M -20 150 C 280 70, 600 180, 820 110 S 1180 100, 1240 120"
      : "M -20 60  C 280 140, 600 20, 820 80  S 1180 50, 1240 90";

  const stopOpacity = tone === "dark" ? 0.55 : 0.45;

  return (
    <div
      aria-hidden
      className={"relative w-full overflow-hidden " + className}
      style={{ height: 120 }}
    >
      <svg
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--twilight-purple)" stopOpacity="0" />
            <stop offset="35%" stopColor="var(--twilight-purple)" stopOpacity={stopOpacity} />
            <stop offset="65%" stopColor="var(--accent)" stopOpacity={stopOpacity + 0.1} />
            <stop offset="100%" stopColor="var(--lavender-haze)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={lead}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="1.4"
          strokeLinecap="round"
          className="motion-stroke-in"
          pathLength={1}
        />
        <path
          d={echo}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity={0.55}
          className="motion-stroke-in"
          pathLength={1}
          style={{ animationDelay: "200ms" }}
        />
      </svg>

      <span
        className="absolute top-0 left-0 block motion-travel-curl"
        style={{
          width: 10,
          height: 10,
          color: "var(--accent)",
          offsetPath: `path("${lead}")`,
          offsetRotate: "0deg",
        }}
      >
        <svg viewBox="0 0 32 32" className="h-full w-full">
          <path
            d="M16 0L17.6 12.2L22.6 5.6L19.8 13.8L32 16L19.8 18.2L22.6 26.4L17.6 19.8L16 32L14.4 19.8L9.4 26.4L12.2 18.2L0 16L12.2 13.8L9.4 5.6L14.4 12.2Z"
            fill="currentColor"
          />
        </svg>
      </span>
    </div>
  );
}