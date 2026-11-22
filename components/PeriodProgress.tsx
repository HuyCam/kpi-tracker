import { BENCHMARK, MILESTONE_WEEKS, PERIOD_WEEKS } from "@/lib/config";
import { fmt, num, periodTargets, type Kpi } from "@/lib/kpi";

type Row = { kpi: Kpi; total: number };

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

export function PeriodProgress({ rows, week, weeksElapsed, started }: { rows: Row[]; week: number; weeksElapsed: number; started: boolean }) {
  return (
    <div className="card period-list">
      {rows.map(({ kpi: k, total }) => {
        const { t12, t16, p80_12, p80_16 } = periodTargets(k);
        const expected = k.weeklyTarget * weeksElapsed;
        const behind = Math.round((expected - total) * 10) / 10;
        const pace80 = expected * BENCHMARK;
        const s = k.suffix;

        let behindLabel = "Not started";
        let behindClass = "pill-ok";
        let paceLabel = "Starts soon";
        let paceClass = "pill-ok";
        if (started) {
          behindLabel = behind > 0 ? `Behind by ${num(behind)}${s}` : behind < 0 ? `Ahead by ${num(-behind)}${s}` : "On pace";
          behindClass = behind > 0 ? "pill-behind" : "pill-ok";
          const atPace = Math.abs(total - pace80) < 1e-9;
          paceLabel = total >= pace80 - 1e-9 ? (atPace ? "On 80% pace" : "Above 80% pace") : "Below 80% pace";
          paceClass = total >= pace80 - 1e-9 ? "pill-ok" : "pill-behind";
        }

        return (
          <article key={k.slug} className="period-row" data-kpi={k.slug}>
            <div className="period-top">
              <div className="period-title">
                <div className="kpi-name">
                  <span className={`dot dot-${k.token}`} /> {k.name}
                </div>
                <div className="period-total">
                  {fmt(total, k.decimals)} <span>{k.unit}</span>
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
                    {fmt(total, k.decimals)} / {num(expected)}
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
                    {fmt(total, k.decimals)} / {num(t12)}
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
                    {fmt(total, k.decimals)} / {num(t16)}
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
