import type { Request, RequestHandler, Response } from "express";
import type { AdminLoginInput } from "@binshahid/shared/schemas";
import type { AdminRole } from "@binshahid/shared/enums";
import { generateCsrfToken } from "../../middleware/csrf.ts";
import { unauthorized } from "../../lib/errors.ts";
import type { AuthService } from "./auth.service.ts";
import { recordAudit } from "../audit/audit.service.ts";
import { mustEnrolTotp } from "../../middleware/auth.ts";

function regenerate(req: Request): Promise<void> {
  return new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
}
function destroy(req: Request): Promise<void> {
  return new Promise((resolve) => req.session.destroy(() => resolve()));
}

/** Controllers only orchestrate: no database queries here (CLAUDE.md structure rule). */
export function createAuthController(service: AuthService, cookieName: string, opts: { totpRequired: boolean } = { totpRequired: true }) {
  const clearCookie = (res: Response) => res.clearCookie(cookieName, { path: "/v1/admin" });
  // `mustEnrolTotp` tells the admin app whether to lock the menu until 2FA is set up (same rule as requireAdmin).
  const view = (admin: { toJSON: () => Record<string, unknown>; roles: string[]; totpEnabled?: boolean | null }) => ({ ...admin.toJSON(), mustEnrolTotp: mustEnrolTotp(admin, opts.totpRequired) });

  const csrf: RequestHandler = (req, res) => {
    res.json({ csrfToken: generateCsrfToken(req) });
  };

  const login: RequestHandler = async (req, res) => {
    const { email, password, totp } = req.validated.body as AdminLoginInput;
    const result = await service.login(email, password, totp);
    if (result.status === "totp_required" || !result.admin) {
      res.status(401).json({ error: { code: "totp_required", message: "Enter the code from your authenticator app" } });
      return;
    }
    // New session id on login prevents session fixation.
    await regenerate(req);
    req.session.adminId = result.admin.id as string;
    req.session.roles = result.admin.roles as AdminRole[];
    await recordAudit({ actor: result.admin.id as string, actorEmail: result.admin.email, entity: "admin", entityId: result.admin.id as string, action: "login" });
    res.json({ admin: view(result.admin), csrfToken: generateCsrfToken(req, true) });
  };

  const logout: RequestHandler = async (req, res) => {
    await destroy(req);
    clearCookie(res);
    res.status(204).end();
  };

  const me: RequestHandler = async (req, res) => {
    const admin = req.session.adminId ? await service.findActive(req.session.adminId) : null;
    if (!admin) throw unauthorized();
    res.json({ admin: view(admin) });
  };

  const totpSetup: RequestHandler = async (req, res) => {
    res.json(await service.startTotpSetup(req.session.adminId as string));
  };
  const totpEnable: RequestHandler = async (req, res) => {
    await service.enableTotp(req.session.adminId as string, (req.validated.body as { code: string }).code);
    await recordAudit({ actor: req.session.adminId, entity: "admin", entityId: req.session.adminId, action: "2fa_enabled" });
    res.status(204).end();
  };
  const totpDisable: RequestHandler = async (req, res) => {
    await service.disableTotp(req.session.adminId as string, (req.validated.body as { code: string }).code);
    await recordAudit({ actor: req.session.adminId, entity: "admin", entityId: req.session.adminId, action: "2fa_disabled" });
    res.status(204).end();
  };

  return { csrf, login, logout, me, totpSetup, totpEnable, totpDisable, destroy, clearCookie };
}
