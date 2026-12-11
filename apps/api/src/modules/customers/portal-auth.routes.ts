import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Router, type Request, type RequestHandler } from "express";
import type { Logger } from "pino";
import {
  customerEmailSchema,
  customerGoogleCompleteSchema,
  customerLoginSchema,
  customerRegisterSchema,
  customerResetSchema,
  customerVerifySchema,
  type CustomerGoogleCompleteInput,
  type CustomerLoginInput,
  type CustomerRegisterInput,
  type PortalSession,
} from "@binshahid/shared/schemas";
import type { GoogleAuthProvider } from "../../adapters/google/types.ts";
import { badRequest } from "../../lib/errors.ts";
import { generateCsrfToken } from "../../middleware/csrf.ts";
import { validate } from "../../middleware/validate.ts";
import { toPortalCustomer, type CustomerDoc } from "./customer.model.ts";
import type { CustomersService } from "./customers.service.ts";

export interface PortalAuthDeps {
  service: CustomersService;
  google: GoogleAuthProvider | null;
  cookieName: string;
  apiUrl: string;
  webUrl: string;
  turnstile: RequestHandler;
  limits: { login: RequestHandler; loginAccount: RequestHandler; account: RequestHandler; accountEmail: RequestHandler };
  logger: Logger;
}

const GOOGLE_TTL = 15 * 60 * 1000;
const token = () => randomBytes(32).toString("base64url");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const regenerate = (req: Request) => new Promise<void>((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));

/** New session id on every sign-in prevents session fixation. */
async function signIn(req: Request, c: CustomerDoc) {
  await regenerate(req);
  req.session.customerId = String(c._id);
  req.session.customerVersion = c.sessionVersion;
}

/** /v1/portal/auth/*: sign-up, sign-in, email verification, password reset and Google (CUST-03). */
export function portalAuthRoutes({ service, google, cookieName, apiUrl, webUrl, turnstile, limits, logger }: PortalAuthDeps) {
  const router = Router();
  const redirectUri = `${apiUrl.replace(/\/$/, "")}/v1/portal/auth/google/callback`;
  const web = (path: string) => `${webUrl.replace(/\/$/, "")}${path}`;
  const pending = (req: Request) => (req.session.googlePending && req.session.googlePending.expiresAt > Date.now() ? req.session.googlePending.profile : null);

  router.get("/auth/csrf", (req, res) => {
    res.json({ csrfToken: generateCsrfToken(req) });
  });

  router.get("/auth/me", async (req, res) => {
    const { customerId, customerVersion } = req.session;
    const customer = customerId ? await service.findForSession(customerId, customerVersion ?? -1) : null;
    const p = customer ? null : pending(req);
    const body: PortalSession = {
      customer: customer ? toPortalCustomer(customer) : null,
      googleEnabled: google !== null,
      googlePending: p ? { email: p.email, firstName: p.firstName, lastName: p.lastName } : null,
    };
    res.json(body);
  });

  // Same answer whether or not the email is registered.
  router.post("/auth/register", limits.account, limits.accountEmail, turnstile, validate({ body: customerRegisterSchema }), async (req, res) => {
    await service.register(req.validated.body as CustomerRegisterInput);
    res.status(202).json({ ok: true });
  });
  router.post("/auth/resend-verification", limits.account, limits.accountEmail, validate({ body: customerEmailSchema }), async (req, res) => {
    await service.resendVerification((req.validated.body as { email: string }).email);
    res.status(202).json({ ok: true });
  });
  router.post("/auth/forgot-password", limits.account, limits.accountEmail, turnstile, validate({ body: customerEmailSchema }), async (req, res) => {
    await service.forgotPassword((req.validated.body as { email: string }).email);
    res.status(202).json({ ok: true });
  });

  router.post("/auth/verify-email", limits.account, validate({ body: customerVerifySchema }), async (req, res) => {
    const c = await service.verifyEmail((req.validated.body as { token: string }).token);
    await signIn(req, c);
    res.json({ customer: toPortalCustomer(c) });
  });
  router.post("/auth/reset-password", limits.account, validate({ body: customerResetSchema }), async (req, res) => {
    const { token: t, password } = req.validated.body as { token: string; password: string };
    await service.resetPassword(t, password);
    res.status(204).end();
  });

  router.post("/auth/login", limits.login, limits.loginAccount, validate({ body: customerLoginSchema }), async (req, res) => {
    const { email, password } = req.validated.body as CustomerLoginInput;
    const c = await service.login(email, password);
    await signIn(req, c);
    res.json({ customer: toPortalCustomer(c) });
  });
  router.post("/auth/logout", async (req, res) => {
    await new Promise<void>((resolve) => req.session.destroy(() => resolve()));
    res.clearCookie(cookieName, { path: "/v1/portal" });
    res.status(204).end();
  });

  // Browser redirects, not fetches: errors go back to the login page instead of showing JSON.
  router.get("/auth/google/start", limits.account, (req, res) => {
    if (!google) return res.redirect(web("/login?error=google_unavailable"));
    const attempt = { state: token(), nonce: token(), codeVerifier: token(), expiresAt: Date.now() + GOOGLE_TTL };
    req.session.googleAuth = attempt;
    const codeChallenge = createHash("sha256").update(attempt.codeVerifier).digest("base64url");
    res.redirect(google.authUrl({ state: attempt.state, nonce: attempt.nonce, codeChallenge, redirectUri }));
  });
  router.get("/auth/google/callback", limits.account, async (req, res) => {
    const attempt = req.session.googleAuth;
    delete req.session.googleAuth;
    const { state, code } = req.query;
    if (!google || !attempt || attempt.expiresAt < Date.now() || typeof state !== "string" || typeof code !== "string" || !same(state, attempt.state)) {
      return res.redirect(web("/login?error=google"));
    }
    try {
      const profile = await google.exchange({ code, codeVerifier: attempt.codeVerifier, nonce: attempt.nonce, redirectUri });
      const customer = await service.loginWithGoogle(profile);
      if (customer) {
        await signIn(req, customer);
        return res.redirect(web("/account"));
      }
      await regenerate(req);
      req.session.googlePending = { profile, expiresAt: Date.now() + GOOGLE_TTL };
      res.redirect(web("/signup?google=1"));
    } catch (err) {
      logger.warn({ reason: (err as Error).message }, "google sign-in failed");
      res.redirect(web("/login?error=google"));
    }
  });
  router.post("/auth/google/complete", limits.account, validate({ body: customerGoogleCompleteSchema }), async (req, res) => {
    const profile = pending(req);
    if (!profile) throw badRequest("Start again with Google");
    const c = await service.registerWithGoogle(profile, req.validated.body as CustomerGoogleCompleteInput);
    await signIn(req, c);
    res.status(201).json({ customer: toPortalCustomer(c) });
  });

  return router;
}
