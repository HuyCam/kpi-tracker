import type { Metadata } from "next";
import { ReviewForm } from "@/components/ReviewForm";
import { SetupBanner } from "@/components/SetupBanner";
import { WeekNav } from "@/components/WeekNav";
import { PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { loadAppData } from "@/lib/data";
import { valueOf } from "@/lib/entries";
import { fmt, num } from "@/lib/kpi";
import { getPeriodState } from "@/lib/stats";
import { resolveWeekParam } from "@/lib/weekParam";
import { formatWeekRange, weekNumber } from "@/lib/weeks";

export const metadata: Metadata = { title: "Sunday review · Weekly KPIs" };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ week?: string | string[] }> }) {
  const [{ week: raw }, data] = await Promise.all([searchParams, loadAppData()]);
  const period = getPeriodState();
  const { week, prevWeek, nextWeek } = resolveWeekParam(raw, period.currentWeekStart);
  const entry = data.entries.find((e) => e.week_start === week);
  const n = weekNumber(week, PERIOD_START);
  const inPeriod = n >= 1 && n <= PERIOD_WEEKS;
  const title = inPeriod ? `Week ${n} reflection` : "Reflection";

  return (
    <main className="view is-active">
      <SetupBanner error={data.error} seeded={data.seeded} />
      <section className="section">
        <div className="card log-hero">
          <h2>Sunday review</h2>
          <p>10–15 minutes. Look at the numbers, then answer the four questions.</p>
          <WeekNav
            basePath="/review"
            label={`${inPeriod ? `Week ${n}` : "Outside the period"}${week === period.currentWeekStart ? " · This week" : ""}`}
            sublabel={formatWeekRange(week)}
            prevWeek={prevWeek}
            nextWeek={nextWeek}
          />
        </div>
      </section>

      <section className="section">
        <div className="mini-kpis" style={{ marginBottom: 14 }}>
          {data.kpis.map((k) => {
            const v = valueOf(entry, k.slug);
            const cls = v >= k.weeklyTarget ? "is-met" : week === period.currentWeekStart ? "is-open" : v >= k.weeklyTarget * 0.8 ? "is-partial" : "is-miss";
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
        <ReviewForm key={week} weekStart={week} title={title} entry={entry} idPrefix="review" />
      </section>
    </main>
  );
}
