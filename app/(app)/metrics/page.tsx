import type { Metadata } from "next";
import { MetricForm } from "@/components/MetricForm";
import { SetupBanner } from "@/components/SetupBanner";
import { loadAppData } from "@/lib/data";
import { metricStyle, num } from "@/lib/metrics";

export const metadata: Metadata = { title: "Metrics · Weekly KPIs" };

function placeLabel(homeCadence: string, weeklyPace: boolean) {
  if (homeCadence === "week" || weeklyPace) return "On This week";
  return "Current period";
}

export default async function MetricsPage() {
  const data = await loadAppData();

  return (
    <main className="view is-active">
      <SetupBanner error={data.error} seeded={data.seeded} />
      <section className="section">
        <div className="card log-hero">
          <h2>Metrics</h2>
          <p>One target per metric. The home cadence is the period you score. Every log is a date, and the wider horizons add those dates up.</p>
        </div>
      </section>

      <section className="section">
        {data.seeded ? (
          <div className="log-stack">
            {data.metrics.map((metric) => (
              <article key={metric.id} className="card log-kpi" style={metricStyle(metric)}>
                <div className="left">
                  <div className="kpi-name">
                    <span className="dot" /> {metric.name}
                  </div>
                  <div className="target">
                    {num(metric.target)} {metric.unit} / {metric.homeCadence}
                    {metric.aggregation === "latest" ? " · latest reading" : ""}
                    {metric.direction === "at_most" ? " · at most" : ""}
                  </div>
                </div>
                <div className="section-meta">{placeLabel(metric.homeCadence, metric.weeklyPace)}</div>
              </article>
            ))}
          </div>
        ) : (
          <div className="banner" role="status">
            <div>
              <strong>LeetCode, Workout, and English are not saved yet.</strong> Saving a metric here also writes those three habits to the database.
            </div>
          </div>
        )}
      </section>

      <section className="section">
        <MetricForm />
      </section>
    </main>
  );
}
