/**
 * Generates the social share images (Open Graph, 1200×630 JPEG) for the public website (T1.15, TECH-01)
 * plus a 512×512 logo for schema.org. Rendered with the Playwright Chromium already used for E2E.
 * Run: pnpm og:generate   (re-run after changing brand colours, names or page titles). Uses the client's
 * reversed logo file and brand colours (brand guide 29 Nov 2026, T1.31).
 */
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = `${root}apps/web/public/og`;
const en = JSON.parse(await readFile(`${root}apps/web/app/i18n/en.json`, "utf8"));
const iconSvg = await readFile(`${root}apps/web/public/brand/icon.svg`, "utf8");
const logoReversed = await readFile(`${root}apps/web/public/brand/logo-reversed.svg`, "utf8");
const inter = (await readFile(`${root}apps/web/node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2`)).toString("base64");

const SERVICES = ["amazonFba", "noonFbn", "china", "threePl", "va", "amazonPl", "noonPl"] as const;
const images: { name: string; eyebrow: string; title: string }[] = [
  { name: "default", eyebrow: en.brand.tagline, title: "Wholesale, Amazon FBA, Noon FBN and sourcing" },
  { name: "wholesale", eyebrow: en.nav.wholesale, title: en.catalogue.title ?? "Wholesale catalogue" },
  { name: "about", eyebrow: en.nav.about, title: en.about.title },
  { name: "contact", eyebrow: en.nav.contact, title: "Talk to our team or request a quote" },
  { name: "stories", eyebrow: en.stories.navLabel, title: en.stories.title },
  ...SERVICES.map((k) => ({ name: k, eyebrow: en.nav[k], title: k === "threePl" ? en.services.threePl.comingSoon.title : en.services[k].title })),
];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

const card = (eyebrow: string, title: string) => `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: "Inter"; src: url(data:font/woff2;base64,${inter}) format("woff2"); font-weight: 100 900; }
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; font-family: "Inter", system-ui, sans-serif; color: #fff; background: #0b2545; }
  .wrap { position: relative; height: 100%; padding: 72px 80px; display: flex; flex-direction: column; }
  .route { position: absolute; inset: 0; opacity: .5; background-image: radial-gradient(rgba(94,196,182,.22) 2px, transparent 2px); background-size: 48px 48px; }
  .brand { position: relative; height: 84px; } .brand svg { height: 84px; width: auto; }
  .eyebrow { position: relative; margin-top: auto; font-size: 26px; font-weight: 700; color: #5ec4b6; }
  h1 { position: relative; margin-top: 16px; font-size: 64px; line-height: 1.12; font-weight: 800; letter-spacing: -1px; max-width: 1000px; }
  .bar { position: relative; margin-top: 36px; height: 6px; width: 120px; border-radius: 3px; background: #d9a441; }
</style></head><body><div class="wrap"><div class="route"></div>
  <div class="brand">${logoReversed}</div>
  <p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1><div class="bar"></div>
</div></body></html>`;

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const img of images) {
  await page.setContent(card(img.eyebrow, img.title));
  await page.screenshot({ path: `${outDir}/${img.name}.jpg`, type: "jpeg", quality: 85 });
  console.log(`og/${img.name}.jpg`);
}
await page.setViewportSize({ width: 512, height: 512 });
await page.setContent(`<!doctype html><html><body style="margin:0">${iconSvg.replace('width="96" height="96"', 'width="512" height="512"')}</body></html>`);
await page.screenshot({ path: `${outDir}/logo.png`, type: "png", omitBackground: true });
console.log("og/logo.png");
await browser.close();
