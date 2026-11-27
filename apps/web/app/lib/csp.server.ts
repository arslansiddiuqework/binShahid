import { randomBytes } from "node:crypto";

/** A fresh, unguessable nonce for every HTML response (base64, 128 bits). */
export function createNonce(): string {
  return randomBytes(16).toString("base64");
}

const origin = (url: string | undefined): string | null => {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
};

/**
 * Content-Security-Policy for the public website (T1.19, docs/08). Scripts run only with this
 * request's nonce; `strict-dynamic` lets those scripts load GA4 and Turnstile. Third parties are
 * limited to what the site uses: the API (images, forms), YouTube/Vimeo players (STORY-03),
 * Google Analytics after consent (TECH-02) and Cloudflare Turnstile (FORM-01).
 */
export function contentSecurityPolicy(nonce: string, opts: { apiUrl?: string; dev?: boolean; https?: boolean } = {}): string {
  const api = origin(opts.apiUrl);
  const ga = ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://www.googletagmanager.com"];
  const turnstile = "https://challenges.cloudflare.com";
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Host list is a fallback for browsers without strict-dynamic support.
    "script-src": [`'nonce-${nonce}'`, "'strict-dynamic'", "'self'", "https://www.googletagmanager.com", turnstile],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...(api ? [api] : []), ...ga],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...(api ? [api] : []), ...ga, turnstile, ...(opts.dev ? ["ws:", "wss:"] : [])],
    "frame-src": ["https://www.youtube-nocookie.com", "https://player.vimeo.com", turnstile],
    "media-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'self'"],
    "manifest-src": ["'self'"],
    "worker-src": ["'self'", "blob:"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (opts.https) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

/** Headers on every HTML page. HSTS is added by Caddy in production (it owns TLS). */
export function securityHeaders(nonce: string, opts: { apiUrl?: string; dev?: boolean; https?: boolean } = {}): Record<string, string> {
  return {
    // In development the policy is report-only: Vite's dev scripts aren't nonced. Production enforces it.
    [opts.dev ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy"]: contentSecurityPolicy(nonce, opts),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
}
