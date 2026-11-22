"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, null);

  return (
    <form action={action} className="login-form">
      <input type="hidden" name="next" value={next} />
      <div className="field" style={{ marginBottom: 0 }}>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          className="text-input"
          autoComplete="current-password"
          autoFocus
          required
          placeholder="••••••••"
          aria-invalid={state?.error ? true : undefined}
          aria-describedby={state?.error ? "login-error" : undefined}
        />
      </div>
      {state?.error ? (
        <p id="login-error" className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="primary-btn" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
