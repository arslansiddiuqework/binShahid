import { Router } from "express";
import { requireRole } from "../../middleware/auth.ts";
import { adminsService } from "./admins.service.ts";

/** Admin user management — super_admin only (SEC-02). Full CRUD screens arrive with T0.14. */
export function adminsRoutes() {
  const router = Router();
  router.get("/admins", requireRole("super_admin"), async (_req, res) => {
    res.json({ items: await adminsService.list() });
  });
  return router;
}
