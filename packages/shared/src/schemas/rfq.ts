import { z } from "zod";
import { PREP_REQUIREMENTS, SUPPLY_MODELS } from "../enums.ts";
import {
  consentSchema,
  contactSchema,
  countrySchema,
  msg,
  optionalText,
  positiveInt,
  requiredText,
} from "./common.ts";

export const rfqLineSchema = z.object({
  productId: requiredText(64),
  sku: requiredText(64),
  qty: positiveInt,
});
export type RfqLineInput = z.infer<typeof rfqLineSchema>;

/** RFQ submission (CAT-03, CAT-06, CAT-07). MOQ is checked against product data separately. */
export const rfqSubmitSchema = z.object({
  country: countrySchema,
  supplyModel: z.enum(SUPPLY_MODELS, { error: msg.invalidChoice }),
  lines: z.array(rfqLineSchema).min(1, { error: msg.minOne }),
  /** Amazon FBA / Noon FBN preparation (MKT-02); ignored for wholesale. */
  prepRequirements: z.array(z.enum(PREP_REQUIREMENTS)).max(PREP_REQUIREMENTS.length).default([]),
  contact: contactSchema,
  notes: optionalText(2000),
  consent: consentSchema,
});
export type RfqSubmitInput = z.infer<typeof rfqSubmitSchema>;

/** Returns an i18n error key when qty is below MOQ (CAT-04), otherwise null. */
export function moqError(qty: number, moq: number): string | null {
  if (!Number.isInteger(qty) || qty < 1) return msg.positiveInt;
  if (qty < moq) return "validation.belowMoq";
  return null;
}
