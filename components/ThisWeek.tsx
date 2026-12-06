"use client";

import { useOptimistic, useTransition } from "react";
import { logMetric } from "@/app/actions";
import { fmt, metricStyle, num, type Metric } from "@/lib/metrics";
import { useToast } from "./Toast";

const CIRC = 2 * Math.PI * 58;

type Score = { value: number; target: number };

function Ring({ progress }: { progress: number }) {
  const p = Math.max(0, Math.min(progress, 1));
  return (
    <svg viewBox="0 0 140 140" aria-hidden="true">
      <circle className="ring-track" cx="70" cy="70" r="58" />
      <circle
        className="ring-value"
        cx="70"
        cy="70"
        r="58"
        style={{ strokeDasharray: CIRC, strokeDashoffset: CIRC * (1 - p) }}
      />
    </svg>
  );
}

function subLabel(metric: Metric, target: number) {
  if (metric.homeCadence === "week") return `${num(metric.target)} ${metric.unit} / week`;
  const horizon = metric.homeCadence === "month" ? "month" : metric.homeCadence === "quarter" ? "quarter" : "year";
  return `${num(target)} ${metric.unit} this week · ${num(metric.target)} / ${horizon}`;
}

export function ThisWeek({ metrics, scores }: { metrics: Metric[]; scores: Record<string, Score> }) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [optimistic, addOptimistic] = useOptimistic(scores, (state: Record<string, Score>, update: { id: string; amount: number }) => {
    const current = state[update.id] ?? { value: 0, target: 0 };
    return {
      ...state,
      [update.id]: {
        ...current,
        value: Math.max(0, Math.round((current.value + update.amount) * 100) / 100),
      },
    };
  });

  const log = (metric: Metric) => {
    startTransition(async () => {
      addOptimistic({ id: metric.id, amount: metric.step });
      const res = await logMetric(metric.id, metric.step);
      if (!res.ok) toast(res.error);
      else toast(`Logged +${num(metric.step)}${metric.suffix} ${metric.name}`);
    });
  };

  if (metrics.length === 0) {
    return <div className="card empty-state">No weekly metrics yet. A metric shows here when its home cadence is the week, or when weekly pace is on.</div>;
  }

  return (
    <div className="kpi-week">
      {metrics.map((metric) => {
        const score = optimistic[metric.id] ?? { value: 0, target: metric.target };
        const progress = score.target ? score.value / score.target : 0;
        const pct = Math.round(progress * 100);
        return (
          <article key={metric.id} className="card kpi-card" style={metricStyle(metric)}>
            <div className="ring-wrap">
              <Ring progress={progress} />
              <div className="ring-label">
                <span className="num">{fmt(score.value, metric.decimals)}</span>
                <span className="den">
                  of {num(score.target)}
                  {metric.suffix}
                </span>
              </div>
            </div>
            <div className="kpi-info">
              <div className="kpi-name">
                <span className="dot" /> {metric.name}
              </div>
              <div className="kpi-sub">{subLabel(metric, score.target)}</div>
              <div className="kpi-pct">{Math.min(pct, 999)}%</div>
            </div>
            {metric.aggregation === "sum" ? (
              <button
                className="log-btn"
                type="button"
                onClick={() => log(metric)}
                aria-label={`Log ${num(metric.step)} ${metric.unit} for ${metric.name}`}
                aria-busy={pending || undefined}
              >
                + {num(metric.step)}
                {metric.suffix}
              </button>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
