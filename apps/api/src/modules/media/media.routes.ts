import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { MEDIA_MAX_BYTES, mediaUploadSchema } from "@binshahid/shared/schemas";
import { requireRole } from "../../middleware/auth.ts";
import { validate } from "../../middleware/validate.ts";
import { badRequest } from "../../lib/errors.ts";
import type { MediaService } from "./media.service.ts";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MEDIA_MAX_BYTES, files: 1, fields: 5 } });
const idParams = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) });

/** /v1/admin/media — content editors manage images and documents (T0.04). */
export function mediaRoutes(service: MediaService) {
  const router = Router();
  const editors = requireRole("content_editor");

  router.get("/media", editors, async (_req, res) => {
    res.json({ items: await service.list() });
  });

  router.post(
    "/media",
    editors,
    (req, res, next) =>
      upload.single("file")(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) return next(badRequest(err.code === "LIMIT_FILE_SIZE" ? "File is larger than 10 MB" : "Upload rejected"));
        next(err as Error | undefined);
      }),
    validate({ body: mediaUploadSchema }),
    async (req, res) => {
      if (!req.file) throw badRequest("Attach a file");
      const { alt } = req.validated.body as { alt: string };
      const media = await service.upload({
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        declaredType: req.file.mimetype,
        alt,
        adminId: req.session.adminId as string,
      });
      res.status(201).json(media);
    },
  );

  router.get("/media/:id/url", editors, validate({ params: idParams }), async (req, res) => {
    res.json({ url: await service.signedUrl((req.validated.params as { id: string }).id) });
  });

  router.delete("/media/:id", editors, validate({ params: idParams }), async (req, res) => {
    await service.remove((req.validated.params as { id: string }).id, req.session.adminId);
    res.status(204).end();
  });
  return router;
}
