"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, isActive } from "./nav";

/** Mobile bottom navigation (hidden at >= 840px by the design CSS). */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="tabbar" aria-label="Primary">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link key={item.href} href={item.href} className={`tab${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
