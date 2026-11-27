import { Router } from "express";
import { z } from "zod";
import { idParamsSchema, MAX_STORY_SCREENSHOTS, slugSchema, storyInputSchema, type StoryInput } from "@binshahid/shared/schemas";
import { requireRole } from "../../middleware/auth.ts";
import { validate } from "../../middleware/validate.ts";
import type { StoriesService } from "./stories.service.ts";

const slugParams = z.object({ slug: slugSchema });

/** /v1/public/success-stories — published stories only (STORY-01). */
export function storiesPublicRoutes(service: StoriesService) {
  const router = Router();
  router.get("/success-stories", async (_req, res) => {
    res.set("Cache-Control", "public, max-age=60");
    res.json({ items: await service.listPublic() });
  });
  router.get("/success-stories/:slug", validate({ params: slugParams }), async (req, res) => {
    const story = await service.getPublic((req.validated.params as { slug: string }).slug);
    if (!story) {
      res.status(404).json({ error: { code: "not_found", message: "Story not found" } });
      return;
    }
    res.set("Cache-Control", "public, max-age=60");
    res.json(story);
  });
  router.get(
    "/success-stories/:slug/screenshots/:index",
    validate({ params: slugParams.extend({ index: z.coerce.number().int().min(0).max(MAX_STORY_SCREENSHOTS - 1) }) }),
    async (req, res) => {
      const { slug, index } = req.validated.params as { slug: string; index: number };
      const file = await service.screenshot(slug, index);
      if (!file) {
        res.status(404).json({ error: { code: "not_found", message: "Image not found" } });
        return;
      }
      res.set({ "Content-Type": file.contentType, "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "cross-origin" });
      res.send(file.body);
    },
  );
  return router;
}

/** Content editors manage stories (STORY-02). */
export function storiesAdminRoutes(service: StoriesService) {
  const router = Router();
  const editors = requireRole("content_editor");
  router.get("/success-stories", editors, async (_req, res) => {
    res.json({ items: await service.adminList() });
  });
  router.post("/success-stories", editors, validate({ body: storyInputSchema }), async (req, res) => {
    res.status(201).json(await service.create(req.validated.body as StoryInput, req.session.adminId as string));
  });
  router.put("/success-stories/:id", editors, validate({ params: idParamsSchema, body: storyInputSchema }), async (req, res) => {
    res.json(await service.update((req.validated.params as { id: string }).id, req.validated.body as StoryInput, req.session.adminId as string));
  });
  router.delete("/success-stories/:id", editors, validate({ params: idParamsSchema }), async (req, res) => {
    await service.remove((req.validated.params as { id: string }).id, req.session.adminId as string);
    res.status(204).end();
  });
  return router;
}
