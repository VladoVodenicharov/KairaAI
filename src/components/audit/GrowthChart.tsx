import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AuditGrowthPoint } from "./auditUtils";

export function GrowthChart({
  current,
  projection,
}: {
  current: number;
  projection: AuditGrowthPoint[];
}) {
  const data = [
    { month: "Now", score: current, label: "Current" },
    ...(projection ?? [])
      .slice()
      .sort((a, b) => a.month_offset - b.month_offset)
      .map((p) => ({
        month: p.label || `M${p.month_offset}`,
        score: Math.max(0, Math.min(100, Math.round(p.projected_score))),
        label: p.label,
      })),
  ];
  return (
    <div className="w-full h-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="month"
            stroke="var(--foreground-muted)"
            tick={{ fill: "var(--foreground-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            stroke="var(--foreground-muted)"
            tick={{ fill: "var(--foreground-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <Tooltip
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
              color: "var(--foreground)",
            }}
            labelStyle={{ color: "var(--foreground-muted)" }}
            formatter={(value: number) => [`${value}`, "Score"]}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="var(--accent)"
            strokeWidth={2}
            fill="url(#growthFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}