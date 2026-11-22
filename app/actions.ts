"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normalizeEntry, type WeeklyEntry } from "@/lib/entries";
import { isKpiSlug } from "@/lib/kpi";
import { createClient } from "@/lib/supabase/server";
import { isSunday } from "@/lib/weeks";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");
  return { supabase, userId };
}

function friendly(message: string): string {
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|network/i.test(message)) {
    return "Couldn't reach Supabase. Check your connection and env settings.";
  }
  return message;
}

function parseAmount(value: FormDataEntryValue | null): number | null {
  if (value === null || value === "") return 0;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 999) return null;
  return Math.round(n * 100) / 100;
}

/** Quick log: atomically adds `amount` to one KPI for the given week. */
export async function logKpi(
  slug: string,
  weekStart: string,
  amount: number,
): Promise<{ ok: true; entry: WeeklyEntry } | { ok: false; error: string }> {
  if (!isKpiSlug(slug)) return { ok: false, error: "Unknown KPI." };
  if (!isSunday(weekStart)) return { ok: false, error: "Invalid week." };
  if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 100) return { ok: false, error: "Invalid amount." };

  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("log_kpi", {
    p_week_start: weekStart,
    p_kpi_slug: slug,
    p_amount: amount,
  });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/", "layout");
  return { ok: true, entry: normalizeEntry((data ?? { week_start: weekStart }) as Record<string, unknown>) };
}

/** Log page: set the exact totals for one week. */
export async function saveWeek(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const weekStart = String(formData.get("week_start") ?? "");
  if (!isSunday(weekStart)) return { ok: false, error: "Invalid week." };

  const leetcode = parseAmount(formData.get("leetcode"));
  const workout = parseAmount(formData.get("workout_hours"));
  const english = parseAmount(formData.get("english_sessions"));
  if (leetcode === null || workout === null || english === null) {
    return { ok: false, error: "Numbers must be between 0 and 999." };
  }

  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("weekly_entries").upsert(
    {
      user_id: userId,
      week_start: weekStart,
      leetcode,
      workout_hours: workout,
      english_sessions: english,
    },
    { onConflict: "user_id,week_start" },
  );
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
  const { error } = await supabase.from("weekly_entries").upsert(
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
