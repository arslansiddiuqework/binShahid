import { Router, type RequestHandler } from "express";
import { z } from "zod";
import {
  chatLeadSchema,
  enquiryListQuerySchema,
  enquirySubmissionSchema,
  idParamsSchema,
  leadListQuerySchema,
  leadStatusUpdateSchema,
  rfqListQuerySchema,
  rfqStatusUpdateSchema,
  rfqSubmitSchema,
} from "@binshahid/shared/schemas";
import type { LeadStatus, RfqStatus } from "@binshahid/shared/enums";
import { requireRole } from "../middleware/auth.ts";
import { validate } from "../middleware/validate.ts";
import { parseFormBody, publicUpload } from "../lib/attachments.ts";
import { badRequest } from "../lib/errors.ts";
import { verifyTurnstile } from "../lib/turnstile.ts";
import { hasOperatorKey } from "../middleware/reject-operator-keys.ts";
import type { LeadsService } from "./leads/leads.service.ts";
import type { RfqsService } from "./rfqs/rfqs.service.ts";
import type { ServiceRequestsService } from "./service-requests/service-requests.service.ts";

interface Services {
  enquiries: ServiceRequestsService;
  rfqs: RfqsService;
  leads: LeadsService;
  turnstileSecret?: string | undefined;
  formsLimiter: RequestHandler;
  chatLimiter: RequestHandler;
}

/** Accepts multipart (`data` JSON + `files[]`) or JSON, then checks Turnstile. */
export function formBody(turnstileSecret: string | undefined): RequestHandler[] {
  return [
    (req, res, next) =>
      publicUpload.array("files", 5)(req, res, (err: unknown) => {
        if (err) return next(badRequest("Attachments must be PDF, JPG, PNG or XLSX, up to 10 MB each, max 5 files."));
        next();
      }),
    async (req, _res, next) => {
      try {
        req.body = parseFormBody(req.body);
        // Multipart JSON is parsed after the global operator-key check, so check it again here.
        if (hasOperatorKey(req.body)) throw badRequest("Request contains forbidden keys");
        const token = (req.body as { turnstileToken?: unknown } | undefined)?.turnstileToken;
        await verifyTurnstile(turnstileSecret, token, req.ip);
        next();
      } catch (err) {
        next(err);
      }
    },
  ];
}

/** Turnstile for JSON bodies (the token is read before zod strips unknown keys). */
export function turnstileFromBody(turnstileSecret: string | undefined): RequestHandler {
  return async (req, _res, next) => {
    try {
      await verifyTurnstile(turnstileSecret, (req.body as { turnstileToken?: unknown } | undefined)?.turnstileToken, req.ip);
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** POST /v1/public/{enquiries,rfqs,leads} — rate-limited, validated, spam-checked. */
export function publicSubmissionRoutes(s: Services) {
  const router = Router();
  router.post("/enquiries", s.formsLimiter, ...formBody(s.turnstileSecret), validate({ body: enquirySubmissionSchema }), async (req, res) => {
    res.status(201).json(await s.enquiries.create(req.validated.body as z.infer<typeof enquirySubmissionSchema>, req.files as Express.Multer.File[] | undefined));
  });
  router.post("/rfqs", s.formsLimiter, ...formBody(s.turnstileSecret), validate({ body: rfqSubmitSchema }), async (req, res) => {
    res.status(201).json(await s.rfqs.create(req.validated.body as z.infer<typeof rfqSubmitSchema>, req.files as Express.Multer.File[] | undefined));
  });
  // Each lead sends team emails and a CRM sync, so the chat form needs the same spam check as other forms.
  router.post("/leads", s.chatLimiter, turnstileFromBody(s.turnstileSecret), validate({ body: chatLeadSchema }), async (req, res) => {
    res.status(201).json(await s.leads.create(req.validated.body as z.infer<typeof chatLeadSchema>));
  });
  return router;
}

const attachmentParams = idParamsSchema.extend({ index: z.coerce.number().int().min(0).max(4) });

/** /v1/admin/{enquiries,rfqs,leads} — role-checked lists, details and status changes (ADM-02). */
export function adminSubmissionRoutes(s: Pick<Services, "enquiries" | "rfqs" | "leads">) {
  const router = Router();
  const sales = requireRole("sales", "operations");
  const adminId = (req: Parameters<RequestHandler>[0]) => req.session.adminId as string;

  router.get("/enquiries", sales, validate({ query: enquiryListQuerySchema }), async (req, res) => {
    res.json(await s.enquiries.list(req.validated.query as z.infer<typeof enquiryListQuerySchema>));
  });
  router.get("/enquiries/:id", sales, validate({ params: idParamsSchema }), async (req, res) => {
    res.json(await s.enquiries.get((req.validated.params as { id: string }).id));
  });
  router.patch("/enquiries/:id/status", sales, validate({ params: idParamsSchema, body: rfqStatusUpdateSchema }), async (req, res) => {
    res.json(await s.enquiries.setStatus((req.validated.params as { id: string }).id, (req.validated.body as { status: RfqStatus }).status, adminId(req)));
  });
  router.get("/enquiries/:id/attachments/:index", sales, validate({ params: attachmentParams }), async (req, res) => {
    const { id, index } = req.validated.params as { id: string; index: number };
    res.json({ url: await s.enquiries.attachmentUrl(id, index) });
  });

  router.get("/rfqs", sales, validate({ query: rfqListQuerySchema }), async (req, res) => {
    res.json(await s.rfqs.list(req.validated.query as z.infer<typeof rfqListQuerySchema>));
  });
  router.get("/rfqs/:id", sales, validate({ params: idParamsSchema }), async (req, res) => {
    res.json(await s.rfqs.get((req.validated.params as { id: string }).id));
  });
  router.patch("/rfqs/:id/status", sales, validate({ params: idParamsSchema, body: rfqStatusUpdateSchema }), async (req, res) => {
    res.json(await s.rfqs.setStatus((req.validated.params as { id: string }).id, (req.validated.body as { status: RfqStatus }).status, adminId(req)));
  });
  router.get("/rfqs/:id/attachments/:index", sales, validate({ params: attachmentParams }), async (req, res) => {
    const { id, index } = req.validated.params as { id: string; index: number };
    res.json({ url: await s.rfqs.attachmentUrl(id, index) });
  });

  router.get("/leads", requireRole("sales"), validate({ query: leadListQuerySchema }), async (req, res) => {
    res.json(await s.leads.list(req.validated.query as z.infer<typeof leadListQuerySchema>));
  });
  router.patch("/leads/:id/status", requireRole("sales"), validate({ params: idParamsSchema, body: leadStatusUpdateSchema }), async (req, res) => {
    res.json(await s.leads.setStatus((req.validated.params as { id: string }).id, (req.validated.body as { status: LeadStatus }).status, adminId(req)));
  });
  return router;
}
