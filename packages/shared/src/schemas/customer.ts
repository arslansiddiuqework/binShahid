import { z } from "zod";
import { COUNTRIES, type Country, type Currency, type RfqStatus, type SupplyModel } from "../enums.ts";
import { countrySchema, msg, phoneSchema, requiredText } from "./common.ts";

/** Customer accounts (CUST-03): sign-up, sign-in and profile. Shared by the API and the website forms. */
const emailField = z.email({ error: msg.email }).max(200, { error: msg.tooLong }).transform((v) => v.trim().toLowerCase());

/** At least 10 characters; length beats composition rules (NIST 800-63B). */
export const customerPasswordSchema = z.string().min(10, { error: "validation.passwordMin" }).max(200, { error: msg.tooLong });

const profileFields = {
  firstName: requiredText(60),
  lastName: requiredText(60),
  phone: phoneSchema,
  country: countrySchema,
  address: requiredText(300),
};
const accountTerms = { terms: z.literal(true, { error: "validation.terms" }) };

export const customerRegisterSchema = z.object({ ...profileFields, email: emailField, password: customerPasswordSchema, ...accountTerms });
export type CustomerRegisterInput = z.infer<typeof customerRegisterSchema>;

/** Sign-up with Google: the email comes verified from Google, the visitor adds the rest. */
export const customerGoogleCompleteSchema = z.object({ ...profileFields, ...accountTerms });
export type CustomerGoogleCompleteInput = z.infer<typeof customerGoogleCompleteSchema>;

export const customerProfileSchema = z.object(profileFields);
export type CustomerProfileInput = z.infer<typeof customerProfileSchema>;

export const customerLoginSchema = z.object({ email: emailField, password: z.string().min(1, { error: msg.required }).max(200) });
export type CustomerLoginInput = z.infer<typeof customerLoginSchema>;

export const customerEmailSchema = z.object({ email: emailField });

const oneTimeToken = z.string().regex(/^[\w-]{43}$/);
export const customerVerifySchema = z.object({ token: oneTimeToken });
export const customerResetSchema = z.object({ token: oneTimeToken, password: customerPasswordSchema });

export const CUSTOMER_STATUSES = ["active", "inactive"] as const;
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];
export const customerStatusSchema = z.object({ status: z.enum(CUSTOMER_STATUSES) });
export const customerListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(CUSTOMER_STATUSES).optional(),
  country: z.enum(COUNTRIES).optional(),
  q: z.string().trim().max(100).optional(),
});

/** What a signed-in customer sees about their own account. */
export interface PortalCustomer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: Country;
  address: string;
}

export interface PortalSession {
  customer: PortalCustomer | null;
  /** "Continue with Google" works only when the API has Google credentials. */
  googleEnabled: boolean;
  /** Signed in with Google but the sign-up details aren't filled in yet. */
  googlePending: { email: string; firstName: string; lastName: string } | null;
}

export interface PortalRfq {
  id: string;
  reference: string;
  status: RfqStatus;
  supplyModel: SupplyModel;
  country: Country;
  currency: Currency;
  lineCount: number;
  createdAt: string;
}
