"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { TIME_ZONE } from "@/lib/config";
import { DEFAULT_METRICS, isUuid } from "@/lib/metrics";
import { createClient } from "@/lib/supabase/server";
import { isCadence, isSunday, todayInTimeZone } from "@/lib/weeks";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");
  return { supabase, userId };
}

function friendly(message: string): string {
  if (/set_week_totals|schema cache|could not find the function/i.test(message)) {
    return "The database is missing set_week_totals. Run supabase/migrations/0002_metrics.sql in the SQL editor.";
  }
  if (/relation .* does not exist|schema cache/i.test(message)) {
    return "The metrics tables are missing. Run supabase/migrations/0002_metrics.sql in the SQL editor.";
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|network/i.test(message)) {
    return "Couldn't reach Supabase. Check your connection and env settings.";
  }
  return message;
}

function parseTotal(value: FormDataEntryValue | null): number | null {
  if (value === null || value === "") return 0;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 9999) return null;
  return Math.round(n * 100) / 100;
}

function parsePositive(value: FormDataEntryValue | null, max: number): number | null {
  if (value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > max) return null;
  return Math.round(n * 100) / 100;
}

/** Metrics page: insert one metric. The first save also stores the three built-in habits. */
export async function createMetric(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const name = String(formData.get("name") ?? "").trim();
  const unit = String(formData.get("unit") ?? "").trim();
  const cadence = String(formData.get("home_cadence") ?? "");
  const aggregation = String(formData.get("aggregation") ?? "");
  const direction = String(formData.get("direction") ?? "");
  const target = parsePositive(formData.get("target"), 999999);
  const step = parsePositive(formData.get("step"), 9999);
  const weeklyPace = formData.get("weekly_pace") === "on";

  if (name.length < 1 || name.length > 80) return { ok: false, error: "Name must be 1–80 characters." };
  if (unit.length < 1 || unit.length > 40) return { ok: false, error: "Unit must be 1–40 characters." };
  if (!isCadence(cadence)) return { ok: false, error: "Pick a home cadence." };
  if (aggregation !== "sum" && aggregation !== "latest") return { ok: false, error: "Pick how a log changes the number." };
  if (direction !== "at_least" && direction !== "at_most") return { ok: false, error: "Pick a direction." };
  if (target === null) return { ok: false, error: "Target must be greater than 0." };
  if (step === null) return { ok: false, error: "Step must be greater than 0." };

  const { supabase, userId } = await requireUser();
  const { count, error: countError } = await supabase.from("metrics").select("id", { count: "exact", head: true });
  if (countError) return { ok: false, error: friendly(countError.message) };
  if (count === null) return { ok: false, error: "Couldn't read your metrics." };

  let sortOrder = 1;
  if (count === 0) {
    const defaults = DEFAULT_METRICS.filter((metric) => metric.name.toLowerCase() !== name.toLowerCase());
    if (defaults.length) {
      const { error } = await supabase.from("metrics").insert(
        defaults.map((metric) => ({
          user_id: userId,
          name: metric.name,
          unit: metric.unit,
          aggregation: metric.aggregation,
          direction: metric.direction,
          home_cadence: metric.homeCadence,
          target: metric.target,
          weekly_pace: true,
          step: metric.step,
          sort_order: metric.sortOrder,
        })),
      );
      if (error) return { ok: false, error: friendly(error.message) };
    }
    sortOrder = defaults.length + 1;
  } else {
    const { data, error } = await supabase.from("metrics").select("sort_order").order("sort_order", { ascending: false }).limit(1);
    if (error) return { ok: false, error: friendly(error.message) };
    sortOrder = (Number(data?.[0]?.sort_order) || 0) + 1;
  }

  const { error } = await supabase.from("metrics").insert({
    user_id: userId,
    name,
    unit,
    aggregation,
    direction,
    home_cadence: cadence,
    target,
    weekly_pace: weeklyPace,
    step,
    sort_order: sortOrder,
  });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/", "layout");
  return { ok: true, message: `${name} saved` };
}

/** Quick log: insert one fact for today. Two taps are two rows, so they cannot overwrite each other. */
export async function logMetric(metricId: string, amount: number): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isUuid(metricId)) return { ok: false, error: "Save your metrics in the database first (run the migration and seed)." };
  if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 10000) return { ok: false, error: "Invalid amount." };

  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("metric_facts").insert({
    user_id: userId,
    metric_id: metricId,
    occurred_on: todayInTimeZone(TIME_ZONE),
    amount: Math.round(amount * 100) / 100,
  });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Log page: set each metric's exact total for one Sunday–Saturday week. */
export async function saveWeek(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const weekStart = String(formData.get("week_start") ?? "");
  if (!isSunday(weekStart)) return { ok: false, error: "Invalid week." };

  const ids = formData.getAll("metric_id").map(String);
  const totals = formData.getAll("total");
  if (ids.length === 0 || ids.length !== totals.length) return { ok: false, error: "Nothing to save." };

  const items: { metric_id: string; total: number }[] = [];
  for (let i = 0; i < ids.length; i++) {
    if (!isUuid(ids[i])) return { ok: false, error: "Save your metrics in the database first (run the migration and seed)." };
    const total = parseTotal(totals[i]);
    if (total === null) return { ok: false, error: "Numbers must be between 0 and 9999." };
    items.push({ metric_id: ids[i], total });
  }

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_week_totals", { p_week_start: weekStart, p_items: items });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/", "layout");
  return { ok: true, message: "Week saved" };
}

/** Review page: save the four Sunday reflection answers for one week. */
export async function saveReview(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const weekStart = String(formData.get("week_start") ?? "");
  if (!isSunday(weekStart)) return { ok: false, error: "Invalid week." };

  const text = (key: string) => {
    const v = String(formData.get(key) ?? "").trim();
    return v.length ? v.slice(0, 5000) : null;
  };

  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("weekly_reviews").upsert(
    {
      user_id: userId,
      week_start: weekStart,
      reflect_targets: text("reflect_targets"),
      reflect_consistency: text("reflect_consistency"),
      reflect_progress: text("reflect_progress"),
      adjustment: text("adjustment"),
      reviewed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,week_start" },
  );
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/", "layout");
  return { ok: true, message: "Review saved" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
