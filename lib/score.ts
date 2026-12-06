import { BENCHMARK } from "./config";
import type { Metric } from "./metrics";
import { addDays, cadenceEnd, cadenceStart, daysBetween, type Cadence } from "./weeks";

export type MetricFact = {
  id: string;
  metricId: string;
  occurredOn: string;
  amount: number;
  createdAt: string;
};

export function normalizeFact(raw: Record<string, unknown>): MetricFact {
  const amount = Number(raw.amount);
  return {
    id: String(raw.id),
    metricId: String(raw.metric_id),
    occurredOn: String(raw.occurred_on).slice(0, 10),
    amount: Number.isFinite(amount) ? amount : 0,
    createdAt: typeof raw.created_at === "string" ? raw.created_at : "",
  };
}

function inWindow(fact: MetricFact, metricId: string, start: string, end: string): boolean {
  return fact.metricId === metricId && fact.occurredOn >= start && fact.occurredOn < end;
}

export function loggedIn(facts: MetricFact[], metricId: string, start: string, end: string): boolean {
  return facts.some((fact) => inWindow(fact, metricId, start, end));
}

/** Sum of facts in [start, end), or the latest reading in that window. */
export function aggregate(metric: Metric, facts: MetricFact[], start: string, end: string): number {
  const rows = facts.filter((fact) => inWindow(fact, metric.id, start, end));
  if (metric.aggregation === "latest") {
    if (rows.length === 0) return 0;
    const latest = [...rows].sort((a, b) => a.occurredOn.localeCompare(b.occurredOn) || a.createdAt.localeCompare(b.createdAt)).at(-1);
    return latest?.amount ?? 0;
  }
  const sum = rows.reduce((total, fact) => total + fact.amount, 0);
  return Math.round(sum * 100) / 100;
}

export function homeWindow(cadence: Cadence, day: string): { start: string; end: string } {
  const start = cadenceStart(cadence, day);
  return { start, end: cadenceEnd(cadence, start) };
}

/** Inclusive overlap of two half-open ranges, in days. */
export function overlapDays(a0: string, a1: string, b0: string, b1: string): number {
  const start = a0 > b0 ? a0 : b0;
  const end = a1 < b1 ? a1 : b1;
  if (start >= end) return 0;
  return daysBetween(start, end);
}

/**
 * Score for the weekly rings. Weekly habits use the whole Sunday–Saturday week.
 * A coarser metric uses only the days that fall in today's home period, and the
 * target is that period's target times those days over the length of the period.
 */
export function currentWeekScore(metric: Metric, facts: MetricFact[], weekStart: string, today: string): { value: number; target: number } {
  const weekEnd = addDays(weekStart, 7);
  if (metric.homeCadence === "week") {
    return { value: aggregate(metric, facts, weekStart, weekEnd), target: metric.target };
  }
  const home = homeWindow(metric.homeCadence, today);
  const start = weekStart > home.start ? weekStart : home.start;
  const end = weekEnd < home.end ? weekEnd : home.end;
  const days = overlapDays(weekStart, weekEnd, home.start, home.end);
  const periodDays = daysBetween(home.start, home.end);
  const target = periodDays ? Math.round((metric.target * days * 100) / periodDays) / 100 : 0;
  return { value: start < end ? aggregate(metric, facts, start, end) : 0, target };
}

/**
 * Full Sunday–Saturday total. The pace target is the home target spread across
 * each day of the week, so a week that crosses a month boundary picks up both months.
 */
export function weekScore(metric: Metric, facts: MetricFact[], weekStart: string): { value: number; target: number } {
  const weekEnd = addDays(weekStart, 7);
  const value = aggregate(metric, facts, weekStart, weekEnd);
  if (metric.homeCadence === "week") return { value, target: metric.target };
  let target = 0;
  for (let i = 0; i < 7; i++) {
    const home = homeWindow(metric.homeCadence, addDays(weekStart, i));
    const periodDays = daysBetween(home.start, home.end);
    if (periodDays) target += metric.target / periodDays;
  }
  return { value, target: Math.round(target * 100) / 100 };
}

export function meets(metric: Metric, value: number, target: number, share: number, logged: boolean): boolean {
  if (!(target > 0)) return false;
  if (metric.direction === "at_most") {
    if (!logged) return false;
    return value <= target + 1e-9;
  }
  return value + 1e-9 >= target * share;
}

export type WeekStatus = "is-met" | "is-open" | "is-partial" | "is-miss";

/** Tile color for a week that is still open or already closed. */
export function weekStatus(metric: Metric, value: number, target: number, inProgress: boolean, logged: boolean): WeekStatus {
  if (meets(metric, value, target, 1, logged)) return "is-met";
  if (inProgress) return "is-open";
  if (meets(metric, value, target, BENCHMARK, logged)) return "is-partial";
  return "is-miss";
}
