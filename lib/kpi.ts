import { BENCHMARK, MILESTONE_WEEKS, PERIOD_WEEKS } from "./config";

export const KPI_SLUGS = ["leetcode", "workout", "english"] as const;
export type KpiSlug = (typeof KPI_SLUGS)[number];

export function isKpiSlug(value: unknown): value is KpiSlug {
  return typeof value === "string" && (KPI_SLUGS as readonly string[]).includes(value);
}

/** Which weekly_entries column holds each KPI. */
export const ENTRY_COLUMN = {
  leetcode: "leetcode",
  workout: "workout_hours",
  english: "english_sessions",
} as const satisfies Record<KpiSlug, string>;

export type Kpi = {
  slug: KpiSlug;
  /** Full name, e.g. "English speaking". */
  name: string;
  /** Compact name for cards, e.g. "English". */
  shortName: string;
  /** Plural noun: problems / hours / sessions. */
  unit: string;
  /** Suffix shown after numbers: "" or "h". */
  suffix: string;
  weeklyTarget: number;
  /** How much one tap of the quick-log button adds. */
  step: number;
  decimals: number;
  /** Hex color stored in the DB. The UI uses the theme-aware CSS variable for the slug. */
  color: string;
  sortOrder: number;
  /** Short CSS token used by the design: lc / wo / en. */
  token: "lc" | "wo" | "en";
};

export const DEFAULT_KPIS: Kpi[] = [
  {
    slug: "leetcode",
    name: "LeetCode",
    shortName: "LeetCode",
    unit: "problems",
    suffix: "",
    weeklyTarget: 7,
    step: 1,
    decimals: 0,
    color: "#5b5ce6",
    sortOrder: 1,
    token: "lc",
  },
  {
    slug: "workout",
    name: "Workout",
    shortName: "Workout",
    unit: "hours",
    suffix: "h",
    weeklyTarget: 3,
    step: 0.5,
    decimals: 1,
    color: "#0e9f6e",
    sortOrder: 2,
    token: "wo",
  },
  {
    slug: "english",
    name: "English speaking",
    shortName: "English",
    unit: "sessions",
    suffix: "",
    weeklyTarget: 5,
    step: 1,
    decimals: 0,
    color: "#d97706",
    sortOrder: 3,
    token: "en",
  },
];

export type KpiRow = {
  slug: string;
  name: string | null;
  unit: string | null;
  weekly_target: number | string | null;
  color: string | null;
  sort_order: number | null;
  log_step?: number | string | null;
};

/** Overlay rows from the `kpis` table on the defaults. Unknown slugs are ignored;
 *  if the table hasn't been seeded yet, the defaults are used as-is. */
export function mergeKpis(rows: KpiRow[] | null | undefined): Kpi[] {
  const bySlug = new Map((rows ?? []).map((r) => [r.slug, r]));
  return DEFAULT_KPIS.map((base) => {
    const row = bySlug.get(base.slug);
    if (!row) return base;
    const weekly = Number(row.weekly_target);
    const step = Number(row.log_step);
    return {
      ...base,
      name: row.name?.trim() || base.name,
      unit: row.unit?.trim() || base.unit,
      weeklyTarget: Number.isFinite(weekly) && weekly > 0 ? weekly : base.weeklyTarget,
      step: Number.isFinite(step) && step > 0 ? step : base.step,
      color: row.color || base.color,
      sortOrder: row.sort_order ?? base.sortOrder,
    };
  }).sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Round up to a whole unit, ignoring floating-point noise (e.g. 48.0000001 -> 48). */
export function ceilUnit(value: number): number {
  return Math.ceil(value - 1e-9);
}

export function periodTargets(kpi: Kpi) {
  const t12 = kpi.weeklyTarget * MILESTONE_WEEKS;
  const t16 = kpi.weeklyTarget * PERIOD_WEEKS;
  return {
    t12,
    t16,
    p80_12: ceilUnit(t12 * BENCHMARK),
    p80_16: ceilUnit(t16 * BENCHMARK),
  };
}

export function fmt(value: number, decimals: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (decimals) return rounded.toFixed(decimals);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** Plain number without forced decimals, e.g. 3 or 2.5 (used in targets like "of 3h"). */
export function num(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
