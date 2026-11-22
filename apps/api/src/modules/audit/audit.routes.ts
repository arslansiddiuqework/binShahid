import { Router } from "express";
import { z } from "zod";
import { requireRole } from "../../middleware/auth.ts";
import { validate } from "../../middleware/validate.ts";
import { listAudit } from "./audit.service.ts";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  entity: z.enum(["settings", "rfq", "service-request", "lead", "media", "faq", "service", "page", "admin"]).optional(),
  entityId: z.string().max(64).optional(),
});

/** Audit log viewer — super_admin only (ADM-05). Read-only. */
export function auditRoutes() {
  const router = Router();
  router.get("/audit", requireRole("super_admin"), validate({ query: querySchema }), async (req, res) => {
    res.json(await listAudit(req.validated.query as z.infer<typeof querySchema>));
  });
  return router;
}
