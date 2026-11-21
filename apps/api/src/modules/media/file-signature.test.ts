import { describe, expect, it } from "vitest";
import { detectMediaType, matchesDeclaredType } from "./file-signature.ts";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const PDF = Buffer.from("%PDF-1.7\n");
const ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0]);

describe("file signatures", () => {
  it("detects real types from bytes", () => {
    expect(detectMediaType(PNG)).toBe("image/png");
    expect(detectMediaType(JPG)).toBe("image/jpeg");
    expect(detectMediaType(PDF)).toBe("application/pdf");
    expect(detectMediaType(Buffer.from("<script>alert(1)</script>"))).toBeNull();
  });

  it("rejects files whose bytes don't match the declared type", () => {
    expect(matchesDeclaredType(PNG, "image/png")).toBe(true);
    expect(matchesDeclaredType(PDF, "image/png")).toBe(false);
    expect(matchesDeclaredType(Buffer.from("not an image"), "image/jpeg")).toBe(false);
  });

  it("accepts a ZIP container only as XLSX", () => {
    expect(matchesDeclaredType(ZIP, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).toBe(true);
    expect(matchesDeclaredType(ZIP, "application/pdf")).toBe(false);
  });
});
