import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../src/i18n/en.json";
import { ADMIN_ROLES } from "@binshahid/shared/enums";
import { NAV } from "../src/lib/nav";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

function has(path: string): boolean {
  let node: unknown = en;
  for (const part of path.split(".")) {
    if (node && typeof node === "object" && part in node) node = (node as Record<string, unknown>)[part];
    else return false;
  }
  return typeof node === "string";
}

describe("admin i18n (T0.06)", () => {
  it("every static t('…') key exists in en.json", () => {
    const missing: string[] = [];
    for (const file of files(join(__dirname, "../src"))) {
      for (const m of readFileSync(file, "utf8").matchAll(/\bt\(\s*"([a-zA-Z0-9_.]+)"/g)) {
        const key = m[1]!;
        if (!has(key) && !has(`${key}_one`) && !has(`${key}_other`)) missing.push(`${file.split("/src/")[1]}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("has a nav label and a dashboard description for every section (dynamic keys)", () => {
    for (const item of NAV) {
      expect(has(`nav.${item.key}`), `nav.${item.key}`).toBe(true);
      if (item.to !== "/") expect(has(`dashboard.cards.${item.key}`), `dashboard.cards.${item.key}`).toBe(true);
    }
  });

  it("has a label for every admin role", () => {
    for (const role of ADMIN_ROLES) expect(has(`roles.${role}`), role).toBe(true);
  });

  it('never uses "GCC"', () => {
    expect(JSON.stringify(en)).not.toMatch(/\bGCC\b/);
  });
});
