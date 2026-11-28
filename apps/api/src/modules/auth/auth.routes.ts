import { Router, type RequestHandler } from "express";
import { adminLoginSchema, totpVerifySchema } from "@binshahid/shared/schemas";
import { validate } from "../../middleware/validate.ts";
import type { AuthService } from "./auth.service.ts";
import { createAuthController } from "./auth.controller.ts";

/**
 * /v1/admin/auth/* (T0.05). `loginLimiter` is the Redis-backed login rate limit.
 * Login and the CSRF endpoint are public; everything else needs a session (requireAdmin upstream).
 */
export function authRoutes(service: AuthService, cookieName: string, loginLimiter: RequestHandler, accountLimiter?: RequestHandler, opts: { totpRequired: boolean } = { totpRequired: true }) {
  const c = createAuthController(service, cookieName, opts);
  const publicRouter = Router();
  publicRouter.get("/auth/csrf", c.csrf);
  const limiters = accountLimiter ? [loginLimiter, accountLimiter] : [loginLimiter];
  publicRouter.post("/auth/login", ...limiters, validate({ body: adminLoginSchema }), c.login);

  const privateRouter = Router();
  privateRouter.post("/auth/logout", c.logout);
  privateRouter.get("/auth/me", c.me);
  privateRouter.post("/auth/2fa/setup", c.totpSetup);
  privateRouter.post("/auth/2fa/enable", validate({ body: totpVerifySchema }), c.totpEnable);
  privateRouter.post("/auth/2fa/disable", validate({ body: totpVerifySchema }), c.totpDisable);

  return { publicRouter, privateRouter };
}
