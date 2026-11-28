import { describe, expect, it } from "vitest";
import { parseEnv } from "./env.ts";

describe("parseEnv (T0.10)", () => {
  it("applies development defaults", () => {
    const env = parseEnv({});
    expect(env.API_PORT).toBe(4000);
    expect(env.CORS_ORIGINS).toEqual(["http://localhost:3000", "http://localhost:5173"]);
    expect(env.CUSTOMER_PORTAL_ENABLED).toBe(false);
  });

  it("parses CSV and booleans", () => {
    const env = parseEnv({ CORS_ORIGINS: "https://a.com, https://b.com", CUSTOMER_PORTAL_ENABLED: "true" });
    expect(env.CORS_ORIGINS).toEqual(["https://a.com", "https://b.com"]);
    expect(env.CUSTOMER_PORTAL_ENABLED).toBe(true);
  });

  it("lists invalid variables by name without printing values", () => {
    expect(() => parseEnv({ API_PORT: "not-a-port", LOG_LEVEL: "loud" })).toThrow(/API_PORT[\s\S]*LOG_LEVEL/);
  });

  it("requires secrets and CORS origins in production", () => {
    expect(() => parseEnv({ NODE_ENV: "production" })).toThrow(/SESSION_SECRET, CSRF_SECRET, TOTP_ENCRYPTION_KEY, TURNSTILE_SECRET_KEY/);
    expect(() =>
      parseEnv({ NODE_ENV: "production", SESSION_SECRET: "x".repeat(40), CSRF_SECRET: "y".repeat(20), TOTP_ENCRYPTION_KEY: "k", TURNSTILE_SECRET_KEY: "t" }),
    ).toThrow(/CORS_ORIGINS/);
  });

  it("requires admin 2FA unless switched off outside production (SEC-02)", () => {
    expect(parseEnv({ NODE_ENV: "test" }).ADMIN_2FA_REQUIRED).toBe(true);
    expect(parseEnv({ NODE_ENV: "development", ADMIN_2FA_REQUIRED: "false" }).ADMIN_2FA_REQUIRED).toBe(false);
    const prod = { NODE_ENV: "production", SESSION_SECRET: "x".repeat(40), CSRF_SECRET: "y".repeat(20), TOTP_ENCRYPTION_KEY: "k", TURNSTILE_SECRET_KEY: "t", CORS_ORIGINS: "https://example.com" };
    expect(parseEnv(prod).ADMIN_2FA_REQUIRED).toBe(true);
    expect(() => parseEnv({ ...prod, ADMIN_2FA_REQUIRED: "false" })).toThrow(/ADMIN_2FA_REQUIRED/);
  });
});
