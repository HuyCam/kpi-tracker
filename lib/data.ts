import "server-only";
import { decorateMetrics, DEFAULT_METRICS, type Metric, type MetricRow } from "./metrics";
import { normalizeReview, type WeeklyReview } from "./review";
import { normalizeFact, type MetricFact } from "./score";
import { createClient } from "./supabase/server";

export type AppData = {
  metrics: Metric[];
  facts: MetricFact[];
  reviews: WeeklyReview[];
  /** False when the metrics table has no rows yet (built-in defaults are shown). */
  seeded: boolean;
  error: string | null;
};

const METRIC_SELECT = "id, name, unit, aggregation, direction, home_cadence, target, weekly_pace, step, sort_order";
const FACT_SELECT = "id, metric_id, occurred_on, amount, created_at";
const REVIEW_SELECT = "week_start, reflect_targets, reflect_consistency, reflect_progress, adjustment, reviewed_at";

/** Loads the signed-in user's metric definitions, logs, and Sunday reviews. */
export async function loadAppData(): Promise<AppData> {
  try {
    const supabase = await createClient();
    const [metricRes, factRes, reviewRes] = await Promise.all([
      supabase.from("metrics").select(METRIC_SELECT).order("sort_order"),
      supabase.from("metric_facts").select(FACT_SELECT).order("occurred_on", { ascending: true }),
      supabase.from("weekly_reviews").select(REVIEW_SELECT).order("week_start", { ascending: true }),
    ]);
    const error = metricRes.error?.message ?? factRes.error?.message ?? reviewRes.error?.message ?? null;
    const rows = (metricRes.data ?? []) as MetricRow[];
    return {
      metrics: rows.length ? decorateMetrics(rows) : DEFAULT_METRICS,
      facts: (factRes.data ?? []).map((row) => normalizeFact(row as Record<string, unknown>)),
      reviews: (reviewRes.data ?? []).map((row) => normalizeReview(row as Record<string, unknown>)),
      seeded: rows.length > 0,
      error,
    };
  } catch (e) {
    return {
      metrics: DEFAULT_METRICS,
      facts: [],
      reviews: [],
      seeded: false,
      error: e instanceof Error ? e.message : "Could not reach Supabase.",
    };
  }
}
