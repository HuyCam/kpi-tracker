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

export type Cadence = "week" | "month" | "quarter" | "year";

export function isCadence(value: unknown): value is Cadence {
  return value === "week" || value === "month" || value === "quarter" || value === "year";
}

/** First day of the home period that contains `iso`. */
export function cadenceStart(cadence: Cadence, iso: string): string {
  const d = parseISO(iso);
  if (cadence === "week") return weekStartOf(iso);
  if (cadence === "month") return toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)));
  if (cadence === "quarter") {
    const month = Math.floor(d.getUTCMonth() / 3) * 3;
    return toISO(new Date(Date.UTC(d.getUTCFullYear(), month, 1)));
  }
  return toISO(new Date(Date.UTC(d.getUTCFullYear(), 0, 1)));
}

/** Exclusive end of a home period. `start` must be that period's first day. */
export function cadenceEnd(cadence: Cadence, start: string): string {
  const d = parseISO(start);
  if (cadence === "week") return addDays(start, 7);
  if (cadence === "month") return toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)));
  if (cadence === "quarter") return toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 3, 1)));
  return toISO(new Date(Date.UTC(d.getUTCFullYear() + 1, 0, 1)));
}

/** "December 2026", "Q4 2026", "2026", or a week range. */
export function formatHomePeriod(cadence: Cadence, start: string): string {
  const d = parseISO(start);
  if (cadence === "month") return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  if (cadence === "quarter") return `Q${Math.floor(d.getUTCMonth() / 3) + 1} ${d.getUTCFullYear()}`;
  if (cadence === "year") return String(d.getUTCFullYear());
  return formatWeekRange(start);
}

/** "Nov 2026 – Feb 2027" for the whole period. */
export function formatPeriod(periodStart: string, weeks: number): string {
  const a = parseISO(periodStart);
  const b = parseISO(addDays(periodStart, weeks * 7 - 1));
  return `${MONTHS[a.getUTCMonth()]} ${a.getUTCFullYear()} – ${MONTHS[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
}
