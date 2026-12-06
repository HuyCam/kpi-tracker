import type { Metadata } from "next";
import Link from "next/link";
import { SetupBanner } from "@/components/SetupBanner";
import { BENCHMARK, PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { loadAppData } from "@/lib/data";
import { fmt, num, showsOnWeek, type Metric } from "@/lib/metrics";
import { hasReflection, REVIEW_QUESTIONS } from "@/lib/review";
import { loggedIn, meets, weekScore, weekStatus, type MetricFact } from "@/lib/score";
import { getPeriodState } from "@/lib/stats";
import { addDays, addWeeks, formatWeekRange, weekNumber, weekStartOf } from "@/lib/weeks";

export const metadata: Metadata = { title: "History · Weekly KPIs" };

function summary(metrics: Metric[], facts: MetricFact[], week: string, inProgress: boolean) {
  const habits = metrics.filter((metric) => metric.homeCadence === "week");
  const scored = habits.length > 0 ? habits : metrics;
  if (inProgress || scored.length === 0) return null;
  const end = addDays(week, 7);
  const result = (share: number) =>
    scored.every((metric) => {
      const score = weekScore(metric, facts, week);
      return meets(metric, score.value, score.target, share, loggedIn(facts, metric.id, week, end));
    });
  if (result(1)) return "Hit every weekly target.";
  if (result(BENCHMARK)) return "Met 80% of every weekly target.";
  const missed = scored
    .filter((metric) => {
      const score = weekScore(metric, facts, week);
      return !meets(metric, score.value, score.target, BENCHMARK, loggedIn(facts, metric.id, week, end));
    })
    .map((metric) => metric.name);
  return `Below 80% on ${missed.join(", ")}.`;
}

export default async function HistoryPage() {
  const data = await loadAppData();
  const period = getPeriodState();
  const metrics = data.metrics.filter(showsOnWeek);

  const lastWeek = period.status === "after" ? addWeeks(PERIOD_START, PERIOD_WEEKS - 1) : period.currentWeekStart;
  const weeks = new Set<string>();
  for (let w = lastWeek; w >= PERIOD_START; w = addWeeks(w, -1)) weeks.add(w);
  if (period.status === "before") weeks.add(period.currentWeekStart);
  data.reviews.forEach((review) => weeks.add(review.week_start));
  data.facts.forEach((fact) => weeks.add(weekStartOf(fact.occurredOn)));
  const ordered = [...weeks].sort().reverse();

  return (
    <main className="view is-active">
      <SetupBanner error={data.error} seeded={data.seeded} />
      <section className="section">
        <div className="section-head">
          <h2 style={{ textTransform: "none", fontSize: 20, letterSpacing: "-0.03em", color: "var(--text)" }}>History</h2>
          <div className="section-meta">
            {ordered.length} week{ordered.length === 1 ? "" : "s"}
          </div>
        </div>

        {ordered.length === 0 ? (
          <div className="card empty-state">No weeks yet. Log something on the dashboard to get started.</div>
        ) : (
          <div className="history-stack">
            {ordered.map((week) => {
              const review = data.reviews.find((item) => item.week_start === week);
              const inProgress = week === period.currentWeekStart;
              const n = weekNumber(week, PERIOD_START);
              const name = n >= 1 && n <= PERIOD_WEEKS ? `Week ${n}` : "Outside the period";
              const headline = summary(metrics, data.facts, week, inProgress);
              return (
                <article key={week} className="card history-week">
                  <div className="history-week-head">
                    <h3>
                      {name}
                      {inProgress ? " · In progress" : ""}
                    </h3>
                    <span className="when">{formatWeekRange(week)}</span>
                  </div>
                  <div className="mini-kpis">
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
                  <div className="reflection">
                    {headline ? <strong>{headline}</strong> : null}
                    {hasReflection(review) ? (
                      <dl>
                        {REVIEW_QUESTIONS.map((q) =>
                          review?.[q.name]?.trim() ? (
                            <div key={q.name}>
                              <dt>{q.label}</dt>
                              <dd>{review[q.name]}</dd>
                            </div>
                          ) : null,
                        )}
                      </dl>
                    ) : (
                      <>{headline ? " " : ""}Sunday review not saved yet.</>
                    )}
                  </div>
                  <div className="history-actions">
                    <Link href={`/log?week=${week}`}>Edit numbers</Link>
                    <Link href={`/review?week=${week}`}>{hasReflection(review) ? "Edit review" : "Write review"}</Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
