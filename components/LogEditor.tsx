"use client";

import { useActionState, useEffect, useState } from "react";
import { saveWeek, type ActionResult } from "@/app/actions";
import { ENTRY_COLUMN, num, type Kpi, type KpiSlug } from "@/lib/kpi";
import { useToast } from "./Toast";

type Values = Record<KpiSlug, number>;

export function LogEditor({ kpis, weekStart, values }: { kpis: Kpi[]; weekStart: string; values: Values }) {
  const toast = useToast();
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveWeek, null);
  const [draft, setDraft] = useState<Record<KpiSlug, string>>({
    leetcode: num(values.leetcode),
    workout: num(values.workout),
    english: num(values.english),
  });

  useEffect(() => {
    if (!state) return;
    toast(state.ok ? (state.message ?? "Saved") : state.error);
  }, [state, toast]);

  const bump = (k: Kpi, dir: 1 | -1) => {
    setDraft((d) => {
      const cur = Number(d[k.slug]) || 0;
      const next = Math.max(0, Math.round((cur + dir * k.step) * 100) / 100);
      return { ...d, [k.slug]: num(next) };
    });
  };

  const dirty = kpis.some((k) => Number(draft[k.slug] || 0) !== values[k.slug]);

  return (
    <form action={action} className="log-stack">
      <input type="hidden" name="week_start" value={weekStart} />
      {kpis.map((k) => (
        <article key={k.slug} className="card log-kpi" data-kpi={k.slug}>
          <div className="left">
            <div className="kpi-name">
              <span className={`dot dot-${k.token}`} /> {k.shortName}
            </div>
            <div className="target">
              Target {num(k.weeklyTarget)} {k.unit}
            </div>
          </div>
          <div className="stepper">
            <button className="log-btn" type="button" onClick={() => bump(k, -1)} aria-label={`Decrease ${k.shortName}`}>
              −
            </button>
            <input
              className="num-input"
              name={ENTRY_COLUMN[k.slug]}
              type="number"
              inputMode="decimal"
              min={0}
              max={999}
              step={k.step < 1 ? 0.25 : 1}
              value={draft[k.slug]}
              onChange={(e) => setDraft((d) => ({ ...d, [k.slug]: e.target.value }))}
              aria-label={`${k.name} (${k.unit})`}
            />
            <button className="log-btn" type="button" onClick={() => bump(k, 1)} aria-label={`Increase ${k.shortName}`}>
              +
            </button>
          </div>
        </article>
      ))}
      <div className="log-save">
        {dirty ? <span className="review-saved">Unsaved changes</span> : null}
        <button className="primary-btn" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save week"}
        </button>
      </div>
    </form>
  );
}
