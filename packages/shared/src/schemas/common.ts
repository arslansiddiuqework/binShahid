import { z } from "zod";
import { COUNTRIES } from "../enums.ts";

/**
 * Validation messages are i18n keys (e.g. "validation.required"), never English text.
 * The UI translates them with t(message).
 */
export const msg = {
  required: "validation.required",
  email: "validation.email",
  phone: "validation.phone",
  tooLong: "validation.tooLong",
  consent: "validation.consent",
  positiveInt: "validation.positiveInt",
  minOne: "validation.minOne",
  invalidChoice: "validation.invalidChoice",
} as const;

export const requiredText = (max = 200) =>
  z.string().trim().min(1, { error: msg.required }).max(max, { error: msg.tooLong });

export const optionalText = (max = 2000) =>
  z.string().trim().max(max, { error: msg.tooLong }).optional().or(z.literal(""));

/** International phone format: digits, spaces, brackets, dashes, optional leading +. */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9 ()-]{6,19}$/, { error: msg.phone });

export const countrySchema = z.enum(COUNTRIES, { error: msg.invalidChoice });

export const positiveInt = z.coerce
  .number({ error: msg.positiveInt })
  .int({ error: msg.positiveInt })
  .positive({ error: msg.positiveInt });

/** Common contact block used by every public form (FORM-01). */
export const contactSchema = z.object({
  name: requiredText(120),
  company: requiredText(160),
  country: countrySchema,
  email: z.email({ error: msg.email }).max(200, { error: msg.tooLong }),
  phone: phoneSchema,
  whatsapp: phoneSchema.optional().or(z.literal("")),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const consentSchema = z.literal(true, { error: msg.consent });

/** Upload rules (FORM-01): files up to 10 MB; PDF, JPG, PNG, XLSX only. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_UPLOAD_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;
export const ALLOWED_UPLOAD_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".xlsx"] as const;
export const MAX_UPLOAD_FILES = 5;

export function isAllowedUpload(file: { name: string; size: number; type: string }): boolean {
  const name = file.name.toLowerCase();
  const extOk = ALLOWED_UPLOAD_EXTENSIONS.some((ext) => name.endsWith(ext));
  const typeOk =
    file.type === "" || (ALLOWED_UPLOAD_TYPES as readonly string[]).includes(file.type);
  return extOk && typeOk && file.size > 0 && file.size <= MAX_UPLOAD_BYTES;
}
