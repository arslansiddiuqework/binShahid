/**
 * Lighthouse (mobile) for the public website (T1.18, PAGE-04: ≥ 90 performance and accessibility).
 * Run against a PRODUCTION build — the dev server is unminified and much slower:
 *   pnpm --filter @binshahid/web build && (cd apps/web && NODE_ENV=production PORT=3101 SITE_INDEXABLE=true node_modules/.bin/react-router-serve build/server/index.js)
 *   LH_BASE_URL=http://localhost:3101 pnpm lighthouse
 * HTML reports go to lighthouse-reports/ (git-ignored). Exit code 1 if any score is below the target.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";

const BASE = (process.env.LH_BASE_URL ?? "http://localhost:3101").replace(/\/$/, "");
const TARGET = Number(process.env.LH_TARGET ?? 90);
const PAGES = ["/", "/wholesale-products", "/wholesale-products/steel-water-bottle-750", "/amazon-fba", "/china-sourcing-logistics", "/3pl", "/virtual-assistant", "/contact", "/success-stories", "/about-us"];
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"] as const;

await mkdir("lighthouse-reports", { recursive: true });
const PORT = Number(process.env.LH_CDP_PORT ?? 9229);
// Playwright's Chromium with a DevTools port; Lighthouse drives it over CDP.
const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
let failed = false;
try {
  for (const path of PAGES) {
    const result = await lighthouse(`${BASE}${path}`, { port: PORT, output: "html", logLevel: "error", onlyCategories: [...CATEGORIES] });
    if (!result) continue;
    const scores = CATEGORIES.map((c) => Math.round((result.lhr.categories[c]?.score ?? 0) * 100));
    const low = scores.some((s) => s < TARGET);
    failed ||= low;
    console.log(`${low ? "✗" : "✓"} ${path.padEnd(44)} ${CATEGORIES.map((c, i) => `${c} ${scores[i]}`).join("  ")}`);
    await writeFile(`lighthouse-reports/${path === "/" ? "home" : path.slice(1).replaceAll("/", "_")}.html`, result.report as string);
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
