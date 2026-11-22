import { PERIOD_START } from "./config";
import { addWeeks, isSunday, weekStartOf, isISODate } from "./weeks";

/** Resolve ?week= to a Sunday between the period start (or earlier current week) and the current week. */
export function resolveWeekParam(raw: string | string[] | undefined, currentWeekStart: string) {
  const min = currentWeekStart < PERIOD_START ? currentWeekStart : PERIOD_START;
  const max = currentWeekStart;
  let week = typeof raw === "string" && isISODate(raw) ? weekStartOf(raw) : currentWeekStart;
  if (!isSunday(week)) week = currentWeekStart;
  if (week < min) week = min;
  if (week > max) week = max;
  const prev = addWeeks(week, -1);
  const next = addWeeks(week, 1);
  return {
    week,
    prevWeek: prev >= min ? prev : null,
    nextWeek: next <= max ? next : null,
  };
}
