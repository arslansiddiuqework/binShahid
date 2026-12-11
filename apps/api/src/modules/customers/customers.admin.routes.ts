import { Router } from "express";
import type { z } from "zod";
import { customerListQuerySchema, customerStatusSchema, idParamsSchema, type CustomerStatus } from "@binshahid/shared/schemas";
import { requireRole } from "../../middleware/auth.ts";
import { validate } from "../../middleware/validate.ts";
import type { CustomersService } from "./customers.service.ts";

/** /v1/admin/customers: sales and accounts see customers; they can deactivate an account. */
export function customersAdminRoutes(service: CustomersService) {
  const router = Router();
  const roles = requireRole("sales", "accounts");
  router.get("/customers", roles, validate({ query: customerListQuerySchema }), async (req, res) => {
    res.json(await service.list(req.validated.query as z.infer<typeof customerListQuerySchema> & { status?: string; country?: string; q?: string }));
  });
  router.patch("/customers/:id/status", roles, validate({ params: idParamsSchema, body: customerStatusSchema }), async (req, res) => {
    res.json(await service.setStatus((req.validated.params as { id: string }).id, (req.validated.body as { status: CustomerStatus }).status, req.session.adminId as string));
  });
  return router;
}
