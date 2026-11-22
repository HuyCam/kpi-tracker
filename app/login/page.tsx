import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { formatPeriod } from "@/lib/weeks";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in · Weekly KPIs" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="login-wrap">
      <div className="login-theme">
        <ThemeToggle />
      </div>
      <div className="card login-card">
        <div className="login-brand">
          <Logo />
          <div>
            <h1>Weekly KPIs</h1>
            <p>{formatPeriod(PERIOD_START, PERIOD_WEEKS)}</p>
          </div>
        </div>
        <LoginForm next={typeof next === "string" ? next : "/"} />
        <p className="login-foot">Reflect → Learn → Adjust → Improve</p>
      </div>
    </main>
  );
}
