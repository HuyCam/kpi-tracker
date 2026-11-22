import type { Metadata } from "next";
import { LogEditor } from "@/components/LogEditor";
import { SetupBanner } from "@/components/SetupBanner";
import { WeekNav } from "@/components/WeekNav";
import { PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { loadAppData } from "@/lib/data";
import { valueOf } from "@/lib/entries";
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
  const entry = data.entries.find((e) => e.week_start === week);

  return (
    <main className="view is-active">
      <SetupBanner error={data.error} seeded={data.seeded} />
      <section className="section">
        <div className="card log-hero">
          <h2>Log</h2>
          <p>Set the exact totals for any week. Quick +1 buttons are on the dashboard.</p>
          <WeekNav basePath="/log" label={weekLabel(week, period.currentWeekStart)} sublabel={formatWeekRange(week)} prevWeek={prevWeek} nextWeek={nextWeek} />
        </div>
      </section>
      <LogEditor
        key={`${week}-${entry?.updated_at ?? "new"}`}
        kpis={data.kpis}
        weekStart={week}
        values={{
          leetcode: valueOf(entry, "leetcode"),
          workout: valueOf(entry, "workout"),
          english: valueOf(entry, "english"),
        }}
      />
    </main>
  );
}
