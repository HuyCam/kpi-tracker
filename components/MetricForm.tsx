"use client";

import { useActionState, useEffect, useRef } from "react";
import { createMetric, type ActionResult } from "@/app/actions";
import { useToast } from "./Toast";

export function MetricForm() {
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(createMetric, null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) formRef.current?.reset();
    toast(state.ok ? (state.message ?? "Metric saved") : state.error);
  }, [state, toast]);

  return (
    <form ref={formRef} action={action} className="card metric-form">
      <div className="metric-grid">
        <div className="field">
          <label htmlFor="metric-name">
            Name
            <span>What you will see on the rings.</span>
          </label>
          <input id="metric-name" className="text-input" name="name" type="text" maxLength={80} required placeholder="Savings deposited" />
        </div>
        <div className="field">
          <label htmlFor="metric-unit">
            Unit
            <span>problems, hours, sessions, dollars…</span>
          </label>
          <input id="metric-unit" className="text-input" name="unit" type="text" maxLength={40} required placeholder="dollars" />
        </div>
        <div className="field">
          <label htmlFor="metric-cadence">
            Home cadence
            <span>The period this target belongs to.</span>
          </label>
          <select id="metric-cadence" className="text-input" name="home_cadence" defaultValue="week">
            <option value="week">Week</option>
            <option value="month">Month</option>
            <option value="quarter">Quarter</option>
            <option value="year">Year</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="metric-target">
            Target
            <span>The number for one home period.</span>
          </label>
          <input id="metric-target" className="text-input" name="target" type="number" inputMode="decimal" min={0.01} max={999999} step="any" required placeholder="2000" />
        </div>
        <div className="field">
          <label htmlFor="metric-aggregation">
            How a log counts
            <span>Add each tap, or keep the latest reading.</span>
          </label>
          <select id="metric-aggregation" className="text-input" name="aggregation" defaultValue="sum">
            <option value="sum">Add each log</option>
            <option value="latest">Latest reading</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="metric-direction">
            Direction
            <span>Hit the target, or stay under a cap.</span>
          </label>
          <select id="metric-direction" className="text-input" name="direction" defaultValue="at_least">
            <option value="at_least">At least the target</option>
            <option value="at_most">At most the target</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="metric-step">
            Step
            <span>How much one + tap adds. Use 1 for a reading.</span>
          </label>
          <input id="metric-step" className="text-input" name="step" type="number" inputMode="decimal" min={0.01} max={9999} step="any" required defaultValue={1} />
        </div>
      </div>

      <label className="check-row">
        <input type="checkbox" name="weekly_pace" defaultChecked />
        <div>
          Show a pace ring on This week
          <span>Leave this on to log from the dashboard. A week target always shows there. Turn it off for a rare outcome that should only sit under Current period.</span>
        </div>
      </label>

      <button className="primary-btn" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save metric"}
      </button>
    </form>
  );
}
