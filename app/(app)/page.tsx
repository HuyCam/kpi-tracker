import { PeriodProgress } from "@/components/PeriodProgress";
import { ReviewForm } from "@/components/ReviewForm";
import { SetupBanner } from "@/components/SetupBanner";
import { ThisWeek } from "@/components/ThisWeek";
import { TrendChart } from "@/components/TrendChart";
import { PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { loadAppData } from "@/lib/data";
import { valueOf } from "@/lib/entries";
import { num } from "@/lib/kpi";
import { computeStreak, getPeriodState, indexEntries, periodTotal, periodWeekStarts } from "@/lib/stats";
import { formatWeekRange, formatWeekRangeShort, parseISO } from "@/lib/weeks";

export default async function DashboardPage() {
  const { kpis, entries, seeded, error } = await loadAppData();
  const period = getPeriodState();
  const byWeek = indexEntries(entries);
  const current = byWeek.get(period.currentWeekStart);
  const weekStarts = periodWeekStarts();
  const currentIndex = period.status === "before" ? -1 : period.status === "after" ? PERIOD_WEEKS - 1 : period.rawWeek - 1;
  const streak = computeStreak(byWeek, kpis, period.currentWeekStart);

  const thisWeekValues = {
    leetcode: valueOf(current, "leetcode"),
    workout: valueOf(current, "workout"),
    english: valueOf(current, "english"),
  };

  const statusChip =
    period.status === "before"
      ? `Starts ${parseISO(PERIOD_START).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`
      : period.status === "after"
        ? "Period complete"
        : `Week ${period.rawWeek} of ${PERIOD_WEEKS}`;
  const endsChip = period.daysLeftInWeek === 0 ? "Ends today" : `${period.daysLeftInWeek} day${period.daysLeftInWeek === 1 ? "" : "s"} left`;
  const reviewTitle = period.status === "active" ? `Week ${period.rawWeek} reflection` : "This week's reflection";

  return (
    <main className="view is-active">
      <SetupBanner error={error} seeded={seeded} />

      <section className="section" aria-labelledby="this-week-title">
        <div className="week-kicker">
          <h2 id="this-week-title">
            This week <span className="dates">{formatWeekRange(period.currentWeekStart)}</span>
          </h2>
          <div className="week-status">
            <span className="chip">{statusChip}</span>
            <span className={`chip${period.daysLeftInWeek === 0 ? " chip-emphasis" : ""}`}>{endsChip}</span>
          </div>
        </div>
        <ThisWeek kpis={kpis} weekStart={period.currentWeekStart} values={thisWeekValues} />
      </section>

      <section className="section" aria-labelledby="period-title">
        <div className="section-head">
          <h2 id="period-title">Period progress</h2>
          <div className="section-meta">
            {period.status === "before" ? `Starts ${formatWeekRangeShort(PERIOD_START)}` : `Week ${period.week} of ${PERIOD_WEEKS} · vs weekly pace`}
          </div>
        </div>
        <PeriodProgress
          rows={kpis.map((k) => ({ kpi: k, total: periodTotal(byWeek, k.slug) }))}
          week={period.week}
          weeksElapsed={period.weeksElapsed}
          started={period.status !== "before"}
        />
      </section>

      <section className="section" aria-labelledby="trend-title">
        <div className="section-head">
          <h2 id="trend-title">Trend</h2>
          <div className="streak" title="Consecutive weeks hitting at least 80% of every weekly target">
            <svg className="streak-icon" viewBox="0 0 16 16" aria-hidden="true">
              <path fill="currentColor" d="M8.7 1.2c.2 1.8-.3 3-1.4 4.2-1.2 1.2-1.8 2.2-1.5 3.4.1.3.3.6.5.8C5.4 8.6 5 7.3 5 6.4c-1.4 1.6-2.2 3-2.2 4.6A5 5 0 0 0 8.2 16c2.9 0 5-2.2 5-5.3 0-2.6-1.5-4.5-4.5-9.5z" />
            </svg>
            {streak > 0 ? `${streak}-week streak` : "No streak yet"} · ≥80% of weekly targets
          </div>
        </div>
        <div className="trend-grid">
          {kpis.map((k) => (
            <article key={k.slug} className="card trend-card">
              <div className="trend-card-head">
                <h3>
                  <span className={`dot dot-${k.token}`} /> {k.shortName}
                </h3>
                <span className="section-meta">
                  Target {num(k.weeklyTarget)}
                  {k.suffix}
                </span>
              </div>
              <TrendChart kpi={k} values={weekStarts.map((ws) => valueOf(byWeek.get(ws), k.slug))} currentIndex={currentIndex} />
              <div className="trend-legend">
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: `var(--${k.token})` }} /> Logged
                </span>
                <span className="legend-item">
                  <span className="legend-line" /> Weekly target
                </span>
                <span className="legend-item">
                  <span className="legend-line dashed" /> 80% line
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="sunday-review" aria-labelledby="review-title">
        <div className="section-head">
          <h2 id="review-title">Sunday review</h2>
          <div className="section-meta">10–15 minutes · Week of {formatWeekRangeShort(period.currentWeekStart)}</div>
        </div>
        <ReviewForm key={period.currentWeekStart} weekStart={period.currentWeekStart} title={reviewTitle} entry={current} idPrefix="dash" />
      </section>
    </main>
  );
}
