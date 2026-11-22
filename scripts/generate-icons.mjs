// Renders scripts/icon.svg to the PNG sizes the PWA manifest and iOS need.
// Usage: node scripts/generate-icons.mjs  (needs Playwright: `npx playwright install chromium`)
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const playwrightPath = process.env.PLAYWRIGHT_PATH || "playwright";
const { chromium } = require(playwrightPath);

const svg = readFileSync(new URL("./icon.svg", import.meta.url), "utf8");
// Full-bleed square (no rounded corners) for maskable / Apple icons; the OS applies its own mask.
const square = svg.replace(/rx="112"/, 'rx="0"');
// Maskable icons need the artwork inside the central 80% safe zone.
const maskable = square.replace('transform="translate(256 256)"', 'transform="translate(256 256) scale(0.8)"');

const jobs = [
  { file: "icon-192.png", size: 192, svg },
  { file: "icon-512.png", size: 512, svg },
  { file: "icon-maskable-512.png", size: 512, svg: maskable },
  { file: "apple-touch-icon.png", size: 180, svg: square },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const job of jobs) {
  await page.setViewportSize({ width: job.size, height: job.size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${job.svg.replace("<svg ", `<svg width="${job.size}" height="${job.size}" `)}</body></html>`,
  );
  await page.screenshot({ path: new URL(`../public/icons/${job.file}`, import.meta.url).pathname, omitBackground: true });
  console.log("wrote", job.file);
}
await browser.close();
