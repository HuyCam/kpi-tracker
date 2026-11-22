"use client";

import { useEffect } from "react";

/** Registers /sw.js so the app is installable and opens offline-friendly.
 *  Only in production builds, so it never caches stale code during `npm run dev`. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* Installability is a nice-to-have; ignore registration failures. */
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
