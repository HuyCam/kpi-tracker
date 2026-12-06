import type { Metadata } from "next";
import { ReviewForm } from "@/components/ReviewForm";
import { SetupBanner } from "@/components/SetupBanner";
import { WeekNav } from "@/components/WeekNav";
import { PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { loadAppData } from "@/lib/data";
import { fmt, num, showsOnWeek } from "@/lib/metrics";
import { loggedIn, weekScore, weekStatus } from "@/lib/score";
import { getPeriodState } from "@/lib/stats";
import { resolveWeekParam } from "@/lib/weekParam";
import { addDays, formatWeekRange, weekNumber } from "@/lib/weeks";

export const metadata: Metadata = { title: "Sunday review · Weekly KPIs" };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ week?: string | string[] }> }) {
  const [{ week: raw }, data] = await Promise.all([searchParams, loadAppData()]);
  const period = getPeriodState();
  const { week, prevWeek, nextWeek } = resolveWeekParam(raw, period.currentWeekStart);
  const review = data.reviews.find((item) => item.week_start === week);
  const n = weekNumber(week, PERIOD_START);
  const inPeriod = n >= 1 && n <= PERIOD_WEEKS;
  const title = inPeriod ? `Week ${n} reflection` : "Reflection";
  const metrics = data.metrics.filter(showsOnWeek);
  const inProgress = week === period.currentWeekStart;

  return (
    <main className="view is-active">
      <SetupBanner error={data.error} seeded={data.seeded} />
      <section className="section">
        <div className="card log-hero">
          <h2>Sunday review</h2>
          <p>10–15 minutes. Look at the numbers, then answer the four questions.</p>
          <WeekNav
            basePath="/review"
            label={`${inPeriod ? `Week ${n}` : "Outside the period"}${inProgress ? " · This week" : ""}`}
            sublabel={formatWeekRange(week)}
            prevWeek={prevWeek}
            nextWeek={nextWeek}
          />
        </div>
      </section>

      <section className="section">
        <div className="mini-kpis" style={{ marginBottom: 14 }}>
          {metrics.map((metric) => {
            const score = weekScore(metric, data.facts, week);
            const cls = weekStatus(metric, score.value, score.target, inProgress, loggedIn(data.facts, metric.id, week, addDays(week, 7)));
            return (
              <div key={metric.id} className={`mini-kpi ${cls}`}>
                <div className="name">{metric.name}</div>
                <div className="val">
                  {fmt(score.value, metric.decimals)} / {num(score.target)}
                  {metric.suffix}
                </div>
              </div>
            );
          })}
        </div>
        <ReviewForm key={week} weekStart={week} title={title} entry={review} idPrefix="review" />
      </section>
    </main>
  );
}
