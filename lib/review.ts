export type WeeklyReview = {
  week_start: string;
  reflect_targets: string | null;
  reflect_consistency: string | null;
  reflect_progress: string | null;
  adjustment: string | null;
  reviewed_at: string | null;
};

export function normalizeReview(raw: Record<string, unknown>): WeeklyReview {
  const text = (value: unknown) => (typeof value === "string" ? value : null);
  return {
    week_start: String(raw.week_start).slice(0, 10),
    reflect_targets: text(raw.reflect_targets),
    reflect_consistency: text(raw.reflect_consistency),
    reflect_progress: text(raw.reflect_progress),
    adjustment: text(raw.adjustment),
    reviewed_at: text(raw.reviewed_at),
  };
}

export function hasReflection(review: WeeklyReview | undefined): boolean {
  if (!review) return false;
  return [review.reflect_targets, review.reflect_consistency, review.reflect_progress, review.adjustment].some(
    (value) => (value ?? "").trim().length > 0,
  );
}

export const REVIEW_QUESTIONS = [
  { name: "reflect_targets", label: "Did I meet my weekly targets?", placeholder: "Which targets did you hit, and which ones slipped?" },
  { name: "reflect_consistency", label: "What helped me stay consistent, and what got in the way?", placeholder: "Habits, schedule, energy, interruptions…" },
  { name: "reflect_progress", label: "Am I moving closer to my goals? What evidence shows that?", placeholder: "Look at the totals, the streak, and how the week felt." },
  { name: "adjustment", label: "What one adjustment will I make next week?", placeholder: "A single, specific change — not a new plan." },
] as const;
