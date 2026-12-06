"use client";

import { useActionState, useEffect, useState } from "react";
import { saveWeek, type ActionResult } from "@/app/actions";
import { metricStyle, num, type Metric } from "@/lib/metrics";
import { useToast } from "./Toast";

function targetLabel(metric: Metric, weekTarget: number) {
  if (metric.homeCadence === "week") return `Target ${num(metric.target)} ${metric.unit} / week`;
  const horizon = metric.homeCadence === "month" ? "month" : metric.homeCadence === "quarter" ? "quarter" : "year";
  return `Pace ${num(weekTarget)} ${metric.unit} this week · ${num(metric.target)} / ${horizon}`;
}

export function LogEditor({
  metrics,
  weekStart,
  values,
  targets,
}: {
  metrics: Metric[];
  weekStart: string;
  values: Record<string, number>;
  targets: Record<string, number>;
}) {
  const toast = useToast();
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveWeek, null);
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(metrics.map((metric) => [metric.id, num(values[metric.id] ?? 0)])),
  );

  useEffect(() => {
    if (!state) return;
    toast(state.ok ? (state.message ?? "Saved") : state.error);
  }, [state, toast]);

  const bump = (metric: Metric, dir: 1 | -1) => {
    setDraft((current) => {
      const next = Math.max(0, Math.round(((Number(current[metric.id]) || 0) + dir * metric.step) * 100) / 100);
      return { ...current, [metric.id]: num(next) };
    });
  };

  const dirty = metrics.some((metric) => Number(draft[metric.id] || 0) !== (values[metric.id] ?? 0));

  if (metrics.length === 0) {
    return <div className="card empty-state">Nothing to log this week. Turn on weekly pace, or set the home cadence to week.</div>;
  }

  return (
    <form action={action} className="log-stack">
      <input type="hidden" name="week_start" value={weekStart} />
      {metrics.map((metric) => (
        <article key={metric.id} className="card log-kpi" style={metricStyle(metric)}>
          <div className="left">
            <div className="kpi-name">
              <span className="dot" /> {metric.name}
            </div>
            <div className="target">{targetLabel(metric, targets[metric.id] ?? metric.target)}</div>
          </div>
          <div className="stepper">
            <button className="log-btn" type="button" onClick={() => bump(metric, -1)} aria-label={`Decrease ${metric.name}`}>
              −
            </button>
            <input type="hidden" name="metric_id" value={metric.id} />
            <input
              className="num-input"
              name="total"
              type="number"
              inputMode="decimal"
              min={0}
              max={9999}
              step={metric.step < 1 ? 0.25 : 1}
              value={draft[metric.id] ?? "0"}
              onChange={(e) => setDraft((current) => ({ ...current, [metric.id]: e.target.value }))}
              aria-label={`${metric.name} (${metric.unit})`}
            />
            <button className="log-btn" type="button" onClick={() => bump(metric, 1)} aria-label={`Increase ${metric.name}`}>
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
