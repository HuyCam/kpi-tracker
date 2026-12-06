import { BENCHMARK, MILESTONE_WEEKS, PERIOD_START, PERIOD_WEEKS, TIME_ZONE } from "./config";
import type { Metric } from "./metrics";
import { aggregate, loggedIn, meets, weekScore, type MetricFact } from "./score";
import { addDays, addWeeks, todayInTimeZone, weekNumber, weekStartOf } from "./weeks";

export type PeriodState = {
  periodStart: string;
  today: string;
  currentWeekStart: string;
  /** Raw week number of today (can be <1 before the period, >16 after it). */
  rawWeek: number;
  /** Week number clamped to 1..16 for display and pace math. */
  week: number;
  status: "before" | "active" | "after";
  /** Weeks counted toward pace so far (0 before the period starts). */
  weeksElapsed: number;
  daysLeftInWeek: number;
};

export function getPeriodState(now: Date = new Date()): PeriodState {
  const today = todayInTimeZone(TIME_ZONE, now);
  const currentWeekStart = weekStartOf(today);
  const rawWeek = weekNumber(currentWeekStart, PERIOD_START);
  const status = rawWeek < 1 ? "before" : rawWeek > PERIOD_WEEKS ? "after" : "active";
  const week = Math.min(Math.max(rawWeek, 1), PERIOD_WEEKS);
  const weeksElapsed = status === "before" ? 0 : status === "after" ? PERIOD_WEEKS : rawWeek;
  const dayOfWeek = new Date(`${today}T00:00:00Z`).getUTCDay();
  return {
    periodStart: PERIOD_START,
    today,
    currentWeekStart,
    rawWeek,
    week,
    status,
    weeksElapsed,
    daysLeftInWeek: 6 - dayOfWeek,
  };
}

/** Sundays of every week in the period, in order. */
export function periodWeekStarts(): string[] {
  return Array.from({ length: PERIOD_WEEKS }, (_, i) => addWeeks(PERIOD_START, i));
}

/** Sum (or latest reading) across the 16-week plan. Weekly habits use this for the plan bars. */
export function planTotal(metric: Metric, facts: MetricFact[]): number {
  return aggregate(metric, facts, PERIOD_START, addWeeks(PERIOD_START, PERIOD_WEEKS));
}

/** Consecutive weeks, ending now, where every weekly habit reached at least 80% of its target.
 *  The current week counts once it qualifies. An unfinished week never breaks the streak. */
export function computeStreak(metrics: Metric[], facts: MetricFact[], currentWeekStart: string): number {
  const habits = metrics.filter((metric) => metric.homeCadence === "week");
  if (habits.length === 0) return 0;

  const qualifies = (weekStart: string) => {
    const end = addDays(weekStart, 7);
    return habits.every((metric) => {
      const score = weekScore(metric, facts, weekStart);
      return meets(metric, score.value, score.target, BENCHMARK, loggedIn(facts, metric.id, weekStart, end));
    });
  };

  let streak = 0;
  let cursor = currentWeekStart;
  if (qualifies(cursor)) streak += 1;
  cursor = addWeeks(cursor, -1);
  for (let i = 0; i < 520; i++) {
    if (!qualifies(cursor)) break;
    streak += 1;
    cursor = addWeeks(cursor, -1);
  }
  return streak;
}

export { BENCHMARK, MILESTONE_WEEKS, PERIOD_WEEKS };
