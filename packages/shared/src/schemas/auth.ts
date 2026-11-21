import { z } from "zod";
import { ADMIN_ROLES } from "../enums.ts";
import { msg, requiredText } from "./common.ts";

/** 6-digit TOTP code (admin 2FA, SEC-01). */
export const totpCodeSchema = z.string().trim().regex(/^\d{6}$/, { error: "validation.totp" });

export const adminLoginSchema = z.object({
  email: z.email({ error: msg.email }).max(200).transform((v) => v.toLowerCase()),
  password: z.string().min(1, { error: msg.required }).max(200),
  totp: totpCodeSchema.optional(),
});
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

/** Password policy for admin accounts: 12+ characters. */
export const adminPasswordSchema = z.string().min(12, { error: "validation.passwordLength" }).max(200);

export const createAdminSchema = z.object({
  name: requiredText(120),
  email: z.email({ error: msg.email }).max(200).transform((v) => v.toLowerCase()),
  password: adminPasswordSchema,
  roles: z.array(z.enum(ADMIN_ROLES)).min(1, { error: msg.minOne }),
});
export type CreateAdminInput = z.infer<typeof createAdminSchema>;

export const totpVerifySchema = z.object({ code: totpCodeSchema });
