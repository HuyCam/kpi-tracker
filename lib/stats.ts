import { BENCHMARK, MILESTONE_WEEKS, PERIOD_START, PERIOD_WEEKS, TIME_ZONE } from "./config";
import { meetsAll, valueOf, type WeeklyEntry } from "./entries";
import type { Kpi, KpiSlug } from "./kpi";
import { addWeeks, todayInTimeZone, weekNumber, weekStartOf } from "./weeks";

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

export function indexEntries(entries: WeeklyEntry[]): Map<string, WeeklyEntry> {
  return new Map(entries.map((e) => [e.week_start, e]));
}

export function periodTotal(entries: Map<string, WeeklyEntry>, slug: KpiSlug, upToWeek = PERIOD_WEEKS): number {
  let total = 0;
  periodWeekStarts()
    .slice(0, upToWeek)
    .forEach((ws) => {
      total += valueOf(entries.get(ws), slug);
    });
  return Math.round(total * 10) / 10;
}

/** Consecutive weeks (ending now) where every KPI reached >= 80% of its weekly target.
 *  The current week only counts once it qualifies; an unfinished week never breaks the streak. */
export function computeStreak(entries: Map<string, WeeklyEntry>, kpis: Kpi[], currentWeekStart: string): number {
  let streak = 0;
  let cursor = currentWeekStart;
  if (meetsAll(entries.get(cursor), kpis, BENCHMARK)) streak += 1;
  cursor = addWeeks(cursor, -1);
  // Walk back through prior weeks (bounded so a bad date can't loop forever).
  for (let i = 0; i < 520; i++) {
    if (!meetsAll(entries.get(cursor), kpis, BENCHMARK)) break;
    streak += 1;
    cursor = addWeeks(cursor, -1);
  }
  return streak;
}

export { BENCHMARK, MILESTONE_WEEKS, PERIOD_WEEKS };
