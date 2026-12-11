import { rateLimit, type Options } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import type { RedisClient } from "../config/redis.ts";
import { tooManyRequests } from "../lib/errors.ts";

/** Presets from docs/08-SECURITY-CHECKLIST.md: login, forms, chat, webhooks. */
export const RATE_LIMITS = {
  /** Counts failed logins only (successful ones are skipped), so busy teams aren't locked out. */
  login: { windowMs: 15 * 60_000, limit: 5, skipSuccessfulRequests: true },
  /** Per-account lockout: 10 failed logins per email per 15 minutes, from any IP. */
  loginAccount: { windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true },
  customerLogin: { windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true },
  customerLoginAccount: { windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true },
  /** Customer sign-up, verification, reset and Google steps, per IP. */
  customerAccount: { windowMs: 15 * 60_000, limit: 30 },
  /** Account emails to one address, so nobody can flood an inbox. */
  customerEmail: { windowMs: 60 * 60_000, limit: 5 },
  forms: { windowMs: 10 * 60_000, limit: 10 },
  chat: { windowMs: 10 * 60_000, limit: 30 },
  webhook: { windowMs: 60_000, limit: 120 },
} as const;

/** Limits counted per email address in the request body rather than per IP. */
const PER_EMAIL = new Set<string>(["loginAccount", "customerLoginAccount", "customerEmail"]);

export type RateLimitName = keyof typeof RATE_LIMITS;

/**
 * Redis-backed rate limiter (keys `rl:<name>:*`). Without a Redis client (unit tests) it falls back
 * to the in-memory store. Errors use the standard `{ error: { code: "rate_limited" } }` shape.
 */
export function rateLimiter(name: RateLimitName, redis?: RedisClient, overrides: Partial<Options> = {}) {
  const preset = RATE_LIMITS[name];
  return rateLimit({
    windowMs: preset.windowMs,
    limit: preset.limit,
    skipSuccessfulRequests: "skipSuccessfulRequests" in preset ? preset.skipSuccessfulRequests : false,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    ...(redis
      ? {
          store: new RedisStore({
            prefix: `rl:${name}:`,
            sendCommand: (...args: string[]) => redis.sendCommand(args),
          }),
        }
      : {}),
    ...(PER_EMAIL.has(name)
      ? {
          keyGenerator: (req) => {
            const email = (req.body as { email?: unknown } | undefined)?.email;
            return typeof email === "string" ? `acct:${email.trim().toLowerCase().slice(0, 200)}` : "acct:unknown";
          },
        }
      : {}),
    handler: (_req, _res, next) => next(tooManyRequests()),
    ...overrides,
  });
}
