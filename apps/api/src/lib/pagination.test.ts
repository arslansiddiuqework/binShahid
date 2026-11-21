import { describe, expect, it } from "vitest";
import { pageOf, paginationSchema, parseSort, toSkip } from "./pagination.ts";

describe("pagination", () => {
  it("defaults and caps the limit at 100", () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(paginationSchema.safeParse({ limit: "500" }).success).toBe(false);
    expect(toSkip({ page: 3, limit: 20 })).toEqual({ skip: 40, limit: 20 });
  });

  it("only sorts by allow-listed fields", () => {
    const allowed = ["createdAt", "status"] as const;
    expect(parseSort("-createdAt", allowed, { createdAt: -1 })).toEqual({ createdAt: -1 });
    expect(parseSort("status", allowed, { createdAt: -1 })).toEqual({ status: 1 });
    expect(parseSort("$where", allowed, { createdAt: -1 })).toEqual({ createdAt: -1 });
    expect(parseSort({ $gt: 1 }, allowed, { createdAt: -1 })).toEqual({ createdAt: -1 });
  });

  it("builds page metadata", () => {
    expect(pageOf(["a"], 41, { page: 1, limit: 20 })).toMatchObject({ total: 41, pages: 3 });
  });
});
