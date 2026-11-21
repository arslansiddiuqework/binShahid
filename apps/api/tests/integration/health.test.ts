import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.ts";

describe("GET /v1/health", () => {
  it("returns ok", async () => {
    const res = await request(createApp()).get("/v1/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok", service: "api", markets: ["AE", "SA"] });
  });

  it("returns the standard error shape for unknown routes", async () => {
    const res = await request(createApp()).get("/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: "not_found", message: "Route not found" } });
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
