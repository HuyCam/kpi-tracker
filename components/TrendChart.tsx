import { PERIOD_WEEKS } from "@/lib/config";
import { metricColor, num, type Metric } from "@/lib/metrics";

/** Weekly bars for one habit across the 16-week plan, with target and 80% lines.
 *  Colors come from CSS variables, so the chart follows light/dark mode automatically. */
export function TrendChart({ metric, values, currentIndex }: { metric: Metric; values: number[]; currentIndex: number }) {
  const W = 320;
  const H = 140;
  const padL = 26;
  const padR = 8;
  const padT = 14;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxValue = Math.max(0, ...values);
  const yMax = Math.max(metric.target * 1.2, maxValue * 1.05) || 1;
  const yOf = (v: number) => padT + plotH - (v / yMax) * plotH;
  const n = PERIOD_WEEKS;
  const gap = 3.5;
  const barW = (plotW - gap * (n - 1)) / n;
  const yTarget = yOf(metric.target);
  const y80 = yOf(metric.target * 0.8);
  const color = metricColor(metric);
  const labels = [1, 4, 8, 12, 16].filter((w) => w <= n);
  const summary = values
    .slice(0, Math.max(currentIndex + 1, 0))
    .map((v) => num(v))
    .join(", ");

  return (
    <svg
      className="trend-chart"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`${metric.name} weekly bar chart${summary ? `: ${summary} ${metric.unit} so far` : ""}`}
    >
      <line x1={padL} y1={yTarget} x2={W - padR} y2={yTarget} style={{ stroke: "var(--text-tertiary)" }} strokeOpacity={0.28} strokeWidth={1} />
      <line x1={padL} y1={y80} x2={W - padR} y2={y80} style={{ stroke: "var(--text-tertiary)" }} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="3 3" />
      {Array.from({ length: n }, (_, i) => {
        const x = padL + i * (barW + gap);
        const isFuture = i > currentIndex;
        if (isFuture) {
          return <rect key={i} x={x} y={padT + plotH - 2} width={barW} height={2} rx={1} style={{ fill: "var(--bg-muted)" }} />;
        }
        const v = values[i] ?? 0;
        const y = yOf(v);
        const h = Math.max(padT + plotH - y, 2);
        return (
          <rect
            key={i}
            x={x}
            y={padT + plotH - h}
            width={barW}
            height={h}
            rx={1.5}
            style={{ fill: color }}
            opacity={i === currentIndex ? 0.7 : 1}
          />
        );
      })}
      <text x={padL - 5} y={yTarget + 3} textAnchor="end" style={{ fill: "var(--text-secondary)" }} fontSize={9} fontWeight={500} fontFamily="Inter, sans-serif">
        {num(metric.target)}
        {metric.suffix}
      </text>
      {labels.map((w) => {
        const i = w - 1;
        const x = padL + i * (barW + gap) + barW / 2;
        return (
          <text key={w} x={x} y={H - 6} textAnchor="middle" style={{ fill: "var(--text-tertiary)" }} fontSize={9} fontWeight={500} fontFamily="Inter, sans-serif">
            {w}
          </text>
        );
      })}
    </svg>
  );
}
