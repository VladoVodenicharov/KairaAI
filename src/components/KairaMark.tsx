import type { SVGProps } from "react";

/**
 * Kaira spark mark — 8-point star (4 long primaries + 4 shorter secondaries).
 * Uses currentColor so it inherits text color. Pass `accent` to render a
 * soft inner radial highlight for hero placements.
 */
export function KairaMark({
  className,
  accent = false,
  ...rest
}: SVGProps<SVGSVGElement> & { accent?: boolean }) {
  const gradId = "kaira-spark-core";
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {accent && (
        <defs>
          <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
            <stop offset="55%" stopColor="currentColor" stopOpacity="0.55" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
      )}
      {/* 8-point star: 4 long primary points (cardinal) + 4 shorter secondary points (diagonals). */}
      {/* Primary points reach the bounds at 16; secondary points reach 22 (~6.5 from center). */}
      <path
        d="
          M16 0
          L17.6 12.2
          L22.6 5.6
          L19.8 13.8
          L32 16
          L19.8 18.2
          L22.6 26.4
          L17.6 19.8
          L16 32
          L14.4 19.8
          L9.4 26.4
          L12.2 18.2
          L0 16
          L12.2 13.8
          L9.4 5.6
          L14.4 12.2
          Z
        "
        fill="currentColor"
      />
      {accent && (
        <circle cx="16" cy="16" r="6" fill={`url(#${gradId})`} />
      )}
    </svg>
  );
}