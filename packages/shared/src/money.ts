import type { Currency } from "./enums.ts";

/**
 * Money is always an integer in minor units (fils / halalas) + a currency code.
 * Never use floats for stored or calculated amounts (ADR-002).
 */
export interface Money {
  amountMinor: number;
  currency: Currency;
}

export interface PriceTier {
  minQty: number;
  unitPriceMinor: number;
}

const MINOR_PER_MAJOR = 100;

export function assertMinor(amountMinor: number): void {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new TypeError(`Money must be an integer in minor units, got ${amountMinor}`);
  }
}

/** Format as `AED 1,250.00` / `SAR 1,250.00` (CTRY-03). */
export function formatMoney(amountMinor: number, currency: Currency): string {
  assertMinor(amountMinor);
  const negative = amountMinor < 0;
  const abs = Math.abs(amountMinor);
  const major = Math.trunc(abs / MINOR_PER_MAJOR);
  const minor = abs % MINOR_PER_MAJOR;
  const majorText = major.toLocaleString("en-US");
  const text = `${currency} ${majorText}.${String(minor).padStart(2, "0")}`;
  return negative ? `-${text}` : text;
}

/** Multiply a unit price (minor) by an integer quantity. */
export function multiplyMinor(unitPriceMinor: number, qty: number): number {
  assertMinor(unitPriceMinor);
  if (!Number.isSafeInteger(qty) || qty < 0) {
    throw new TypeError(`Quantity must be a non-negative integer, got ${qty}`);
  }
  const total = unitPriceMinor * qty;
  assertMinor(total);
  return total;
}

/**
 * Pick the unit price for a quantity from quantity tiers (CAT-05).
 * Returns the tier with the highest `minQty` that is <= qty, or null if the
 * quantity is below every tier.
 */
export function tierForQty(tiers: readonly PriceTier[], qty: number): PriceTier | null {
  let best: PriceTier | null = null;
  for (const tier of tiers) {
    if (qty >= tier.minQty && (best === null || tier.minQty > best.minQty)) {
      best = tier;
    }
  }
  return best;
}

/**
 * Parse an admin-typed amount like "1250" or "1,250.50" into minor units without floats.
 * Returns null for anything else (negative, more than 2 decimals, letters).
 */
export function parseMajorToMinor(input: string): number | null {
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(input.trim().replaceAll(",", ""));
  if (!m) return null;
  return Number(m[1]) * MINOR_PER_MAJOR + Number((m[2] ?? "").padEnd(2, "0"));
}

/** Minor units → "1250.50" for an input field (no currency, no thousands separator). */
export function minorToMajorInput(amountMinor: number): string {
  assertMinor(amountMinor);
  return `${Math.trunc(amountMinor / MINOR_PER_MAJOR)}.${String(Math.abs(amountMinor % MINOR_PER_MAJOR)).padStart(2, "0")}`;
}
