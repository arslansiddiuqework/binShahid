import request from "supertest";
import { describe, expect, it } from "vitest";
import { testApp } from "../helpers/app.ts";

describe("GET /v1/health", () => {
  it("returns ok without touching dependencies", async () => {
    const res = await request(testApp()).get("/v1/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok", service: "api", markets: ["AE", "SA"] });
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  it("readiness reports 503 when a dependency is down", async () => {
    const res = await request(testApp({ checks: { mongo: () => true, redis: () => false } })).get("/v1/health/ready");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: "not_ready", checks: { mongo: true, redis: false } });
  });

  it("readiness reports 200 when every dependency is up", async () => {
    const res = await request(testApp({ checks: { mongo: () => true } })).get("/v1/health/ready");
    expect(res.status).toBe(200);
  });
});

describe("API foundation (T0.12)", () => {
  it("returns the standard error shape for unknown routes", async () => {
    const res = await request(testApp()).get("/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: "not_found", message: "Route not found" } });
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("sets security headers (helmet)", async () => {
    const res = await request(testApp()).get("/v1/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["strict-transport-security"]).toBeTruthy();
  });

  it("allows CORS only for the web and admin origins", async () => {
    const ok = await request(testApp()).get("/v1/health").set("Origin", "http://localhost:5173");
    expect(ok.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(ok.headers["access-control-allow-credentials"]).toBe("true");
    const blocked = await request(testApp()).get("/v1/health").set("Origin", "https://evil.example");
    expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("rejects operator keys like $ne in the body or query", async () => {
    const body = await request(testApp()).post("/v1/health").send({ email: { $ne: null } });
    expect(body.status).toBe(400);
    expect(body.body.error.code).toBe("bad_request");
    const query = await request(testApp()).get("/v1/health?email[$ne]=x");
    expect(query.status).toBe(400);
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(testApp()).post("/v1/health").set("Content-Type", "application/json").send("{bad json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("bad_request");
  });

  it("serves an OpenAPI 3.1 document", async () => {
    const res = await request(testApp()).get("/v1/openapi.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.1.0");
    expect(Object.keys(res.body.paths)).toEqual(expect.arrayContaining(["/health", "/health/ready"]));
  });
});
