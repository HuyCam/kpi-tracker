import type { Metadata } from "next";
import { LogEditor } from "@/components/LogEditor";
import { SetupBanner } from "@/components/SetupBanner";
import { WeekNav } from "@/components/WeekNav";
import { PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { loadAppData } from "@/lib/data";
import { showsOnWeek } from "@/lib/metrics";
import { weekScore } from "@/lib/score";
import { getPeriodState } from "@/lib/stats";
import { resolveWeekParam } from "@/lib/weekParam";
import { formatWeekRange, weekNumber } from "@/lib/weeks";

export const metadata: Metadata = { title: "Log · Weekly KPIs" };

function weekLabel(week: string, current: string) {
  const n = weekNumber(week, PERIOD_START);
  const base = n >= 1 && n <= PERIOD_WEEKS ? `Week ${n}` : "Outside the period";
  return week === current ? `${base} · This week` : base;
}

export default async function LogPage({ searchParams }: { searchParams: Promise<{ week?: string | string[] }> }) {
  const [{ week: raw }, data] = await Promise.all([searchParams, loadAppData()]);
  const period = getPeriodState();
  const { week, prevWeek, nextWeek } = resolveWeekParam(raw, period.currentWeekStart);
  const metrics = data.metrics.filter(showsOnWeek);
  const scores = metrics.map((metric) => ({ metric, score: weekScore(metric, data.facts, week) }));
  const fingerprint = scores.map(({ score }) => score.value).join(",");

  return (
    <main className="view is-active">
      <SetupBanner error={data.error} seeded={data.seeded} />
      <section className="section">
        <div className="card log-hero">
          <h2>Log</h2>
          <p>Set the exact total of logs dated in this week. Saving writes one adjustment so the total matches.</p>
          <WeekNav basePath="/log" label={weekLabel(week, period.currentWeekStart)} sublabel={formatWeekRange(week)} prevWeek={prevWeek} nextWeek={nextWeek} />
        </div>
      </section>
      <LogEditor
        key={`${week}-${fingerprint}`}
        metrics={metrics}
        weekStart={week}
        values={Object.fromEntries(scores.map(({ metric, score }) => [metric.id, score.value]))}
        targets={Object.fromEntries(scores.map(({ metric, score }) => [metric.id, score.target]))}
      />
    </main>
  );
}
