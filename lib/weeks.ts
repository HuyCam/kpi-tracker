/** Date helpers. All dates are plain calendar days ("YYYY-MM-DD") handled at UTC midnight,
 *  so there is no daylight-saving drift. Weeks start on Sunday. */

const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
}

export function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isISODate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseISO(value).getTime());
}

export function addDays(iso: string, days: number): string {
  return toISO(new Date(parseISO(iso).getTime() + days * DAY_MS));
}

export function addWeeks(iso: string, weeks: number): string {
  return addDays(iso, weeks * 7);
}

/** The Sunday on or before the given day. */
export function weekStartOf(iso: string): string {
  const d = parseISO(iso);
  return toISO(new Date(d.getTime() - d.getUTCDay() * DAY_MS));
}

export function isSunday(iso: string): boolean {
  return isISODate(iso) && parseISO(iso).getUTCDay() === 0;
}

/** Today's calendar date in the given IANA time zone. */
export function todayInTimeZone(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** 1-based week number of `weekStart` within a period that starts on `periodStart`. */
export function weekNumber(weekStart: string, periodStart: string): number {
  return Math.floor((parseISO(weekStart).getTime() - parseISO(periodStart).getTime()) / (7 * DAY_MS)) + 1;
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((parseISO(toIso).getTime() - parseISO(fromIso).getTime()) / DAY_MS);
}

/** "Nov 15–21, 2026", "Nov 29 – Dec 5, 2026", or "Dec 27, 2026 – Jan 2, 2027". */
export function formatWeekRange(weekStart: string): string {
  const a = parseISO(weekStart);
  const b = parseISO(addDays(weekStart, 6));
  const am = MONTHS[a.getUTCMonth()];
  const bm = MONTHS[b.getUTCMonth()];
  if (a.getUTCFullYear() !== b.getUTCFullYear()) {
    return `${am} ${a.getUTCDate()}, ${a.getUTCFullYear()} – ${bm} ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
  }
  if (am !== bm) {
    return `${am} ${a.getUTCDate()} – ${bm} ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
  }
  return `${am} ${a.getUTCDate()}–${b.getUTCDate()}, ${b.getUTCFullYear()}`;
}

/** Same as formatWeekRange without the year: "Nov 15–21". */
export function formatWeekRangeShort(weekStart: string): string {
  return formatWeekRange(weekStart).replace(/, \d{4}/g, "");
}

/** "Nov 2026 – Feb 2027" for the whole period. */
export function formatPeriod(periodStart: string, weeks: number): string {
  const a = parseISO(periodStart);
  const b = parseISO(addDays(periodStart, weeks * 7 - 1));
  return `${MONTHS[a.getUTCMonth()]} ${a.getUTCFullYear()} – ${MONTHS[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
}
