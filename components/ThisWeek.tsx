"use client";

import { useOptimistic, useTransition } from "react";
import { logKpi } from "@/app/actions";
import { fmt, num, type Kpi, type KpiSlug } from "@/lib/kpi";
import { useToast } from "./Toast";

const CIRC = 2 * Math.PI * 58;

type Values = Record<KpiSlug, number>;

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

function subLabel(k: Kpi) {
  if (k.slug === "english") return `${num(k.weeklyTarget)} speaking sessions`;
  return `${num(k.weeklyTarget)} ${k.unit} / week`;
}

export function ThisWeek({ kpis, weekStart, values }: { kpis: Kpi[]; weekStart: string; values: Values }) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [optimistic, addOptimistic] = useOptimistic(values, (state: Values, update: { slug: KpiSlug; amount: number }) => ({
    ...state,
    [update.slug]: Math.max(0, Math.round((state[update.slug] + update.amount) * 100) / 100),
  }));

  const log = (k: Kpi) => {
    startTransition(async () => {
      addOptimistic({ slug: k.slug, amount: k.step });
      const res = await logKpi(k.slug, weekStart, k.step);
      if (!res.ok) toast(res.error);
      else toast(`Logged +${num(k.step)}${k.suffix} ${k.shortName}`);
    });
  };

  return (
    <div className="kpi-week">
      {kpis.map((k) => {
        const current = optimistic[k.slug];
        const progress = k.weeklyTarget ? current / k.weeklyTarget : 0;
        const pct = Math.round(progress * 100);
        return (
          <article key={k.slug} className="card kpi-card" data-kpi={k.slug}>
            <div className="ring-wrap">
              <Ring progress={progress} />
              <div className="ring-label">
                <span className="num">{fmt(current, k.decimals)}</span>
                <span className="den">
                  of {num(k.weeklyTarget)}
                  {k.suffix}
                </span>
              </div>
            </div>
            <div className="kpi-info">
              <div className="kpi-name">
                <span className={`dot dot-${k.token}`} /> {k.shortName}
              </div>
              <div className="kpi-sub">{subLabel(k)}</div>
              <div className="kpi-pct">{Math.min(pct, 999)}%</div>
            </div>
            <button
              className="log-btn"
              type="button"
              onClick={() => log(k)}
              aria-label={`Log ${num(k.step)} ${k.unit === "hours" ? "hours of workout" : k.unit.replace(/s$/, "")} for ${k.shortName}`}
              aria-busy={pending || undefined}
            >
              + {num(k.step)}
              {k.suffix}
            </button>
          </article>
        );
      })}
    </div>
  );
}
