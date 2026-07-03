import { KairaMark } from "./KairaMark";

type Intensity = "calm" | "active" | "burst";

type Props = {
  size?: number;
  intensity?: Intensity;
  orbits?: 2 | 3;
  caption?: string;
  className?: string;
};

/**
 * SparkOrb — signature animated spark.
 * 8-point star center, concentric orbiting constellation dots, soft bloom.
 * All motion is CSS keyframes; honours prefers-reduced-motion globally.
 */
export function SparkOrb({
  size = 220,
  intensity = "active",
  orbits = 3,
  caption,
  className,
}: Props) {
  const star = Math.round(size * 0.34);
  const ring1 = size * 0.42;
  const ring2 = size * 0.32;
  const ring3 = size * 0.22;
  const burst = intensity === "burst";
  const calm = intensity === "calm";

  const pulseClass = calm ? "" : "motion-spark-pulse";
  const bloomOpacity = calm ? 0.35 : burst ? 0.7 : 0.55;

  return (
    <div className={className} style={{ width: size, height: size }}>
      <div className="relative w-full h-full">
        {/* Bloom */}
        <div
          className="absolute inset-0 rounded-full motion-spark-bloom"
          style={{
            background:
              "radial-gradient(circle at center, var(--spark-glow) 0%, var(--spark-glow-soft) 35%, transparent 70%)",
            opacity: bloomOpacity,
            pointerEvents: "none",
          }}
        />

        {/* Orbits */}
        {orbits >= 3 && (
          <Orbit radius={ring1} className="motion-orbit-slow" dots={5} />
        )}
        <Orbit radius={ring2} className="motion-orbit-mid" dots={4} accent />
        {orbits >= 3 && (
          <Orbit radius={ring3} className="motion-orbit-fast" dots={3} />
        )}

        {/* Star */}
        <div
          className={`absolute inset-0 flex items-center justify-center ${pulseClass} ${burst ? "motion-burst-in" : ""}`}
        >
          <KairaMark
            accent
            className="text-accent"
            style={{ width: star, height: star, color: "var(--accent)" }}
          />
        </div>
      </div>
      {caption && (
        <div className="mt-4 text-center text-[11px] uppercase tracking-[0.22em] text-foreground-muted">
          {caption}
        </div>
      )}
    </div>
  );
}

function Orbit({
  radius,
  className,
  dots,
  accent = false,
}: {
  radius: number;
  className: string;
  dots: number;
  accent?: boolean;
}) {
  return (
    <div className={`absolute inset-0 ${className}`} style={{ willChange: "transform" }}>
      <div className="absolute inset-0">
        {/* Soft ring */}
        <div
          className="absolute left-1/2 top-1/2 rounded-full"
          style={{
            width: radius * 2,
            height: radius * 2,
            marginLeft: -radius,
            marginTop: -radius,
            border: "1px solid color-mix(in oklab, var(--accent) 22%, transparent)",
            opacity: 0.5,
          }}
        />
        {Array.from({ length: dots }).map((_, i) => {
          const angle = (i / dots) * Math.PI * 2;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          const isAccent = accent && i === 0;
          return (
            <span
              key={i}
              className="absolute left-1/2 top-1/2 rounded-full"
              style={{
                width: isAccent ? 5 : 3,
                height: isAccent ? 5 : 3,
                marginLeft: -1.5,
                marginTop: -1.5,
                transform: `translate(${x}px, ${y}px)`,
                background: isAccent
                  ? "color-mix(in oklab, var(--dusky-blue) 90%, white)"
                  : "color-mix(in oklab, var(--accent) 80%, white)",
                boxShadow: isAccent
                  ? "0 0 10px var(--spark-glow-edge)"
                  : "0 0 6px var(--spark-glow-soft)",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}