import express, { type ErrorRequestHandler, type Express } from "express";
import { COUNTRIES } from "@binshahid/shared/enums";

export const API_VERSION = "0.1.0";

/**
 * Builds the Express app without listening, so tests can use it with Supertest.
 * Security middleware, validation, sessions and module routers arrive in T0.05 / T0.12.
 */
export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  const v1 = express.Router();

  /** Liveness check used by Docker healthchecks and monitoring. */
  v1.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "api", version: API_VERSION, markets: COUNTRIES });
  });

  app.use("/v1", v1);

  // Unknown routes: standard error shape { error: { code, message } } (docs/02-ARCHITECTURE.md §4).
  app.use((_req, res) => {
    res.status(404).json({ error: { code: "not_found", message: "Route not found" } });
  });

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = typeof err?.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
    const message = status < 500 && err instanceof Error ? err.message : "Internal server error";
    res.status(status).json({ error: { code: status < 500 ? "bad_request" : "internal_error", message } });
  };
  app.use(errorHandler);

  return app;
}
