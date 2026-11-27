import { describe, expect, it } from "vitest";
import { parseVideoUrl } from "./stories.ts";
import { SUPPLY_MODELS } from "../enums.ts";
import { generalEnquirySchema, isAllowedUpload, moqError, rfqSubmitSchema } from "./index.ts";

const contact = {
  name: "Test Buyer",
  company: "Test Co",
  country: "AE",
  email: "buyer@example.com",
  phone: "+971 50 000 0000",
};

describe("schemas", () => {
  it("has exactly three supply models", () => {
    expect(SUPPLY_MODELS).toEqual(["wholesale", "amazon_fba", "noon_fbn"]);
  });

  it("rejects countries other than AE and SA", () => {
    const r = generalEnquirySchema.safeParse({
      contact: { ...contact, country: "QA" },
      consent: true,
      service: "general",
      message: "Hello",
    });
    expect(r.success).toBe(false);
  });

  it("requires consent", () => {
    const r = generalEnquirySchema.safeParse({
      contact,
      consent: false,
      service: "general",
      message: "Hello",
    });
    expect(r.success).toBe(false);
  });

  it("accepts a valid RFQ and rejects an unknown supply model", () => {
    const valid = {
      country: "SA",
      supplyModel: "noon_fbn",
      lines: [{ productId: "p1", sku: "SKU-1", qty: "120" }],
      contact: { ...contact, country: "SA" },
      consent: true,
    };
    expect(rfqSubmitSchema.safeParse(valid).success).toBe(true);
    expect(rfqSubmitSchema.safeParse({ ...valid, supplyModel: "dropship" }).success).toBe(false);
  });

  it("flags quantities below MOQ", () => {
    expect(moqError(49, 50)).toBe("validation.belowMoq");
    expect(moqError(50, 50)).toBeNull();
    expect(moqError(0, 50)).toBe("validation.positiveInt");
  });

  it("allows only PDF, JPG, PNG and XLSX up to 10 MB", () => {
    expect(isAllowedUpload({ name: "a.pdf", size: 1000, type: "application/pdf" })).toBe(true);
    expect(isAllowedUpload({ name: "a.exe", size: 1000, type: "" })).toBe(false);
    expect(isAllowedUpload({ name: "a.png", size: 11 * 1024 * 1024, type: "image/png" })).toBe(false);
  });
});

describe("parseVideoUrl (STORY-03)", () => {
  it("accepts YouTube and Vimeo share, watch and embed URLs", () => {
    expect(parseVideoUrl("https://youtu.be/dQw4w9WgXcQ")).toEqual({ provider: "youtube", videoId: "dQw4w9WgXcQ" });
    expect(parseVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")).toEqual({ provider: "youtube", videoId: "dQw4w9WgXcQ" });
    expect(parseVideoUrl("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toEqual({ provider: "youtube", videoId: "dQw4w9WgXcQ" });
    expect(parseVideoUrl("https://vimeo.com/76979871")).toEqual({ provider: "vimeo", videoId: "76979871" });
    expect(parseVideoUrl("https://player.vimeo.com/video/76979871")).toEqual({ provider: "vimeo", videoId: "76979871" });
  });
  it("rejects other hosts, http and malformed ids", () => {
    for (const bad of ["https://evil.example/watch?v=dQw4w9WgXcQ", "http://youtu.be/dQw4w9WgXcQ", "https://youtu.be/short", "javascript:alert(1)", "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ", ""]) {
      expect(parseVideoUrl(bad)).toBeNull();
    }
  });
});
