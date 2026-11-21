import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../lib/errors.ts";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "not_found", message: "Route not found" } });
};

/** Every error leaves the API as `{ error: { code, message, details? } }` (docs/02-ARCHITECTURE.md §4). */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "validation_error",
        message: "Some fields are invalid",
        details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message, code: i.code })),
      },
    });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) } });
    return;
  }
  if (err?.code === "EBADCSRFTOKEN") {
    res.status(403).json({ error: { code: "csrf_invalid", message: "Your session token is missing or expired. Reload and try again." } });
    return;
  }
  // body-parser errors (malformed JSON, payload too large) carry a 4xx status.
  const status = typeof err?.status === "number" && err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status >= 500) req.log?.error({ err }, "unhandled error");
  res.status(status).json({
    error: {
      code: status === 413 ? "payload_too_large" : status < 500 ? "bad_request" : "internal_error",
      message: status < 500 ? "Malformed request" : "Internal server error",
    },
  });
};
