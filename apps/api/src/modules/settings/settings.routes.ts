import { Router } from "express";
import { z } from "zod";
import { SETTINGS_KEYS, type SettingsKey } from "@binshahid/shared/schemas";
import type { AdminRole } from "@binshahid/shared/enums";
import { requireRole } from "../../middleware/auth.ts";
import { validate } from "../../middleware/validate.ts";
import type { SettingsService } from "./settings.service.ts";

/** Who may edit which settings key (SEC-02). super_admin can edit everything. */
export const SETTINGS_EDITORS: Record<SettingsKey, AdminRole[]> = {
  "site-settings": ["content_editor"],
  navigation: ["content_editor"],
  "country-settings": [],
  "feature-flags": [],
  "notification-settings": [],
  "ai-settings": [],
};

const keyParams = z.object({ key: z.enum(SETTINGS_KEYS) });

export function settingsAdminRoutes(service: SettingsService) {
  const router = Router();
  router.get("/settings", requireRole("content_editor", "sales", "accounts", "operations"), async (_req, res) => {
    res.json(await service.getAll());
  });
  router.put(
    "/settings/:key",
    validate({ params: keyParams }),
    (req, res, next) => requireRole(...SETTINGS_EDITORS[(req.validated.params as { key: SettingsKey }).key])(req, res, next),
    async (req, res) => {
      const { key } = req.validated.params as { key: SettingsKey };
      // The body is validated by the key's shared zod schema inside service.set().
      res.json({ key, value: await service.set(key, req.body, req.session.adminId as string) });
    },
  );
  return router;
}

export function settingsPublicRoutes(service: SettingsService) {
  const router = Router();
  router.get("/settings", async (_req, res) => {
    res.set("Cache-Control", "public, max-age=60");
    res.json(await service.getPublic());
  });
  return router;
}
