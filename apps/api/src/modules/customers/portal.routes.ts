import { Router, type RequestHandler } from "express";
import type { z } from "zod";
import { catalogueQuerySchema, countryQuerySchema, customerProfileSchema, rfqSubmitSchema, type CatalogueQuery, type CustomerProfileInput } from "@binshahid/shared/schemas";
import { validate } from "../../middleware/validate.ts";
import type { CatalogueService } from "../catalogue/catalogue.service.ts";
import type { RfqsService } from "../rfqs/rfqs.service.ts";
import { toPortalCustomer, type CustomerDoc } from "./customer.model.ts";
import type { CustomersService } from "./customers.service.ts";

interface Deps {
  service: CustomersService;
  catalogue: CatalogueService;
  rfqs: RfqsService;
  formsLimiter: RequestHandler;
  formBody: RequestHandler[];
}

/** /v1/portal/* after requireCustomer. Every query uses the session's customer, never an id from the client. */
export function portalRoutes({ service, catalogue, rfqs, formsLimiter, formBody }: Deps) {
  const router = Router();
  const me = (req: Parameters<RequestHandler>[0]) => req.customer as CustomerDoc;

  router.patch("/profile", validate({ body: customerProfileSchema }), async (req, res) => {
    res.json({ customer: toPortalCustomer(await service.updateProfile(String(me(req)._id), req.validated.body as CustomerProfileInput)) });
  });

  /** Catalogue with the customer's indicative prices (CAT-02). */
  router.get("/catalogue/products", validate({ query: catalogueQuerySchema.pick({ country: true }) }), async (req, res) => {
    res.json({ items: await catalogue.list(req.validated.query as z.infer<typeof countryQuerySchema> as CatalogueQuery, "customer") });
  });

  router.get("/rfqs", async (req, res) => {
    res.json({ items: await rfqs.listForCustomer(String(me(req)._id)) });
  });
  router.post("/rfqs", formsLimiter, ...formBody, validate({ body: rfqSubmitSchema }), async (req, res) => {
    res.status(201).json(await rfqs.create(req.validated.body as z.infer<typeof rfqSubmitSchema>, req.files as Express.Multer.File[] | undefined, String(me(req)._id)));
  });

  return router;
}
