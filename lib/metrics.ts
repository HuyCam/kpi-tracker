import type { CSSProperties } from "react";
import type { Cadence } from "./weeks";

export type Aggregation = "sum" | "latest";
export type Direction = "at_least" | "at_most";

/** A metric definition. The target belongs to `homeCadence`. Week, month, quarter, and year scores are windows over the same logs. */
export type Metric = {
  id: string;
  name: string;
  unit: string;
  /** "h" for hours, otherwise blank. */
  suffix: string;
  aggregation: Aggregation;
  direction: Direction;
  homeCadence: Cadence;
  /** Target for one home period. */
  target: number;
  /** When true, and the home cadence is coarser than a week, this week's share shows on the weekly screen. */
  weeklyPace: boolean;
  /** How much one + tap adds. */
  step: number;
  decimals: number;
  sortOrder: number;
  /** Index into the --m0 … --m5 theme colors. */
  colorIndex: number;
};

export type MetricRow = {
  id: string;
  name: string | null;
  unit: string | null;
  aggregation: string | null;
  direction: string | null;
  home_cadence: string | null;
  target: number | string | null;
  weekly_pace: boolean | null;
  step: number | string | null;
  sort_order: number | null;
};

const COLOR_COUNT = 6;

export const DEFAULT_METRICS: Metric[] = [
  {
    id: "default-leetcode",
    name: "LeetCode",
    unit: "problems",
    suffix: "",
    aggregation: "sum",
    direction: "at_least",
    homeCadence: "week",
    target: 7,
    weeklyPace: true,
    step: 1,
    decimals: 0,
    sortOrder: 1,
    colorIndex: 0,
  },
  {
    id: "default-workout",
    name: "Workout",
    unit: "hours",
    suffix: "h",
    aggregation: "sum",
    direction: "at_least",
    homeCadence: "week",
    target: 3,
    weeklyPace: true,
    step: 0.5,
    decimals: 1,
    sortOrder: 2,
    colorIndex: 1,
  },
  {
    id: "default-english",
    name: "English speaking",
    unit: "sessions",
    suffix: "",
    aggregation: "sum",
    direction: "at_least",
    homeCadence: "week",
    target: 5,
    weeklyPace: true,
    step: 1,
    decimals: 0,
    sortOrder: 3,
    colorIndex: 2,
  },
];

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/** Weekly habits always appear. Coarser metrics appear when their weekly pace is turned on. */
export function showsOnWeek(metric: Metric): boolean {
  return metric.homeCadence === "week" || metric.weeklyPace;
}

export function suffixFor(unit: string): string {
  const u = unit.trim().toLowerCase();
  if (u === "hour" || u === "hours" || u === "h") return "h";
  return "";
}

export function decimalsFor(step: number): number {
  const rounded = Math.round(step * 100) / 100;
  if (Number.isInteger(rounded)) return 0;
  if (Number.isInteger(Math.round(rounded * 10))) return 1;
  return 2;
}

function numOr(value: number | string | null | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function metricFromRow(row: MetricRow, index: number): Metric {
  const step = numOr(row.step, 1);
  const target = numOr(row.target, 1);
  const unit = row.unit?.trim() || "units";
  const safeStep = step > 0 ? step : 1;
  return {
    id: row.id,
    name: row.name?.trim() || "Metric",
    unit,
    suffix: suffixFor(unit),
    aggregation: row.aggregation === "latest" ? "latest" : "sum",
    direction: row.direction === "at_most" ? "at_most" : "at_least",
    homeCadence:
      row.home_cadence === "month" || row.home_cadence === "quarter" || row.home_cadence === "year" || row.home_cadence === "week"
        ? row.home_cadence
        : "week",
    target: target > 0 ? target : 1,
    weeklyPace: Boolean(row.weekly_pace),
    step: safeStep,
    decimals: decimalsFor(safeStep),
    sortOrder: row.sort_order ?? index,
    colorIndex: index % COLOR_COUNT,
  };
}

export function decorateMetrics(rows: MetricRow[]): Metric[] {
  return [...rows]
    .map((row, index) => metricFromRow(row, index))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map((metric, index) => ({ ...metric, colorIndex: index % COLOR_COUNT }));
}

/** Theme color for charts and legend swatches. */
export function metricColor(metric: Metric): string {
  return `var(--m${metric.colorIndex % COLOR_COUNT})`;
}

export function metricStyle(metric: Metric): CSSProperties {
  return { ["--metric" as string]: metricColor(metric) };
}

/** Round up to a whole unit, ignoring floating-point noise (e.g. 48.0000001 -> 48). */
export function ceilUnit(value: number): number {
  return Math.ceil(value - 1e-9);
}

export function fmt(value: number, decimals: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (decimals) return rounded.toFixed(decimals);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** Plain number without forced decimals, e.g. 3 or 2.5. */
export function num(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
