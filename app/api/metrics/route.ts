import { OWNER_EMAIL, TIME_ZONE } from "@/lib/config";
import { keysMatch, readApiKey } from "@/lib/apiKey";
import { decorateMetrics, type Metric, type MetricRow } from "@/lib/metrics";
import { aggregate, normalizeFact, type MetricFact } from "@/lib/score";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeReview } from "@/lib/review";
import { addDays, formatWeekRange, isISODate, parseISO, toISO, weekStartOf } from "@/lib/weeks";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const METRIC_SELECT = "id, name, unit, aggregation, direction, home_cadence, target, weekly_pace, step, sort_order";
const FACT_SELECT = "id, metric_id, occurred_on, amount, note, created_at";
const REVIEW_SELECT = "week_start, reflect_targets, reflect_consistency, reflect_progress, adjustment, reviewed_at";

function json(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function calendarDay(value: string): string | null {
  if (!isISODate(value)) return null;
  const iso = toISO(parseISO(value));
  return iso === value ? iso : null;
}

function parseRange(fromRaw: string | null, toRaw: string | null): { ok: true; from: string | null; to: string | null } | { ok: false; error: string } {
  if (!fromRaw && !toRaw) return { ok: true, from: null, to: null };
  if (!fromRaw || !toRaw) return { ok: false, error: "Pass both from and to as YYYY-MM-DD, or omit both." };
  const from = calendarDay(fromRaw);
  const to = calendarDay(toRaw);
  if (!from || !to) return { ok: false, error: "from and to must be real dates in YYYY-MM-DD." };
  if (from > to) return { ok: false, error: "from must be on or before to." };
  return { ok: true, from, to };
}

async function ownerId(admin: NonNullable<ReturnType<typeof createAdminClient>>): Promise<string | null> {
  const email = OWNER_EMAIL.toLowerCase();
  if (!email) return null;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const match = data.users.find((user) => user.email?.toLowerCase() === email);
    if (match) return match.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

export async function GET(request: Request) {
  const expected = (process.env.METRICS_API_KEY ?? "").trim();
  if (!expected) return json({ error: "METRICS_API_KEY is not set on the server." }, 503);

  const provided = readApiKey(request);
  if (!provided || !keysMatch(provided, expected)) return json({ error: "Unauthorized." }, 401);

  const url = new URL(request.url);
  const range = parseRange(url.searchParams.get("from"), url.searchParams.get("to"));
  if (!range.ok) return json({ error: range.error }, 400);

  const admin = createAdminClient();
  if (!admin) return json({ error: "SUPABASE_SERVICE_ROLE_KEY is not set on the server." }, 503);
  if (!OWNER_EMAIL) return json({ error: "NEXT_PUBLIC_OWNER_EMAIL is not set." }, 503);

  try {
    const userId = await ownerId(admin);
    if (!userId) return json({ error: "No Supabase user matches NEXT_PUBLIC_OWNER_EMAIL." }, 404);

    let factsQuery = admin.from("metric_facts").select(FACT_SELECT).eq("user_id", userId).order("occurred_on", { ascending: true });
    let reviewsQuery = admin.from("weekly_reviews").select(REVIEW_SELECT).eq("user_id", userId).order("week_start", { ascending: true });
    if (range.from && range.to) {
      factsQuery = factsQuery.gte("occurred_on", range.from).lte("occurred_on", range.to);
      reviewsQuery = reviewsQuery.gte("week_start", weekStartOf(range.from)).lte("week_start", range.to);
    }

    const [metricRes, factRes, reviewRes] = await Promise.all([
      admin.from("metrics").select(METRIC_SELECT).eq("user_id", userId).order("sort_order"),
      factsQuery,
      reviewsQuery,
    ]);
    const error = metricRes.error?.message ?? factRes.error?.message ?? reviewRes.error?.message;
    if (error) return json({ error }, 502);

    const metrics = decorateMetrics((metricRes.data ?? []) as MetricRow[]);
    const rawFacts = (factRes.data ?? []) as Record<string, unknown>[];
    const facts = rawFacts.map((row) => normalizeFact(row));
    const notes = new Map(rawFacts.map((row) => [String(row.id), typeof row.note === "string" && row.note.trim() ? row.note : null]));
    const names = new Map(metrics.map((metric) => [metric.id, metric.name]));
    const windowStart = range.from ?? "0000-01-01";
    const windowEnd = range.to ? addDays(range.to, 1) : "9999-12-31";

    return json(
      {
        generatedAt: new Date().toISOString(),
        timeZone: TIME_ZONE,
        range: { from: range.from, to: range.to, inclusive: true },
        model: {
          homeCadence: "The period the target belongs to. That is the score. Week, month, quarter, and year views of the same metric read the same dated logs.",
          valueInRange: "For a sum metric, the total of fact amounts in the requested dates. For a latest metric, the last reading in those dates. This is not the home-period score unless the dates match that period.",
          weeklyPace: "When true, the app also shows this week's day-weighted share of the home target. Weekly habits always appear on This week.",
          direction: "at_least means reach the target. at_most means stay under it.",
          reviews: "One Sunday review per week. weekStart is the Sunday. The week runs through Saturday.",
        },
        metrics: metrics.map((metric) => metricPayload(metric, facts, windowStart, windowEnd)),
        facts: facts.map((fact) => ({
          id: fact.id,
          metricId: fact.metricId,
          metric: names.get(fact.metricId) ?? null,
          occurredOn: fact.occurredOn,
          amount: fact.amount,
          note: notes.get(fact.id) ?? null,
        })),
        reviews: (reviewRes.data ?? []).map((row) => {
          const review = normalizeReview(row as Record<string, unknown>);
          return {
            weekStart: review.week_start,
            weekEnd: addDays(review.week_start, 6),
            label: formatWeekRange(review.week_start),
            reflectTargets: review.reflect_targets,
            reflectConsistency: review.reflect_consistency,
            reflectProgress: review.reflect_progress,
            adjustment: review.adjustment,
            reviewedAt: review.reviewed_at,
          };
        }),
      },
      200,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read metrics.";
    return json({ error: message }, 502);
  }
}

function metricPayload(metric: Metric, facts: MetricFact[], start: string, end: string) {
  return {
    id: metric.id,
    name: metric.name,
    unit: metric.unit,
    homeCadence: metric.homeCadence,
    target: metric.target,
    aggregation: metric.aggregation,
    direction: metric.direction,
    weeklyPace: metric.weeklyPace,
    step: metric.step,
    valueInRange: aggregate(metric, facts, start, end),
  };
}
