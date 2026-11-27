import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, createNonce, securityHeaders } from "../app/lib/csp.server";

const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("website CSP and security headers (T1.19)", () => {
  it("uses a fresh nonce per response", () => {
    const a = createNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(createNonce()).not.toBe(a);
  });

  it("allows scripts only with the nonce (no unsafe-inline / unsafe-eval)", () => {
    const csp = contentSecurityPolicy("abc", { apiUrl: "https://api.binshahidnexus.com/v1", https: true });
    expect(directive(csp, "script-src")).toContain("'nonce-abc'");
    expect(directive(csp, "script-src")).toContain("'strict-dynamic'");
    expect(directive(csp, "script-src")).not.toMatch(/unsafe-(inline|eval)/);
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("permits only the third parties the site uses", () => {
    const csp = contentSecurityPolicy("n", { apiUrl: "https://api.binshahidnexus.com/v1" });
    expect(directive(csp, "frame-src")).toBe("frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://challenges.cloudflare.com");
    expect(directive(csp, "img-src")).toContain("https://api.binshahidnexus.com");
    expect(directive(csp, "connect-src")).toContain("https://api.binshahidnexus.com");
    expect(directive(csp, "connect-src")).not.toContain("ws:");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  it("is report-only in development and enforced in production, with the standard headers", () => {
    const prod = securityHeaders("n");
    expect(prod["Content-Security-Policy"]).toBeTruthy();
    expect(prod).toMatchObject({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "strict-origin-when-cross-origin", "Cross-Origin-Opener-Policy": "same-origin" });
    const dev = securityHeaders("n", { dev: true });
    expect(dev["Content-Security-Policy"]).toBeUndefined();
    expect(dev["Content-Security-Policy-Report-Only"]).toContain("ws:");
  });
});
