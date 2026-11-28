import { randomBytes } from "node:crypto";
import { generate } from "otplib";
import { createClient } from "redis";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from "vitest";
import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import type { RedisClient } from "../../src/config/redis.ts";
import { createApp } from "../../src/app.ts";
import { AdminModel } from "../../src/modules/admins/admin.model.ts";
import { createAuthService } from "../../src/modules/auth/auth.service.ts";
import { createAdminWith2fa, loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const TOTP_KEY = randomBytes(32).toString("base64");
const PASSWORD = "correct horse battery staple";
let redis: RedisClient;
let app: ReturnType<typeof createApp>;
let superSecret: string;
const service = createAuthService({ totpKey: TOTP_KEY });

async function agentWithCsrf() {
  const agent = request.agent(app);
  const res = await agent.get("/v1/admin/auth/csrf").expect(200);
  return { agent, csrf: res.body.csrfToken as string };
}

async function login(email: string, password = PASSWORD, totp?: string) {
  const { agent, csrf } = await agentWithCsrf();
  const res = await agent
    .post("/v1/admin/auth/login")
    .set("x-csrf-token", csrf)
    .send({ email, password, ...(totp ? { totp } : {}) });
  return { agent, res };
}

beforeAll(async () => {
  await connectTestDb("auth_test");
  await AdminModel.init();
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  const env = parseEnv({ NODE_ENV: "test", TOTP_ENCRYPTION_KEY: TOTP_KEY });
  app = createApp({ env, logger: createLogger("silent"), redis });
  ({ secret: superSecret } = await createAdminWith2fa(service, { name: "Super", email: "super@example.com", password: PASSWORD, roles: ["super_admin"] }));
  await service.createAdmin({ name: "Sales", email: "sales@example.com", password: PASSWORD, roles: ["sales"] });
  const disabled = await service.createAdmin({ name: "Off", email: "off@example.com", password: PASSWORD, roles: ["sales"] });
  disabled.status = "disabled";
  await disabled.save();
});

beforeEach(async () => {
  // Fresh rate-limit counters per test.
  for await (const keys of redis.scanIterator({ MATCH: "rl:*" })) if (keys.length) await redis.del(keys);
});

afterAll(async () => {
  await redis.quit();
  await disconnectTestDb();
});

describe("admin login (T0.05, SEC-01)", () => {
  it("logs in with CSRF, returns the admin without secrets, and sets a safe cookie", async () => {
    const { agent, res } = await login("sales@example.com");
    expect(res.status).toBe(200);
    expect(res.body.admin).toMatchObject({ email: "sales@example.com", roles: ["sales"] });
    expect(res.body.admin.passwordHash).toBeUndefined();
    expect(res.body.csrfToken).toBeTruthy();
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toMatch(/bst_admin=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/v1\/admin/);

    const me = await agent.get("/v1/admin/auth/me").expect(200);
    expect(me.body.admin.email).toBe("sales@example.com");

    const keys: string[] = [];
    for await (const k of redis.scanIterator({ MATCH: "sess:admin:*" })) keys.push(...k);
    expect(keys.length).toBeGreaterThan(0);
  });

  it("rejects login without a CSRF token", async () => {
    const res = await request(app).post("/v1/admin/auth/login").send({ email: "sales@example.com", password: PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("csrf_invalid");
  });

  it("gives the same error for a wrong password and an unknown email", async () => {
    const wrong = await login("sales@example.com", "wrong password!!");
    const unknown = await login("nobody@example.com");
    expect(wrong.res.status).toBe(401);
    expect(unknown.res.status).toBe(401);
    expect(wrong.res.body).toEqual(unknown.res.body);
  });

  it("does not let a disabled admin log in", async () => {
    const { res } = await login("off@example.com");
    expect(res.status).toBe(401);
  });

  it("rate-limits login attempts (5 per 15 minutes)", async () => {
    for (let i = 0; i < 5; i++) await login("super@example.com", "wrong password!!");
    const { res } = await login("super@example.com");
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("rate_limited");
  });

  it("logs out and destroys the session", async () => {
    const { agent, res } = await login("sales@example.com");
    const csrf = res.body.csrfToken as string;
    await agent.post("/v1/admin/auth/logout").set("x-csrf-token", csrf).expect(204);
    await agent.get("/v1/admin/auth/me").expect(401);
  });

  it("requires CSRF on state-changing requests after login", async () => {
    const { agent } = await login("sales@example.com");
    const res = await agent.post("/v1/admin/auth/logout");
    expect(res.status).toBe(403);
  });
});

describe("roles on real routes", () => {
  it("only super_admin can list admins", async () => {
    const sup = await loginAs(app, "super@example.com", PASSWORD, superSecret);
    const list = await sup.agent.get("/v1/admin/admins").expect(200);
    expect(list.body.items.map((a: { email: string }) => a.email)).toContain("sales@example.com");
    expect(JSON.stringify(list.body)).not.toMatch(/passwordHash|totpSecret/);

    const sales = await login("sales@example.com");
    const denied = await sales.agent.get("/v1/admin/admins");
    expect(denied.status).toBe(403);

    await request(app).get("/v1/admin/admins").expect(401);
  });

  it("ends the session immediately when an admin is disabled", async () => {
    const admin = await service.createAdmin({ name: "Temp", email: "temp@example.com", password: PASSWORD, roles: ["sales"] });
    const { agent } = await login("temp@example.com");
    await agent.get("/v1/admin/auth/me").expect(200);
    await AdminModel.updateOne({ _id: admin._id }, { status: "disabled" });
    await agent.get("/v1/admin/auth/me").expect(401);
  });
});

describe("required 2FA and account lockout (docs/08-SECURITY-CHECKLIST.md)", () => {
  it("makes a super admin without 2FA set it up before using anything else", async () => {
    await service.createAdmin({ name: "New super", email: "newsuper@example.com", password: PASSWORD, roles: ["super_admin"] });
    const { agent, res } = await login("newsuper@example.com");
    expect(res.status).toBe(200);
    const csrf = res.body.csrfToken as string;
    await agent.get("/v1/admin/auth/me").expect(200);
    const blocked = await agent.get("/v1/admin/admins");
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe("totp_enrollment_required");
    await agent.post("/v1/admin/auth/2fa/setup").set("x-csrf-token", csrf).expect(200);
  });

  it("lets a super admin in without 2FA when ADMIN_2FA_REQUIRED is off (local development only)", async () => {
    const relaxed = createApp({ env: parseEnv({ NODE_ENV: "test", TOTP_ENCRYPTION_KEY: TOTP_KEY, ADMIN_2FA_REQUIRED: "false" }), logger: createLogger("silent"), redis });
    await service.createAdmin({ name: "Dev super", email: "devsuper@example.com", password: PASSWORD, roles: ["super_admin"] });
    const agent = request.agent(relaxed);
    const csrf = (await agent.get("/v1/admin/auth/csrf").expect(200)).body.csrfToken as string;
    const res = await agent.post("/v1/admin/auth/login").set("x-csrf-token", csrf).send({ email: "devsuper@example.com", password: PASSWORD }).expect(200);
    expect(res.body.admin.mustEnrolTotp).toBe(false);
    await agent.get("/v1/admin/admins").expect(200);
  });

  it("tells the admin app when 2FA must be set up", async () => {
    const { agent } = await login("newsuper@example.com");
    const me = await agent.get("/v1/admin/auth/me").expect(200);
    expect(me.body.admin.mustEnrolTotp).toBe(true);
  });

  it("doesn't require 2FA for roles outside super_admin / accounts", async () => {
    const { agent } = await login("sales@example.com");
    await agent.get("/v1/admin/settings").expect(200);
  });

  it("counts failed logins per account across IPs", async () => {
    for (let i = 0; i < 3; i++) await login("sales@example.com", "wrong password!!");
    const keys: string[] = [];
    for await (const k of redis.scanIterator({ MATCH: "rl:loginAccount:*" })) keys.push(...k);
    expect(keys).toContain("rl:loginAccount:acct:sales@example.com");
    expect(Number(await redis.get("rl:loginAccount:acct:sales@example.com"))).toBe(3);
  });
});

describe("TOTP 2FA (SEC-01)", () => {
  it("enables 2FA, then requires a code at login and blocks code reuse", async () => {
    await service.createAdmin({ name: "Twofa", email: "twofa@example.com", password: PASSWORD, roles: ["accounts"] });
    const first = await login("twofa@example.com");
    const csrf = first.res.body.csrfToken as string;

    const setup = await first.agent.post("/v1/admin/auth/2fa/setup").set("x-csrf-token", csrf).expect(200);
    expect(setup.body.otpauthUri).toMatch(/^otpauth:\/\/totp\//);
    const secret = setup.body.secret as string;

    const enableCode = await generate({ secret });
    await first.agent.post("/v1/admin/auth/2fa/enable").set("x-csrf-token", csrf).send({ code: enableCode }).expect(204);

    const stored = await AdminModel.findOne({ email: "twofa@example.com" }).select("+totpSecretEnc");
    expect(stored?.totpEnabled).toBe(true);
    expect(stored?.totpSecretEnc).not.toContain(secret);

    const noCode = await login("twofa@example.com");
    expect(noCode.res.status).toBe(401);
    expect(noCode.res.body.error.code).toBe("totp_required");

    // The code used to enable 2FA can't be replayed in the same time step.
    const replay = await login("twofa@example.com", PASSWORD, enableCode);
    expect(replay.res.status).toBe(401);

    const wrong = await login("twofa@example.com", PASSWORD, "000000");
    expect(wrong.res.status).toBe(401);
  });
});
