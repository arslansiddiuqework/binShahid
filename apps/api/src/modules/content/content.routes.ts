import { Router } from "express";
import { z } from "zod";
import { PAGE_KEYS, SERVICE_KEYS, type PageKey, type ServiceKey } from "@binshahid/shared/schemas";
import { requireRole } from "../../middleware/auth.ts";
import { validate } from "../../middleware/validate.ts";
import type { ContentService } from "./content.service.ts";

const serviceParams = z.object({ key: z.enum(SERVICE_KEYS) });
const pageParams = z.object({ key: z.enum(PAGE_KEYS) });

export function contentPublicRoutes(service: ContentService) {
  const router = Router();
  router.get("/services/:key", validate({ params: serviceParams }), async (req, res) => {
    const content = await service.publicService((req.validated.params as { key: ServiceKey }).key);
    if (!content) return void res.status(404).json({ error: { code: "not_found", message: "Content not found" } });
    res.set("Cache-Control", "public, max-age=60").json({ content });
  });
  router.get("/pages/:key", validate({ params: pageParams }), async (req, res) => {
    const content = await service.publicPage((req.validated.params as { key: PageKey }).key);
    if (!content) return void res.status(404).json({ error: { code: "not_found", message: "Content not found" } });
    res.set("Cache-Control", "public, max-age=60").json({ content });
  });
  return router;
}

/** Content editors edit pages and services (TECH-03). Body validated by the key's shared schema. */
export function contentAdminRoutes(service: ContentService) {
  const router = Router();
  const editors = requireRole("content_editor");
  router.get("/content", editors, async (_req, res) => {
    res.json(await service.adminList());
  });
  router.put("/content/services/:key", editors, validate({ params: serviceParams }), async (req, res) => {
    res.json({ content: await service.updateService((req.validated.params as { key: ServiceKey }).key, req.body, req.session.adminId as string) });
  });
  router.put("/content/pages/:key", editors, validate({ params: pageParams }), async (req, res) => {
    res.json({ content: await service.updatePage((req.validated.params as { key: PageKey }).key, req.body, req.session.adminId as string) });
  });
  return router;
}
