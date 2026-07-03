/**
 * Minimal SVG score ring. No external deps. Renders inline; size and
 * stroke are tweakable so the same primitive serves the hero and the
 * per-category scorecards.
 */
export function ScoreRing({
  value,
  size = 96,
  stroke = 8,
  color = "var(--accent)",
  trackColor = "var(--surface-alt)",
  label,
}: {
  value: number | null | undefined;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  label?: string;
}) {
  const v = typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (v / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 600ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div
          className="font-display tabular-nums tracking-[-0.02em] text-foreground"
          style={{ fontSize: Math.round(size * 0.32), lineHeight: 1 }}
        >
          {value == null ? "—" : Math.round(v)}
        </div>
        {label && <div className="text-[10px] uppercase tracking-[0.16em] text-foreground-muted mt-1">{label}</div>}
      </div>
    </div>
  );
}