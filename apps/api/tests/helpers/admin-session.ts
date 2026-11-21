import { generate } from "otplib";
import request from "supertest";
import type { Express } from "express";
import type { AdminRole } from "@binshahid/shared/enums";
import type { AuthService } from "../../src/modules/auth/auth.service.ts";

/** Creates an admin and turns on 2FA with a known secret (needed for super_admin / accounts). */
export async function createAdminWith2fa(service: AuthService, input: { name: string; email: string; password: string; roles: AdminRole[] }) {
  const admin = await service.createAdmin(input);
  const { secret } = await service.startTotpSetup(admin.id as string);
  // Enable with the code for the *previous* time step so the next login can use the current one.
  await service.enableTotp(admin.id as string, await generate({ secret, epoch: Math.floor(Date.now() / 1000) - 30 }));
  return { admin, secret };
}

/**
 * Logs in through the real endpoints and returns an agent plus its CSRF token. Pass the TOTP secret
 * for 2FA accounts. A TOTP code works once, so log each 2FA account in once per test file.
 */
export async function loginAs(app: Express, email: string, password: string, totpSecret?: string) {
  const agent = request.agent(app);
  const csrfRes = await agent.get("/v1/admin/auth/csrf");
  const totp = totpSecret ? await generate({ secret: totpSecret }) : undefined;
  const res = await agent
    .post("/v1/admin/auth/login")
    .set("x-csrf-token", csrfRes.body.csrfToken)
    .send({ email, password, ...(totp ? { totp } : {}) });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, csrf: res.body.csrfToken as string };
}
