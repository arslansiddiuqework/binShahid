import { Router } from "express";
import { z } from "zod";
import { COUNTRIES } from "@binshahid/shared/enums";
import { registry } from "../../openapi/registry.ts";
import { API_VERSION } from "../../version.ts";

export type ReadinessCheck = () => boolean | Promise<boolean>;

const healthSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("api"),
  version: z.string(),
  markets: z.array(z.enum(COUNTRIES)),
});
const readySchema = z.object({ status: z.enum(["ready", "not_ready"]), checks: z.record(z.string(), z.boolean()) });

registry.registerPath({
  method: "get",
  path: "/health",
  summary: "Liveness check",
  tags: ["system"],
  responses: { 200: { description: "API process is up", content: { "application/json": { schema: healthSchema } } } },
});
registry.registerPath({
  method: "get",
  path: "/health/ready",
  summary: "Readiness check (MongoDB, Redis)",
  tags: ["system"],
  responses: {
    200: { description: "All dependencies reachable", content: { "application/json": { schema: readySchema } } },
    503: { description: "A dependency is down", content: { "application/json": { schema: readySchema } } },
  },
});

/** Liveness never touches dependencies; readiness runs each injected check. */
export function healthRouter(checks: Record<string, ReadinessCheck>): Router {
  const router = Router();
  router.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "api", version: API_VERSION, markets: [...COUNTRIES] });
  });
  router.get("/health/ready", async (_req, res) => {
    const results: Record<string, boolean> = {};
    for (const [name, check] of Object.entries(checks)) {
      try {
        results[name] = await check();
      } catch {
        results[name] = false;
      }
    }
    const ok = Object.values(results).every(Boolean);
    res.status(ok ? 200 : 503).json({ status: ok ? "ready" : "not_ready", checks: results });
  });
  return router;
}
