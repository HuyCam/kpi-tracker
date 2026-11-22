import type { Metadata } from "next";
import Link from "next/link";
import { SetupBanner } from "@/components/SetupBanner";
import { BENCHMARK, PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { loadAppData } from "@/lib/data";
import { hasReflection, meetsAll, valueOf, type WeeklyEntry } from "@/lib/entries";
import { fmt, num, type Kpi } from "@/lib/kpi";
import { REVIEW_QUESTIONS } from "@/lib/review";
import { getPeriodState, indexEntries } from "@/lib/stats";
import { addWeeks, formatWeekRange, weekNumber } from "@/lib/weeks";

export const metadata: Metadata = { title: "History · Weekly KPIs" };

function summary(entry: WeeklyEntry | undefined, kpis: Kpi[], inProgress: boolean) {
  if (inProgress) return null;
  if (meetsAll(entry, kpis, 1)) return "Hit every target.";
  if (meetsAll(entry, kpis, BENCHMARK)) return "Met 80% of every target.";
  const missed = kpis.filter((k) => valueOf(entry, k.slug) < k.weeklyTarget * BENCHMARK - 1e-9).map((k) => k.shortName);
  return `Below 80% on ${missed.join(", ")}.`;
}

export default async function HistoryPage() {
  const data = await loadAppData();
  const period = getPeriodState();
  const byWeek = indexEntries(data.entries);

  // Every week from the current one back to the period start, plus any older logged weeks.
  const lastWeek = period.status === "after" ? addWeeks(PERIOD_START, PERIOD_WEEKS - 1) : period.currentWeekStart;
  const weeks = new Set<string>();
  for (let w = lastWeek; w >= PERIOD_START; w = addWeeks(w, -1)) weeks.add(w);
  if (period.status === "before") weeks.add(period.currentWeekStart);
  data.entries.forEach((e) => weeks.add(e.week_start));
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
              const entry = byWeek.get(week);
              const inProgress = week === period.currentWeekStart;
              const n = weekNumber(week, PERIOD_START);
              const name = n >= 1 && n <= PERIOD_WEEKS ? `Week ${n}` : "Outside the period";
              const headline = summary(entry, data.kpis, inProgress);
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
                    {data.kpis.map((k) => {
                      const v = valueOf(entry, k.slug);
                      const cls = v >= k.weeklyTarget - 1e-9 ? "is-met" : inProgress ? "is-open" : v >= k.weeklyTarget * BENCHMARK - 1e-9 ? "is-partial" : "is-miss";
                      return (
                        <div key={k.slug} className={`mini-kpi ${cls}`}>
                          <div className="name">{k.shortName}</div>
                          <div className="val">
                            {fmt(v, k.decimals)} / {num(k.weeklyTarget)}
                            {k.suffix}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="reflection">
                    {headline ? <strong>{headline}</strong> : null}
                    {hasReflection(entry) ? (
                      <dl>
                        {REVIEW_QUESTIONS.map((q) =>
                          entry?.[q.name]?.trim() ? (
                            <div key={q.name}>
                              <dt>{q.label}</dt>
                              <dd>{entry[q.name]}</dd>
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
                    <Link href={`/review?week=${week}`}>{hasReflection(entry) ? "Edit review" : "Write review"}</Link>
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
