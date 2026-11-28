import type { RequestHandler } from "express";
import "express-session";
import { TOTP_REQUIRED_ROLES, type AdminRole } from "@binshahid/shared/enums";
import { AppError, forbidden, unauthorized } from "../lib/errors.ts";

const forbiddenWithCode = (code: string, message: string) => new AppError(403, code, message);

declare module "express-session" {
  interface SessionData {
    adminId?: string;
    roles?: AdminRole[];
  }
}

export type FindActiveAdmin = (id: string) => Promise<{ roles: string[]; totpEnabled?: boolean | null } | null>;


/** Routes an admin who still has to set up 2FA may use. */
const ENROLMENT_PATHS = new Set(["/auth/me", "/auth/logout", "/auth/2fa/setup", "/auth/2fa/enable"]);

/**
 * Requires an admin session and re-checks the admin on every request, so disabling an admin or
 * changing roles takes effect immediately (ADR-007).
 */
/** True when this admin must set up 2FA before using anything else. `required` is env ADMIN_2FA_REQUIRED. */
export function mustEnrolTotp(admin: { roles: string[]; totpEnabled?: boolean | null }, required: boolean): boolean {
  return required && !admin.totpEnabled && admin.roles.some((r) => TOTP_REQUIRED_ROLES.includes(r as AdminRole));
}

export function requireAdmin(findActive: FindActiveAdmin, cookieName: string, opts: { totpRequired: boolean } = { totpRequired: true }): RequestHandler {
  return async (req, res, next) => {
    const id = req.session?.adminId;
    if (!id) return next(unauthorized());
    const admin = await findActive(id);
    if (!admin) {
      await new Promise<void>((resolve) => req.session.destroy(() => resolve()));
      res.clearCookie(cookieName, { path: "/v1/admin" });
      return next(unauthorized());
    }
    req.session.roles = admin.roles as AdminRole[];
    if (mustEnrolTotp(admin, opts.totpRequired) && !ENROLMENT_PATHS.has(req.path)) {
      return next(forbiddenWithCode("totp_enrollment_required", "Set up two-factor authentication to continue"));
    }
    next();
  };
}

/**
 * `requireRole("sales", "accounts")` — allows admins with any listed role; super_admin always
 * passes. Every /v1/admin/* route must use it (CLAUDE.md access-control rule).
 */
export function requireRole(...roles: AdminRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.session?.adminId) return next(unauthorized());
    const have = req.session.roles ?? [];
    if (have.includes("super_admin") || roles.some((r) => have.includes(r))) return next();
    next(forbidden());
  };
}
