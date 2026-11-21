import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../app/i18n/en.json";
import { PRODUCTS, CATEGORIES } from "../app/lib/catalogue.server";

/** Flatten every string in the i18n file. */
function strings(value: unknown, path = ""): { path: string; text: string }[] {
  if (typeof value === "string") return [{ path, text: value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  }
  return [];
}

const uiStrings = strings(en);
const seedStrings = [
  ...PRODUCTS.flatMap((p) => [p.name, p.description, ...p.specifications.map((s) => s.value)]),
  ...CATEGORIES.map((c) => c.name),
].map((text) => ({ path: "seed", text }));

// "guarantee" may appear only in sentences that say we do NOT guarantee (C-08).
const ALLOWED_GUARANTEE = /\b(do not|don't|cannot|can't|never|no) guarantee/i;

describe("content rules (T0.08, docs/07-CONTENT-RULES.md)", () => {
  it('never uses "GCC" (C-01)', () => {
    const hits = [...uiStrings, ...seedStrings].filter((s) => /\bGCC\b/i.test(s.text));
    expect(hits).toEqual([]);
  });

  it('uses "guarantee" only in disclaimers (C-08)', () => {
    const hits = [...uiStrings, ...seedStrings].filter((s) => /guarantee/i.test(s.text) && !ALLOWED_GUARANTEE.test(s.text));
    expect(hits).toEqual([]);
  });

  it("never mentions Shopify (C-11)", () => {
    expect([...uiStrings, ...seedStrings].filter((s) => /shopify/i.test(s.text))).toEqual([]);
  });

  it("does not promise customs brokerage, insurance or door-to-door outside flag-gated keys (C-06)", () => {
    const gated = /^services\.china\.(customs|insurance|doorToDoor|quoteLineInsurance|quoteLineFinalDelivery)|^forms\.insuranceRequested/;
    const hits = uiStrings.filter((s) => /customs brokerage|customs clearance|door-to-door|insurance/i.test(s.text) && !gated.test(s.path));
    expect(hits).toEqual([]);
  });

  it("marks every seed product and category as [PLACEHOLDER] (C-13)", () => {
    for (const p of PRODUCTS) expect(p.name.startsWith("[PLACEHOLDER]")).toBe(true);
    for (const c of CATEGORIES) expect(c.name.startsWith("[PLACEHOLDER]")).toBe(true);
  });

  it("keeps the main navigation labels exactly as PAGE-06", () => {
    const n = en.nav;
    expect([n.home, n.about, n.wholesale, n.amazonFba, n.noonFbn, n.china, n.threePl, n.va, n.amazonPl, n.noonPl, n.contact]).toEqual([
      "Home",
      "About Us",
      "Wholesale Products",
      "Amazon FBA",
      "Noon FBN",
      "China Sourcing & Logistics",
      "3PL",
      "Virtual Assistant",
      "Amazon Private Label",
      "Noon Private Label & Brand Support",
      "Contact / Request a Quote",
    ]);
  });
});

describe("i18n keys", () => {
  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? files(p) : /\.(tsx?|ts)$/.test(f) ? [p] : [];
    });
  }

  function has(path: string): boolean {
    let node: unknown = en;
    for (const part of path.split(".")) {
      if (node && typeof node === "object" && part in node) node = (node as Record<string, unknown>)[part];
      else return false;
    }
    return true;
  }

  it("every static t('…') key exists in en.json", () => {
    const missing: string[] = [];
    for (const file of files(join(__dirname, "../app"))) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/\bt\(\s*"([a-zA-Z0-9_.]+)"/g)) {
        const key = m[1]!;
        const ok = has(key) || has(`${key}_one`) || has(`${key}_other`);
        if (!ok) missing.push(`${file.split("/app/")[1]}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
