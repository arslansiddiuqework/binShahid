import { z } from "zod";
import { LEAD_STATUSES, RFQ_STATUSES, SERVICE_FORM_TYPES, SUPPLY_MODELS, COUNTRIES } from "../enums.ts";

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, { error: "validation.invalidChoice" });
export const idParamsSchema = z.object({ id: objectIdSchema });

const page = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().max(40).optional(),
};

/** Admin list filters (allow-listed; never passed raw into queries). */
export const enquiryListQuerySchema = z.object({
  ...page,
  status: z.enum(RFQ_STATUSES).optional(),
  type: z.enum(SERVICE_FORM_TYPES).optional(),
  country: z.enum(COUNTRIES).optional(),
  q: z.string().trim().max(100).optional(),
});
export const rfqListQuerySchema = z.object({
  ...page,
  status: z.enum(RFQ_STATUSES).optional(),
  supplyModel: z.enum(SUPPLY_MODELS).optional(),
  country: z.enum(COUNTRIES).optional(),
  q: z.string().trim().max(100).optional(),
});
export const leadListQuerySchema = z.object({ ...page, status: z.enum(LEAD_STATUSES).optional(), q: z.string().trim().max(100).optional() });

/** Status changes are recorded with time and actor (ADM-02). */
export const rfqStatusUpdateSchema = z.object({ status: z.enum(RFQ_STATUSES) });
export const leadStatusUpdateSchema = z.object({ status: z.enum(LEAD_STATUSES) });
