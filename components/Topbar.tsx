"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions";
import { Logo } from "./Logo";
import { NAV_ITEMS, isActive } from "./nav";
import { ThemeToggle } from "./ThemeToggle";

export function Topbar({ periodLabel }: { periodLabel: string }) {
  const pathname = usePathname();
  return (
    <header className="topbar">
      <Link href="/" className="brand" aria-label="Weekly KPIs dashboard">
        <Logo />
        <div className="brand-text">
          <h1>Weekly KPIs</h1>
          <p>{periodLabel}</p>
        </div>
      </Link>

      <nav className="topnav" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <Link key={item.href} href={item.href} className={isActive(pathname, item.href) ? "is-active" : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="topbar-actions">
        <ThemeToggle />
        <form action={signOut} className="signout-form">
          <button className="icon-btn" type="submit" aria-label="Sign out" title="Sign out">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 4.5h3.5A1.5 1.5 0 0 1 19 6v12a1.5 1.5 0 0 1-1.5 1.5H14" />
              <path d="M10 8l-4 4 4 4M6 12h9" />
            </svg>
          </button>
        </form>
      </div>
    </header>
  );
}
