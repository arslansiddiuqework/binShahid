import { RedisStore } from "connect-redis";
import session from "express-session";
import type { Env } from "../config/env.ts";
import type { RedisClient } from "../config/redis.ts";

export const ADMIN_SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

export const CUSTOMER_SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Customer session: its own cookie, path and Redis prefix, so it can never act as an admin session. */
export function customerSession(env: Env, redis?: RedisClient) {
  return session({
    name: env.CUSTOMER_SESSION_COOKIE,
    secret: env.SESSION_SECRET,
    ...(redis ? { store: new RedisStore({ client: redis, prefix: "sess:customer:" }) } : {}),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    // "lax" still sends the cookie on the redirect back from Google.
    cookie: { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax", maxAge: CUSTOMER_SESSION_MAX_AGE_MS, path: "/v1/portal" },
  });
}

/**
 * Admin session (ADR-007): httpOnly cookie, server-side data in Redis under `sess:admin:*`.
 * Without Redis (unit tests) express-session's MemoryStore is used.
 */
export function adminSession(env: Env, redis?: RedisClient) {
  return session({
    name: env.ADMIN_SESSION_COOKIE,
    secret: env.SESSION_SECRET,
    ...(redis ? { store: new RedisStore({ client: redis, prefix: "sess:admin:" }) } : {}),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: ADMIN_SESSION_MAX_AGE_MS,
      path: "/v1/admin",
    },
  });
}
