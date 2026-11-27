/**
 * Generates the social share images (Open Graph, 1200×630 JPEG) for the public website (T1.15, TECH-01)
 * plus a 512×512 logo for schema.org. Rendered with the Playwright Chromium already used for E2E.
 * Run: pnpm og:generate   (re-run after changing brand colours, names or page titles; Q-12 brand pending)
 */
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = `${root}apps/web/public/og`;
const en = JSON.parse(await readFile(`${root}apps/web/app/i18n/en.json`, "utf8"));
const logoSvg = await readFile(`${root}apps/web/public/favicon.svg`, "utf8");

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
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; font-family: "Plus Jakarta Sans", "Inter", system-ui, sans-serif; color: #fff;
    background: radial-gradient(circle at 85% 10%, rgba(212,162,76,.28), transparent 45%), linear-gradient(135deg, #0b1f3a 0%, #071427 100%); }
  .wrap { position: relative; height: 100%; padding: 72px 80px; display: flex; flex-direction: column; }
  .pattern { position: absolute; inset: 0; opacity: .08; background-image: radial-gradient(#d4a24c 1.5px, transparent 1.5px); background-size: 36px 36px; }
  .brand { position: relative; display: flex; align-items: center; gap: 18px; font-size: 34px; font-weight: 800; letter-spacing: -.5px; }
  .brand svg { width: 64px; height: 64px; } .brand span { color: #d4a24c; }
  .eyebrow { position: relative; margin-top: auto; font-size: 26px; font-weight: 700; color: #e0b66c; text-transform: uppercase; letter-spacing: 3px; }
  h1 { position: relative; margin-top: 18px; font-size: 64px; line-height: 1.08; font-weight: 800; letter-spacing: -1.5px; max-width: 1000px; }
  .foot { position: relative; margin-top: 40px; display: flex; gap: 14px; font-size: 24px; color: #c9d3e3; }
  .pill { border: 2px solid rgba(255,255,255,.18); border-radius: 999px; padding: 8px 22px; }
</style></head><body><div class="wrap"><div class="pattern"></div>
  <div class="brand">${logoSvg}<div>BinShahid <span>Nexus</span></div></div>
  <p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1>
  <div class="foot"><span class="pill">UAE</span><span class="pill">KSA</span><span class="pill">B2B</span></div>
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
await page.setContent(`<!doctype html><html><body style="margin:0">${logoSvg.replace("<svg ", '<svg width="512" height="512" ')}</body></html>`);
await page.screenshot({ path: `${outDir}/logo.png`, type: "png", omitBackground: true });
console.log("og/logo.png");
await browser.close();
