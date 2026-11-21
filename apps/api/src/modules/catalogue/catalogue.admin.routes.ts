import { Router } from "express";
import { requireRole } from "../../middleware/auth.ts";
import type { CatalogueService } from "./catalogue.service.ts";

/**
 * Read-only product list for admins (T2.02 foundation). Create/edit/import screens follow in T2.02/T2.12.
 * Includes admin-only fields (stockQty, unpublished products).
 */
export function catalogueAdminRoutes(service: CatalogueService) {
  const router = Router();
  router.get("/products", requireRole("content_editor", "sales", "operations"), async (_req, res) => {
    res.json({ items: await service.adminList() });
  });
  return router;
}
