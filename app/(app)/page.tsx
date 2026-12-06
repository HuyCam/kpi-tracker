import { HomeProgress, PeriodProgress } from "@/components/PeriodProgress";
import { ReviewForm } from "@/components/ReviewForm";
import { SetupBanner } from "@/components/SetupBanner";
import { ThisWeek } from "@/components/ThisWeek";
import { TrendChart } from "@/components/TrendChart";
import { PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { loadAppData } from "@/lib/data";
import { metricColor, showsOnWeek } from "@/lib/metrics";
import { aggregate, currentWeekScore, homeWindow } from "@/lib/score";
import { computeStreak, getPeriodState, periodWeekStarts, planTotal } from "@/lib/stats";
import { addDays, daysBetween, formatHomePeriod, formatWeekRange, formatWeekRangeShort, parseISO } from "@/lib/weeks";

export default async function DashboardPage() {
  const { metrics, facts, reviews, seeded, error } = await loadAppData();
  const period = getPeriodState();
  const weekStarts = periodWeekStarts();
  const currentIndex = period.status === "before" ? -1 : period.status === "after" ? PERIOD_WEEKS - 1 : period.rawWeek - 1;
  const habits = metrics.filter((metric) => metric.homeCadence === "week");
  const weekScreen = metrics.filter(showsOnWeek);
  const coarser = metrics.filter((metric) => metric.homeCadence !== "week");
  const streak = computeStreak(metrics, facts, period.currentWeekStart);
  const review = reviews.find((item) => item.week_start === period.currentWeekStart);

  const thisWeekScores = Object.fromEntries(
    weekScreen.map((metric) => [metric.id, currentWeekScore(metric, facts, period.currentWeekStart, period.today)]),
  );

  const homeRows = coarser.map((metric) => {
    const home = homeWindow(metric.homeCadence, period.today);
    const elapsedEnd = period.today < home.end ? addDays(period.today, 1) : home.end;
    const elapsed = Math.max(0, daysBetween(home.start, elapsedEnd));
    const days = daysBetween(home.start, home.end);
    return {
      metric,
      total: aggregate(metric, facts, home.start, home.end),
      expected: days ? (metric.target * elapsed) / days : 0,
      elapsed,
      days,
      label: formatHomePeriod(metric.homeCadence, home.start),
    };
  });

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
        <ThisWeek metrics={weekScreen} scores={thisWeekScores} />
      </section>

      {habits.length > 0 ? (
        <section className="section" aria-labelledby="period-title">
          <div className="section-head">
            <h2 id="period-title">Period progress</h2>
            <div className="section-meta">
              {period.status === "before" ? `Starts ${formatWeekRangeShort(PERIOD_START)}` : `Week ${period.week} of ${PERIOD_WEEKS} · vs weekly pace`}
            </div>
          </div>
          <PeriodProgress
            rows={habits.map((metric) => ({ metric, total: planTotal(metric, facts) }))}
            week={period.week}
            weeksElapsed={period.weeksElapsed}
            started={period.status !== "before"}
          />
        </section>
      ) : null}

      {homeRows.length > 0 ? (
        <section className="section" aria-labelledby="home-title">
          <div className="section-head">
            <h2 id="home-title">Current period</h2>
            <div className="section-meta">Month, quarter, and year targets · pace is days elapsed</div>
          </div>
          <HomeProgress rows={homeRows} />
        </section>
      ) : null}

      {habits.length > 0 ? (
        <section className="section" aria-labelledby="trend-title">
          <div className="section-head">
            <h2 id="trend-title">Trend</h2>
            <div className="streak" title="Consecutive weeks hitting at least 80% of every weekly habit">
              <svg className="streak-icon" viewBox="0 0 16 16" aria-hidden="true">
                <path fill="currentColor" d="M8.7 1.2c.2 1.8-.3 3-1.4 4.2-1.2 1.2-1.8 2.2-1.5 3.4.1.3.3.6.5.8C5.4 8.6 5 7.3 5 6.4c-1.4 1.6-2.2 3-2.2 4.6A5 5 0 0 0 8.2 16c2.9 0 5-2.2 5-5.3 0-2.6-1.5-4.5-4.5-9.5z" />
              </svg>
              {streak > 0 ? `${streak}-week streak` : "No streak yet"} · ≥80% of weekly habits
            </div>
          </div>
          <div className="trend-grid">
            {habits.map((metric) => (
              <article key={metric.id} className="card trend-card">
                <div className="trend-card-head">
                  <h3>
                    <span className="dot" style={{ background: metricColor(metric) }} /> {metric.name}
                  </h3>
                  <span className="section-meta">
                    Target {metric.target}
                    {metric.suffix} / week
                  </span>
                </div>
                <TrendChart
                  metric={metric}
                  values={weekStarts.map((weekStart) => aggregate(metric, facts, weekStart, addDays(weekStart, 7)))}
                  currentIndex={currentIndex}
                />
                <div className="trend-legend">
                  <span className="legend-item">
                    <span className="legend-swatch" style={{ background: metricColor(metric) }} /> Logged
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
      ) : null}

      <section className="section" id="sunday-review" aria-labelledby="review-title">
        <div className="section-head">
          <h2 id="review-title">Sunday review</h2>
          <div className="section-meta">10–15 minutes · Week of {formatWeekRangeShort(period.currentWeekStart)}</div>
        </div>
        <ReviewForm key={period.currentWeekStart} weekStart={period.currentWeekStart} title={reviewTitle} entry={review} idPrefix="dash" />
      </section>
    </main>
  );
}
