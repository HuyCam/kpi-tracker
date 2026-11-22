"use client";

import { useActionState, useEffect } from "react";
import { saveReview, type ActionResult } from "@/app/actions";
import { TIME_ZONE } from "@/lib/config";
import type { WeeklyEntry } from "@/lib/entries";
import { REVIEW_QUESTIONS } from "@/lib/review";
import { useToast } from "./Toast";

export function ReviewForm({ weekStart, title, entry, idPrefix = "rv" }: { weekStart: string; title: string; entry: WeeklyEntry | undefined; idPrefix?: string }) {
  const toast = useToast();
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveReview, null);

  useEffect(() => {
    if (!state) return;
    toast(state.ok ? (state.message ?? "Saved") : state.error);
  }, [state, toast]);

  const savedAt = entry?.reviewed_at
    ? new Date(entry.reviewed_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE })
    : null;

  return (
    <form className="card review-card" action={action} key={weekStart}>
      <input type="hidden" name="week_start" value={weekStart} />
      <div className="review-intro">
        <div>
          <h3>{title}</h3>
          <p>Principle: reflect, then change one thing.</p>
        </div>
        {savedAt ? <span className="review-saved">Saved {savedAt}</span> : null}
      </div>

      {REVIEW_QUESTIONS.map((q) => (
        <div className="field" key={q.name}>
          <label htmlFor={`${idPrefix}-${q.name}`}>{q.label}</label>
          <textarea id={`${idPrefix}-${q.name}`} name={q.name} rows={3} placeholder={q.placeholder} defaultValue={entry?.[q.name] ?? ""} />
        </div>
      ))}

      <div className="review-foot">
        <p className="principle">Reflect → Learn → Adjust → Improve</p>
        <button className="primary-btn" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save review"}
        </button>
      </div>
    </form>
  );
}
