import { parseISO, toISO, weekStartOf } from "./weeks";

/** Total length of the plan and the earlier milestone, in weeks. */
export const PERIOD_WEEKS = 16;
export const MILESTONE_WEEKS = 12;
/** Consistency benchmark: aim for at least this share of every target. */
export const BENCHMARK = 0.8;

const DEFAULT_PERIOD_START = "2026-11-08";
const DEFAULT_TIME_ZONE = "America/Chicago";

function resolvePeriodStart(raw: string | undefined): string {
  const value = (raw ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(parseISO(value).getTime())) {
    return DEFAULT_PERIOD_START;
  }
  // Weeks run Sunday to Saturday. If the configured date isn't a Sunday, snap back to the Sunday before.
  return weekStartOf(toISO(parseISO(value)));
}

function resolveTimeZone(raw: string | undefined): string {
  const value = (raw ?? "").trim() || DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

// NEXT_PUBLIC_* values must be referenced literally so Next.js can inline them.
export const PERIOD_START = resolvePeriodStart(process.env.NEXT_PUBLIC_PERIOD_START);
export const TIME_ZONE = resolveTimeZone(process.env.NEXT_PUBLIC_TIME_ZONE);
export const OWNER_EMAIL = (process.env.NEXT_PUBLIC_OWNER_EMAIL ?? "").trim();
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
