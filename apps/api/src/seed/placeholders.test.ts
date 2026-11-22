import { describe, expect, it } from "vitest";
import { PLACEHOLDER_CATEGORIES, PLACEHOLDER_PRODUCTS } from "./catalogue.placeholder.ts";
import { PLACEHOLDER_SITE } from "./placeholders.ts";
import { SEED_FAQS } from "./faqs.seed.ts";

const allText = JSON.stringify({ PLACEHOLDER_CATEGORIES, PLACEHOLDER_PRODUCTS, PLACEHOLDER_SITE, SEED_FAQS });

describe("seed data content rules (C-01, C-08, C-13)", () => {
  it("marks every product and category as [PLACEHOLDER]", () => {
    for (const p of PLACEHOLDER_PRODUCTS) expect(p.name.startsWith("[PLACEHOLDER]"), p.sku).toBe(true);
    for (const c of PLACEHOLDER_CATEGORIES) expect(c.name.startsWith("[PLACEHOLDER]"), c.slug).toBe(true);
  });

  it('never uses "GCC", guarantees or Shopify', () => {
    expect(allText).not.toMatch(/\bGCC\b/);
    expect(allText).not.toMatch(/guarantee/i);
    expect(allText).not.toMatch(/shopify/i);
  });

  it("only offers products in the UAE and KSA, with integer prices and MOQs", () => {
    for (const p of PLACEHOLDER_PRODUCTS) {
      for (const o of p.countryOffers) {
        expect(["AE", "SA"]).toContain(o.country);
        expect(Number.isInteger(o.moq) && o.moq > 0).toBe(true);
        for (const t of o.priceTiers) expect(Number.isSafeInteger(t.unitPriceMinor)).toBe(true);
      }
    }
  });
});
