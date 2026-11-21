import { describe, expect, it } from "vitest";
import { formatMoney, multiplyMinor, tierForQty } from "./money.ts";

describe("money", () => {
  it("formats AED and SAR with two decimals and separators", () => {
    expect(formatMoney(125000, "AED")).toBe("AED 1,250.00");
    expect(formatMoney(5, "SAR")).toBe("SAR 0.05");
    expect(formatMoney(-1999, "AED")).toBe("-AED 19.99");
  });

  it("rejects floats", () => {
    expect(() => formatMoney(10.5, "AED")).toThrow();
    expect(() => multiplyMinor(100, 1.5)).toThrow();
  });

  it("multiplies integer minor units", () => {
    expect(multiplyMinor(1250, 40)).toBe(50000);
  });

  it("picks the highest tier at or below the quantity", () => {
    const tiers = [
      { minQty: 100, unitPriceMinor: 900 },
      { minQty: 50, unitPriceMinor: 1000 },
      { minQty: 500, unitPriceMinor: 800 },
    ];
    expect(tierForQty(tiers, 49)).toBeNull();
    expect(tierForQty(tiers, 50)?.unitPriceMinor).toBe(1000);
    expect(tierForQty(tiers, 499)?.unitPriceMinor).toBe(900);
    expect(tierForQty(tiers, 10000)?.unitPriceMinor).toBe(800);
  });
});
