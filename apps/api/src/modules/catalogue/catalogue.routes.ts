import { Router } from "express";
import { z } from "zod";
import { MARKETPLACES } from "@binshahid/shared/enums";
import { catalogueQuerySchema, countryQuerySchema, slugSchema, type CatalogueQuery } from "@binshahid/shared/schemas";
import { validate } from "../../middleware/validate.ts";
import type { CatalogueService } from "./catalogue.service.ts";

/** /v1/public/catalogue/* — read-only, published data only. */
export function catalogueRoutes(service: CatalogueService) {
  const router = Router();
  const cacheHeader = (res: import("express").Response) => res.set("Cache-Control", "public, max-age=60");

  router.get("/catalogue/products", validate({ query: catalogueQuerySchema }), async (req, res) => {
    cacheHeader(res);
    res.json({ items: await service.list(req.validated.query as CatalogueQuery) });
  });

  router.get("/catalogue/categories", validate({ query: countryQuerySchema }), async (req, res) => {
    cacheHeader(res);
    res.json({ items: await service.categories((req.validated.query as z.infer<typeof countryQuerySchema>).country) });
  });

  router.get(
    "/catalogue/products/:slug",
    validate({ params: z.object({ slug: slugSchema }), query: countryQuerySchema }),
    async (req, res) => {
      const { slug } = req.validated.params as { slug: string };
      const { country } = req.validated.query as z.infer<typeof countryQuerySchema>;
      const result = await service.get(slug, country);
      if (!result.exists) {
        res.status(404).json({ error: { code: "not_found", message: "Product not found" } });
        return;
      }
      cacheHeader(res);
      res.json(result);
    },
  );

  router.get(
    "/catalogue/eligible",
    validate({ query: countryQuerySchema.extend({ marketplace: z.enum(MARKETPLACES) }) }),
    async (req, res) => {
      const { country, marketplace } = req.validated.query as { country: "AE" | "SA"; marketplace: "amazon" | "noon" };
      cacheHeader(res);
      res.json({ items: (await service.eligible(marketplace, country)).map(({ id, name, sku, moq }) => ({ id, name, sku, moq })) });
    },
  );

  router.get("/catalogue/slugs", async (_req, res) => {
    cacheHeader(res);
    res.json({ items: await service.slugs() });
  });
  return router;
}
