import type { RequestHandler } from "express";
import "express-session";
import type { AdminRole } from "@binshahid/shared/enums";
import { forbidden, unauthorized } from "../lib/errors.ts";

declare module "express-session" {
  interface SessionData {
    adminId?: string;
    roles?: AdminRole[];
  }
}

export type FindActiveAdmin = (id: string) => Promise<{ roles: string[] } | null>;

/**
 * Requires an admin session and re-checks the admin on every request, so disabling an admin or
 * changing roles takes effect immediately (ADR-007).
 */
export function requireAdmin(findActive: FindActiveAdmin, cookieName: string): RequestHandler {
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
