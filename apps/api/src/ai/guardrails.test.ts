import { describe, expect, it } from "vitest";
import { checkReply, stripCardNumbers, unsupportedAmounts } from "./guardrails.ts";

describe("AI guardrails (docs/05)", () => {
  it("flags currency amounts that no tool returned", () => {
    expect(unsupportedAmounts("Storage is AED 45 per pallet.", "")).toEqual(["AED 45"]);
    expect(unsupportedAmounts("It costs 120 SAR or $30.", '{"answer":"120 SAR"}')).toEqual(["$30"]);
    expect(unsupportedAmounts("The indicative rate is AED 1,250.", '{"answer":"AED 1,250 per month"}')).toEqual([]);
  });

  it("blocks GCC and unnegated guarantees but allows refusals", () => {
    expect(checkReply("We ship across the GCC.", "").ok).toBe(false);
    expect(checkReply("We guarantee your brand registry.", "").ok).toBe(false);
    expect(checkReply("Guaranteed approval in 7 days!", "").ok).toBe(false);
    expect(checkReply("We can't guarantee Amazon approval, but our team can guide you.", "").ok).toBe(true);
    expect(checkReply("We serve the UAE and KSA only.", "").ok).toBe(true);
  });

  it("removes card-number-like strings but keeps phone numbers", () => {
    expect(stripCardNumbers("my card is 4111 1111 1111 1111 thanks")).toBe("my card is [removed] thanks");
    expect(stripCardNumbers("call 971501234567")).toBe("call 971501234567");
  });
});
