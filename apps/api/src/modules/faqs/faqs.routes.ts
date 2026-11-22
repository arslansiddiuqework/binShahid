import { Router } from "express";
import { faqInputSchema, faqPublicQuerySchema, idParamsSchema, type FaqInput } from "@binshahid/shared/schemas";
import type { z } from "zod";
import { requireRole } from "../../middleware/auth.ts";
import { validate } from "../../middleware/validate.ts";
import type { FaqsService } from "./faqs.service.ts";

export function faqsPublicRoutes(service: FaqsService) {
  const router = Router();
  router.get("/faqs", validate({ query: faqPublicQuerySchema }), async (req, res) => {
    res.set("Cache-Control", "public, max-age=60");
    res.json({ items: await service.listPublic(req.validated.query as z.infer<typeof faqPublicQuerySchema>) });
  });
  return router;
}

/** Content editors manage FAQs (VA-03, AI-02). */
export function faqsAdminRoutes(service: FaqsService) {
  const router = Router();
  const editors = requireRole("content_editor");
  router.get("/faqs", editors, async (_req, res) => {
    res.json({ items: await service.adminList() });
  });
  router.post("/faqs", editors, validate({ body: faqInputSchema }), async (req, res) => {
    res.status(201).json(await service.create(req.validated.body as FaqInput, req.session.adminId as string));
  });
  router.put("/faqs/:id", editors, validate({ params: idParamsSchema, body: faqInputSchema }), async (req, res) => {
    res.json(await service.update((req.validated.params as { id: string }).id, req.validated.body as FaqInput, req.session.adminId as string));
  });
  router.delete("/faqs/:id", editors, validate({ params: idParamsSchema }), async (req, res) => {
    await service.remove((req.validated.params as { id: string }).id, req.session.adminId as string);
    res.status(204).end();
  });
  return router;
}
