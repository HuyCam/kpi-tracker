import { ENTRY_COLUMN, type Kpi, type KpiSlug } from "./kpi";

export type WeeklyEntry = {
  week_start: string;
  leetcode: number;
  workout_hours: number;
  english_sessions: number;
  reflect_targets: string | null;
  reflect_consistency: string | null;
  reflect_progress: string | null;
  adjustment: string | null;
  reviewed_at: string | null;
  updated_at: string | null;
};

export const ENTRY_SELECT =
  "week_start, leetcode, workout_hours, english_sessions, reflect_targets, reflect_consistency, reflect_progress, adjustment, reviewed_at, updated_at";

type RawEntry = Partial<Record<keyof WeeklyEntry, unknown>>;

export function normalizeEntry(raw: RawEntry): WeeklyEntry {
  const n = (v: unknown) => {
    const x = Number(v);
    return Number.isFinite(x) ? x : 0;
  };
  const s = (v: unknown) => (typeof v === "string" ? v : null);
  return {
    week_start: String(raw.week_start),
    leetcode: n(raw.leetcode),
    workout_hours: n(raw.workout_hours),
    english_sessions: n(raw.english_sessions),
    reflect_targets: s(raw.reflect_targets),
    reflect_consistency: s(raw.reflect_consistency),
    reflect_progress: s(raw.reflect_progress),
    adjustment: s(raw.adjustment),
    reviewed_at: s(raw.reviewed_at),
    updated_at: s(raw.updated_at),
  };
}

export function emptyEntry(weekStart: string): WeeklyEntry {
  return normalizeEntry({ week_start: weekStart });
}

export function valueOf(entry: WeeklyEntry | undefined, slug: KpiSlug): number {
  if (!entry) return 0;
  return entry[ENTRY_COLUMN[slug]];
}

export function hasReflection(entry: WeeklyEntry | undefined): boolean {
  if (!entry) return false;
  return [entry.reflect_targets, entry.reflect_consistency, entry.reflect_progress, entry.adjustment].some(
    (v) => (v ?? "").trim().length > 0,
  );
}

/** True when every KPI reached at least `share` of its weekly target. */
export function meetsAll(entry: WeeklyEntry | undefined, kpis: Kpi[], share: number): boolean {
  return kpis.every((k) => valueOf(entry, k.slug) >= k.weeklyTarget * share - 1e-9);
}
