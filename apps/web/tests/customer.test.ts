import { describe, expect, it } from "vitest";
import { safeNext } from "../app/lib/customer";

describe("safeNext", () => {
  it("keeps same-site paths", () => expect(safeNext("/wholesale-products/x")).toBe("/wholesale-products/x"));
  it.each([null, "", "https://evil.example", "//evil.example", "/\\evil.example", "/a\\b", "javascript:alert(1)"])("refuses %s", (v) => expect(safeNext(v)).toBeNull());
});
