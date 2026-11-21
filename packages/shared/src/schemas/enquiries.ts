import { z } from "zod";
import {
  DESTINATION_TYPES,
  MARKETPLACES,
  PL_STAGES,
  PREP_REQUIREMENTS,
  SERVICE_FORM_TYPES,
  SHIPPING_METHODS,
  THREEPL_SERVICES,
  VA_SERVICES,
  VOLUME_UNITS,
} from "../enums.ts";
import {
  consentSchema,
  contactSchema,
  countrySchema,
  msg,
  optionalText,
  positiveInt,
  requiredText,
} from "./common.ts";

const base = {
  contact: contactSchema,
  consent: consentSchema,
};

/** General enquiry / Request a Quote (PAGE-02). */
export const generalEnquirySchema = z.object({
  ...base,
  service: z.enum(SERVICE_FORM_TYPES, { error: msg.invalidChoice }),
  message: requiredText(4000),
});
export type GeneralEnquiryInput = z.infer<typeof generalEnquirySchema>;

/** Amazon FBA / Noon FBN request (MKT-01, MKT-02). */
export const fbaFbnRequestSchema = z.object({
  ...base,
  marketplace: z.enum(MARKETPLACES, { error: msg.invalidChoice }),
  destinationCountry: countrySchema,
  lines: z
    .array(
      z.object({
        productId: requiredText(64),
        qty: positiveInt,
      }),
    )
    .min(1, { error: msg.minOne }),
  prepRequirements: z.array(z.enum(PREP_REQUIREMENTS)).default([]),
  prepNotes: optionalText(2000),
});
export type FbaFbnRequestInput = z.infer<typeof fbaFbnRequestSchema>;

/**
 * China sourcing & logistics request (CHN-01, CHN-02).
 * `insuranceRequested` is only shown when the `offersInsurance` flag is on (CHN-04).
 */
export const chinaRequestSchema = z.object({
  ...base,
  productType: requiredText(200),
  supplierKnown: z.boolean().default(false),
  supplierName: optionalText(200),
  originCity: optionalText(120),
  destinationCountry: countrySchema,
  destinationCity: requiredText(120),
  destinationType: z.enum(DESTINATION_TYPES, { error: msg.invalidChoice }),
  destinationDetail: optionalText(300),
  cartons: positiveInt,
  dimensions: z.object({
    l: positiveInt,
    w: positiveInt,
    h: positiveInt,
    unit: z.enum(["cm", "in"]).default("cm"),
  }),
  grossWeightKg: positiveInt,
  shippingMethod: z.enum(SHIPPING_METHODS, { error: msg.invalidChoice }),
  insuranceRequested: z.boolean().optional(),
  notes: optionalText(2000),
});
export type ChinaRequestInput = z.infer<typeof chinaRequestSchema>;

/** 3PL enquiry (TPL-06). */
export const threePlRequestSchema = z.object({
  ...base,
  warehouseCountry: countrySchema,
  products: requiredText(1000),
  monthlyVolume: positiveInt,
  volumeUnit: z.enum(VOLUME_UNITS, { error: msg.invalidChoice }),
  services: z.array(z.enum(THREEPL_SERVICES)).min(1, { error: msg.minOne }),
  startDate: optionalText(20),
  notes: optionalText(2000),
});
export type ThreePlRequestInput = z.infer<typeof threePlRequestSchema>;

/** Virtual Assistant enquiry (VA-04). */
export const vaRequestSchema = z.object({
  ...base,
  marketplaces: z.array(z.enum(MARKETPLACES)).min(1, { error: msg.minOne }),
  services: z.array(z.enum(VA_SERVICES)).min(1, { error: msg.minOne }),
  listingsCount: positiveInt,
  preferredPackage: optionalText(120),
  notes: optionalText(2000),
});
export type VaRequestInput = z.infer<typeof vaRequestSchema>;

/** Private label enquiry — Amazon or Noon (PL-04). */
export const privateLabelRequestSchema = z.object({
  ...base,
  marketplace: z.enum(MARKETPLACES, { error: msg.invalidChoice }),
  productIdea: requiredText(500),
  targetCountry: countrySchema,
  budgetRange: optionalText(120),
  stage: z.enum(PL_STAGES, { error: msg.invalidChoice }),
  notes: optionalText(2000),
});
export type PrivateLabelRequestInput = z.infer<typeof privateLabelRequestSchema>;

/** Lead captured by the chat widget when handing off to the team (AI-07, AI-08). */
export const chatLeadSchema = z.object({
  name: requiredText(120),
  company: optionalText(160),
  country: countrySchema,
  email: z.email({ error: msg.email }),
  whatsapp: optionalText(25),
  service: z.enum(SERVICE_FORM_TYPES, { error: msg.invalidChoice }),
  quantity: optionalText(120),
  details: requiredText(2000),
  consent: consentSchema,
});
export type ChatLeadInput = z.infer<typeof chatLeadSchema>;

/**
 * One endpoint accepts every service enquiry (T1.07); `type` selects the form's schema.
 * Private label forms pin the marketplace to their page.
 */
export const enquirySubmissionSchema = z.discriminatedUnion("type", [
  generalEnquirySchema.extend({ type: z.literal("general") }),
  fbaFbnRequestSchema.extend({ type: z.literal("fba_fbn") }),
  chinaRequestSchema.extend({ type: z.literal("china") }),
  threePlRequestSchema.extend({ type: z.literal("3pl") }),
  vaRequestSchema.extend({ type: z.literal("va") }),
  privateLabelRequestSchema.extend({ type: z.literal("private_label_amazon"), marketplace: z.literal("amazon") }),
  privateLabelRequestSchema.extend({ type: z.literal("private_label_noon"), marketplace: z.literal("noon") }),
]);
export type EnquirySubmission = z.infer<typeof enquirySubmissionSchema>;
