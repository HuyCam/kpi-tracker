import { BENCHMARK, MILESTONE_WEEKS, PERIOD_WEEKS } from "@/lib/config";
import { ceilUnit, fmt, metricStyle, num, type Metric } from "@/lib/metrics";

type PlanRow = { metric: Metric; total: number };

function pctOf(value: number, of: number) {
  if (!of) return 0;
  return Math.max(0, Math.min((value / of) * 100, 100));
}

function Marker({ left, label, now = false }: { left: number; label: string; now?: boolean }) {
  const align = now ? (left < 12 ? " align-start" : left > 88 ? " align-end" : " align-start") : left > 92 ? " align-end" : "";
  return (
    <div className={`bar-marker${now ? " is-now" : ""}${align}`} style={{ left: `${left.toFixed(1)}%` }}>
      <span className="bar-marker-label">{label}</span>
    </div>
  );
}

export function PeriodProgress({ rows, week, weeksElapsed, started }: { rows: PlanRow[]; week: number; weeksElapsed: number; started: boolean }) {
  return (
    <div className="card period-list">
      {rows.map(({ metric, total }) => {
        const t12 = metric.target * MILESTONE_WEEKS;
        const t16 = metric.target * PERIOD_WEEKS;
        const p80_12 = ceilUnit(t12 * BENCHMARK);
        const p80_16 = ceilUnit(t16 * BENCHMARK);
        const expected = metric.target * weeksElapsed;
        const gap = Math.round((expected - total) * 10) / 10;
        const pace80 = expected * BENCHMARK;
        const s = metric.suffix;
        const cap = metric.direction === "at_most";

        let behindLabel = "Not started";
        let behindClass = "pill-ok";
        let paceLabel = "Starts soon";
        let paceClass = "pill-ok";
        if (started) {
          if (cap) {
            behindLabel = total <= expected + 1e-9 ? "Within pace" : `Over pace by ${num(total - expected)}${s}`;
            behindClass = total <= expected + 1e-9 ? "pill-ok" : "pill-behind";
            paceLabel = total <= metric.target + 1e-9 ? "Within the cap" : "Over the cap";
            paceClass = total <= metric.target + 1e-9 ? "pill-ok" : "pill-behind";
          } else {
            behindLabel = gap > 0 ? `Behind by ${num(gap)}${s}` : gap < 0 ? `Ahead by ${num(-gap)}${s}` : "On pace";
            behindClass = gap > 0 ? "pill-behind" : "pill-ok";
            const atPace = Math.abs(total - pace80) < 1e-9;
            paceLabel = total >= pace80 - 1e-9 ? (atPace ? "On 80% pace" : "Above 80% pace") : "Below 80% pace";
            paceClass = total >= pace80 - 1e-9 ? "pill-ok" : "pill-behind";
          }
        }

        return (
          <article key={metric.id} className="period-row" style={metricStyle(metric)}>
            <div className="period-top">
              <div className="period-title">
                <div className="kpi-name">
                  <span className="dot" /> {metric.name}
                </div>
                <div className="period-total">
                  {fmt(total, metric.decimals)} <span>{metric.unit}</span>
                </div>
              </div>
              <div className="status-pills">
                <span className={`pill ${behindClass}`}>{behindLabel}</span>
                <span className={`pill ${paceClass}`}>{paceLabel}</span>
              </div>
            </div>
            <div className="bars">
              <div className="bar-block">
                <div className="bar-meta">
                  <span className="label">Pace at week {week}</span>
                  <span>
                    {fmt(total, metric.decimals)} / {num(expected)}
                    {s} expected
                  </span>
                </div>
                <div className="bar-track is-pace">
                  <div className="bar-fill" style={{ width: `${pctOf(total, expected)}%` }} />
                  <Marker left={BENCHMARK * 100} label="80%" />
                </div>
              </div>
              <div className="bar-block">
                <div className="bar-meta">
                  <span className="label">{MILESTONE_WEEKS}-week target</span>
                  <span>
                    {fmt(total, metric.decimals)} / {num(t12)}
                    {s} · 80% = {p80_12}
                    {s}
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pctOf(total, t12)}%` }} />
                  {started ? <Marker left={pctOf(weeksElapsed, MILESTONE_WEEKS)} label="Now" now /> : null}
                  <Marker left={pctOf(p80_12, t12)} label="80%" />
                </div>
              </div>
              <div className="bar-block">
                <div className="bar-meta">
                  <span className="label">{PERIOD_WEEKS}-week target</span>
                  <span>
                    {fmt(total, metric.decimals)} / {num(t16)}
                    {s} · 80% = {p80_16}
                    {s}
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pctOf(total, t16)}%` }} />
                  {started ? <Marker left={pctOf(weeksElapsed, PERIOD_WEEKS)} label="Now" now /> : null}
                  <Marker left={pctOf(p80_16, t16)} label="80%" />
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

type HomeRow = {
  metric: Metric;
  total: number;
  expected: number;
  elapsed: number;
  days: number;
  label: string;
};

export function HomeProgress({ rows }: { rows: HomeRow[] }) {
  return (
    <div className="card period-list">
      {rows.map(({ metric, total, expected, elapsed, days, label }) => {
        const s = metric.suffix;
        const cap = metric.direction === "at_most";
        const gap = Math.round((expected - total) * 10) / 10;
        const paceLabel = cap
          ? total <= metric.target + 1e-9
            ? "Within the cap"
            : "Over the cap"
          : gap > 0
            ? `Behind by ${num(gap)}${s}`
            : gap < 0
              ? `Ahead by ${num(-gap)}${s}`
              : "On pace";
        const paceClass = cap ? (total <= metric.target + 1e-9 ? "pill-ok" : "pill-behind") : gap > 0 ? "pill-behind" : "pill-ok";
        return (
          <article key={metric.id} className="period-row" style={metricStyle(metric)}>
            <div className="period-top">
              <div className="period-title">
                <div className="kpi-name">
                  <span className="dot" /> {metric.name}
                </div>
                <div className="period-total">
                  {fmt(total, metric.decimals)} <span>{metric.unit}</span>
                </div>
              </div>
              <div className="status-pills">
                <span className={`pill ${paceClass}`}>{paceLabel}</span>
              </div>
            </div>
            <div className="bars">
              <div className="bar-block">
                <div className="bar-meta">
                  <span className="label">
                    {label} · day {Math.min(elapsed, days)} of {days}
                  </span>
                  <span>
                    {fmt(total, metric.decimals)} / {num(metric.target)}
                    {s}
                    {cap ? " cap" : ""} · pace {num(expected)}
                    {s}
                  </span>
                </div>
                <div className="bar-track is-pace">
                  <div className="bar-fill" style={{ width: `${pctOf(total, metric.target)}%` }} />
                  <Marker left={pctOf(elapsed, days)} label="Now" now />
                  {cap ? null : <Marker left={BENCHMARK * 100} label="80%" />}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
