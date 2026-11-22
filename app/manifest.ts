import type { MetadataRoute } from "next";

// Served at /manifest.webmanifest. Makes the app installable (Add to Home Screen / Install app).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Weekly KPIs",
    short_name: "KPIs",
    description: "Track LeetCode, workouts, and English speaking every week.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F3F3F0",
    theme_color: "#F3F3F0",
    categories: ["productivity", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
