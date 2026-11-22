import "server-only";
import { ENTRY_SELECT, normalizeEntry, type WeeklyEntry } from "./entries";
import { mergeKpis, type Kpi, type KpiRow } from "./kpi";
import { createClient } from "./supabase/server";

export type AppData = {
  kpis: Kpi[];
  entries: WeeklyEntry[];
  /** False when the kpis table has no rows yet (defaults are used). */
  seeded: boolean;
  error: string | null;
};

/** Loads the signed-in user's KPIs and every weekly entry (a few dozen rows at most). */
export async function loadAppData(): Promise<AppData> {
  try {
    const supabase = await createClient();
    const [kpiRes, entryRes] = await Promise.all([
      supabase.from("kpis").select("slug, name, unit, weekly_target, color, sort_order, log_step").order("sort_order"),
      supabase.from("weekly_entries").select(ENTRY_SELECT).order("week_start", { ascending: true }),
    ]);
    const error = kpiRes.error?.message ?? entryRes.error?.message ?? null;
    const rows = (kpiRes.data ?? []) as KpiRow[];
    return {
      kpis: mergeKpis(rows),
      entries: (entryRes.data ?? []).map((r) => normalizeEntry(r as Record<string, unknown>)),
      seeded: rows.length > 0,
      error,
    };
  } catch (e) {
    return {
      kpis: mergeKpis([]),
      entries: [],
      seeded: false,
      error: e instanceof Error ? e.message : "Could not reach Supabase.",
    };
  }
}
