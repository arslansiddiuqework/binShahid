import type { RequestHandler } from "express";
import { badRequest } from "../lib/errors.ts";

export function hasOperatorKey(value: unknown, depth = 0): boolean {
  if (depth > 20 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((v) => hasOperatorKey(v, depth + 1));
  return Object.entries(value).some(([k, v]) => k.startsWith("$") || k.includes("\0") || hasOperatorKey(v, depth + 1));
}

/**
 * Rejects any request whose body, query or params contain keys starting with `$`
 * (e.g. `{"email": {"$ne": null}}`). Defence in depth next to Mongoose `sanitizeFilter`.
 * Replaces express-mongo-sanitize, which doesn't work with Express 5 (ADR-010).
 */
const queryHasDollar = (query: unknown) =>
  query !== null && typeof query === "object" && Object.keys(query).some((k) => k.includes("$"));

export const rejectOperatorKeys: RequestHandler = (req, _res, next) => {
  // Express 5's default "simple" query parser never builds nested objects, so `?a[$ne]=1` arrives as
  // the flat key "a[$ne]". No legitimate query uses "$", so any such key is rejected too.
  if (hasOperatorKey(req.body) || hasOperatorKey(req.query) || queryHasDollar(req.query) || hasOperatorKey(req.params)) {
    next(badRequest("Request contains forbidden keys"));
    return;
  }
  next();
};
