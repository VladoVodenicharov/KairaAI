import { KairaMark } from "@/components/KairaMark";

/**
 * Kaira 8-point star with a slow orbiting conic-gradient ring.
 * Apple-style hero motif — calm, premium, never spinning fast.
 */
export function OrbitMark({
  size = 36,
  className = "",
  ringOpacity = 0.18,
}: {
  size?: number;
  className?: string;
  ringOpacity?: number;
}) {
  return (
    <span
      className={"relative inline-flex items-center justify-center " + className}
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden
        className="absolute inset-[-30%] rounded-full motion-orbit-slow"
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0deg, var(--accent) 90deg, transparent 180deg, var(--dusky-blue) 270deg, transparent 360deg)",
          opacity: ringOpacity,
          filter: "blur(2px)",
          WebkitMaskImage:
            "radial-gradient(closest-side, transparent 58%, black 60%, black 72%, transparent 76%)",
          maskImage:
            "radial-gradient(closest-side, transparent 58%, black 60%, black 72%, transparent 76%)",
        }}
      />
      <KairaMark
        className="relative h-full w-full text-[color:var(--accent)] motion-spark-bloom"
        accent
      />
    </span>
  );
}