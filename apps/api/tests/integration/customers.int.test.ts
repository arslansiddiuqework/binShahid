import { createClient } from "redis";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createMockAdapters } from "../../src/adapters/index.ts";
import { createMockGoogleProvider } from "../../src/adapters/google/mock.ts";
import { createApp } from "../../src/app.ts";
import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import type { RedisClient } from "../../src/config/redis.ts";
import { createMemoryNotifier } from "../../src/lib/notify.ts";
import { AdminModel } from "../../src/modules/admins/admin.model.ts";
import { createAuthService } from "../../src/modules/auth/auth.service.ts";
import { CategoryModel, ProductModel } from "../../src/modules/catalogue/catalogue.models.ts";
import { CustomerModel } from "../../src/modules/customers/customer.model.ts";
import { RfqModel } from "../../src/modules/rfqs/rfq.model.ts";
import { loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const PASSWORD = "correct horse battery";
let redis: RedisClient;
let app: ReturnType<typeof createApp>;
let productId: string;
const notifier = createMemoryNotifier();
const google = createMockGoogleProvider();

const profile = { firstName: "Test", lastName: "Buyer", phone: "+971 50 000 0000", country: "AE", address: "[PLACEHOLDER] Dubai" };
const signup = (email: string, over: object = {}) => ({ ...profile, email, password: PASSWORD, terms: true, ...over });

async function visitor() {
  const agent = request.agent(app);
  const token = async () => (await agent.get("/v1/portal/auth/csrf").expect(200)).body.csrfToken as string;
  const send = async (method: "post" | "patch", path: string, body: object = {}) => {
    const csrf = await token(); // before building the request, so it carries the new session cookie
    return agent[method](`/v1/portal${path}`).set("x-csrf-token", csrf).send(body);
  };
  return { agent, post: (path: string, body?: object) => send("post", path, body), patch: (path: string, body?: object) => send("patch", path, body), me: async () => (await agent.get("/v1/portal/auth/me").expect(200)).body };
}
const lastMail = () => notifier.sent.at(-1)?.message;
const tokenFromMail = () => /#token=([\w-]{43})/.exec(lastMail()?.text ?? "")?.[1] ?? "";

async function verified(email: string) {
  const v = await visitor();
  await v.post("/auth/register", signup(email));
  expect((await v.post("/auth/verify-email", { token: tokenFromMail() })).status).toBe(200);
  return v;
}

beforeAll(async () => {
  await connectTestDb("customers_test");
  await Promise.all([CustomerModel.init(), AdminModel.init(), CategoryModel.init(), ProductModel.init(), RfqModel.init()]);
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  await redis.flushDb();
  app = createApp({ env: parseEnv({ NODE_ENV: "test" }), logger: createLogger("silent"), redis, notifier, adapters: { ...createMockAdapters(), google } });
  const auth = createAuthService({ totpKey: Buffer.alloc(32).toString("base64") });
  await auth.createAdmin({ name: "Sales", email: "sales@example.com", password: PASSWORD, roles: ["sales"] });
  await auth.createAdmin({ name: "Editor", email: "editor@example.com", password: PASSWORD, roles: ["content_editor"] });
  const cat = await CategoryModel.create({ name: "[PLACEHOLDER] Kitchen", slug: "kitchen", icon: "home" });
  const p = await ProductModel.create({ name: "[PLACEHOLDER] Bottle", slug: "bottle", sku: "PH-1", category: cat._id, published: true, countryOffers: [{ country: "AE", available: true, stockStatus: "in_stock", moq: 10, showPrice: true, priceTiers: [{ minQty: 10, unitPriceMinor: 1000 }] }] });
  productId = String(p._id);
});
beforeEach(async () => {
  notifier.sent.length = 0;
  for await (const keys of redis.scanIterator({ MATCH: "rl:*" })) if (keys.length) await redis.del(keys);
});
afterAll(async () => {
  await redis.quit();
  await disconnectTestDb();
});

describe("customer sign-up and email verification (CUST-03)", () => {
  it("registers, blocks login until verified, then signs in from the emailed link, once", async () => {
    const v = await visitor();
    expect((await v.post("/auth/register", signup("New@Example.com"))).status).toBe(202);
    expect(lastMail()?.to).toBe("new@example.com");
    const token = tokenFromMail();
    const login = await v.post("/auth/login", { email: "new@example.com", password: PASSWORD });
    expect([login.status, login.body.error.code]).toEqual([403, "email_not_verified"]);
    expect((await v.me()).customer).toBeNull();

    const res = await v.post("/auth/verify-email", { token });
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.customer).sort()).toEqual(["address", "country", "email", "firstName", "id", "lastName", "phone"]);
    expect(String(res.headers["set-cookie"])).toMatch(/Path=\/v1\/portal.*HttpOnly.*SameSite=Lax/i);
    expect((await v.me()).customer.email).toBe("new@example.com");
    expect((await (await visitor()).post("/auth/verify-email", { token })).status).toBe(400);
  });

  it("stores only hashes", async () => {
    const v = await visitor();
    await v.post("/auth/register", signup("hash@example.com"));
    const raw = JSON.stringify(await CustomerModel.collection.findOne({ email: "hash@example.com" }));
    expect(raw).not.toContain(PASSWORD);
    expect(raw).not.toContain(tokenFromMail());
  });

  it("answers the same for a registered email and tells the owner by email instead", async () => {
    await verified("taken@example.com");
    const res = await (await visitor()).post("/auth/register", signup("taken@example.com", { firstName: "Evil", password: "another password" }));
    expect([res.status, res.body]).toEqual([202, { ok: true }]);
    expect(lastMail()?.subject).toBe("You already have an account");
    expect((await CustomerModel.findOne({ email: "taken@example.com" }))?.firstName).toBe("Test");
    expect((await (await visitor()).post("/auth/login", { email: "taken@example.com", password: PASSWORD })).status).toBe(200);
  });

  it("a newer sign-up or a resend cancels the older link; expired links fail", async () => {
    const v = await visitor();
    await v.post("/auth/register", signup("twice@example.com"));
    const first = tokenFromMail();
    await v.post("/auth/resend-verification", { email: "twice@example.com" });
    const second = tokenFromMail();
    expect((await v.post("/auth/verify-email", { token: first })).status).toBe(400);
    await CustomerModel.updateOne({ email: "twice@example.com" }, { $set: { verifyExpiresAt: new Date(0) } });
    expect((await v.post("/auth/verify-email", { token: second })).status).toBe(400);
  });

  it.each([{ firstName: "" }, { lastName: "" }, { phone: "abc" }, { country: "QA" }, { address: "" }, { password: "short" }, { terms: false }, { email: "nope" }])("rejects invalid details %o", async (over) => {
    expect((await (await visitor()).post("/auth/register", signup("bad@example.com", over))).status).toBe(400);
  });

  it("needs a CSRF token", async () => {
    await request(app).post("/v1/portal/auth/register").send(signup("csrf@example.com")).expect(403);
  });

  it("limits account emails to one address", async () => {
    const v = await visitor();
    for (let i = 0; i < 5; i++) await v.post("/auth/forgot-password", { email: "flood@example.com" });
    expect((await v.post("/auth/forgot-password", { email: "flood@example.com" })).status).toBe(429);
  });
});

describe("login, logout and password reset", () => {
  it("rejects wrong passwords and unknown emails the same way, and logs out", async () => {
    const v = await verified("login@example.com");
    const wrong = await (await visitor()).post("/auth/login", { email: "login@example.com", password: "wrong password" });
    const unknown = await (await visitor()).post("/auth/login", { email: "nobody@example.com", password: "wrong password" });
    expect([wrong.status, wrong.body]).toEqual([401, unknown.body]);
    await v.post("/auth/logout");
    expect((await v.me()).customer).toBeNull();
  });

  it("reset changes the password, works once and signs out other sessions", async () => {
    const v = await verified("reset@example.com");
    const other = await visitor();
    await other.post("/auth/forgot-password", { email: "reset@example.com" });
    const token = tokenFromMail();
    expect((await other.post("/auth/reset-password", { token, password: "a whole new password" })).status).toBe(204);
    expect((await v.me()).customer).toBeNull();
    expect((await other.post("/auth/reset-password", { token, password: "yet another password" })).status).toBe(400);
    expect((await other.post("/auth/login", { email: "reset@example.com", password: PASSWORD })).status).toBe(401);
    expect((await other.post("/auth/login", { email: "reset@example.com", password: "a whole new password" })).status).toBe(200);
  });

  it("sends nothing for an unknown email but answers the same", async () => {
    expect((await (await visitor()).post("/auth/forgot-password", { email: "ghost@example.com" })).status).toBe(202);
    expect(notifier.sent).toHaveLength(0);
  });
});

describe("Google sign-in", () => {
  async function throughGoogle(code = "ok", state?: string) {
    const v = await visitor();
    const start = await v.agent.get("/v1/portal/auth/google/start").expect(302);
    const s = state ?? new URL(String(start.headers.location)).searchParams.get("state") ?? "";
    const cb = await v.agent.get(`/v1/portal/auth/google/callback?${new URLSearchParams({ code, state: s })}`).expect(302);
    return { v, to: new URL(String(cb.headers.location)) };
  }

  it("asks a new customer for the missing details, then signs them in next time", async () => {
    google.profile = { sub: "g-new", email: "gnew@gmail.com", emailVerified: true, firstName: "G", lastName: "New" };
    const { v, to } = await throughGoogle();
    expect(to.pathname + to.search).toBe("/signup?google=1");
    expect((await v.me()).googlePending).toEqual({ email: "gnew@gmail.com", firstName: "G", lastName: "New" });
    expect(await CustomerModel.exists({ email: "gnew@gmail.com" })).toBeNull();
    // The email always comes from Google, never from the form.
    expect((await v.post("/auth/google/complete", { ...profile, email: "other@example.com", terms: true })).status).toBe(201);
    expect((await v.me()).customer.email).toBe("gnew@gmail.com");
    expect((await throughGoogle()).to.pathname).toBe("/account");
  });

  it("links a verified account and keeps its password", async () => {
    await verified("link@example.com");
    google.profile = { sub: "g-link", email: "link@example.com", emailVerified: true, firstName: "L", lastName: "K" };
    expect((await throughGoogle()).to.pathname).toBe("/account");
    expect((await (await visitor()).post("/auth/login", { email: "link@example.com", password: PASSWORD })).status).toBe(200);
  });

  it("drops the password of an unverified account someone else may have created", async () => {
    const attacker = await visitor();
    await attacker.post("/auth/register", signup("victim@gmail.com"));
    const stale = tokenFromMail();
    google.profile = { sub: "g-victim", email: "victim@gmail.com", emailVerified: true, firstName: "V", lastName: "M" };
    expect((await throughGoogle()).to.pathname).toBe("/account");
    expect((await attacker.post("/auth/login", { email: "victim@gmail.com", password: PASSWORD })).status).toBe(401);
    expect((await attacker.post("/auth/verify-email", { token: stale })).status).toBe(400);
  });

  it("refuses unverified Google emails, a wrong state and a failed exchange", async () => {
    google.profile = { sub: "g-x", email: "x@example.com", emailVerified: false, firstName: "X", lastName: "Y" };
    for (const r of [await throughGoogle(), await throughGoogle("ok", "forged"), await throughGoogle("bad")]) {
      expect(r.to.pathname + r.to.search).toBe("/login?error=google");
      expect((await r.v.me()).customer).toBeNull();
    }
    expect((await (await visitor()).post("/auth/google/complete", { ...profile, terms: true })).status).toBe(400);
  });
});

describe("customer portal access", () => {
  const rfq = () => ({ country: "AE", supplyModel: "wholesale", lines: [{ productId, sku: "PH-1", qty: 10 }], contact: { name: "T", company: "C", country: "AE", email: "a@example.com", phone: "+971 50 000 0000" }, consent: true });

  it("shows prices only after login (CAT-02)", async () => {
    await request(app).get("/v1/portal/catalogue/products?country=AE").expect(401);
    const v = await verified("prices@example.com");
    const res = await v.agent.get("/v1/portal/catalogue/products?country=AE").expect(200);
    expect(res.body.items[0].priceTiers).toEqual([{ minQty: 10, unitPriceMinor: 1000 }]);
    const pub = await request(app).get("/v1/public/catalogue/products?country=AE").expect(200);
    expect(pub.body.items[0].priceTiers).toEqual([]);
  });

  it("one customer never sees another's RFQs", async () => {
    const a = await verified("a@example.com");
    const b = await verified("b@example.com");
    const made = await a.post("/rfqs", rfq());
    expect(made.status).toBe(201);
    expect((await a.agent.get("/v1/portal/rfqs").expect(200)).body.items).toMatchObject([{ reference: made.body.reference, status: "new", lineCount: 1 }]);
    expect((await b.agent.get("/v1/portal/rfqs").expect(200)).body.items).toEqual([]);
    await request(app).get("/v1/portal/rfqs").expect(401);
  });

  it("updates the profile but not the email or status", async () => {
    const v = await verified("edit@example.com");
    const res = await v.patch("/profile", { ...profile, firstName: "Changed", email: "hack@example.com", status: "inactive" });
    expect(res.body.customer).toMatchObject({ firstName: "Changed", email: "edit@example.com" });
    expect((await CustomerModel.findOne({ email: "edit@example.com" }))?.status).toBe("active");
  });

  it("a customer session is not an admin session", async () => {
    const v = await verified("notadmin@example.com");
    await v.agent.get("/v1/admin/customers").expect(401);
  });

  it("sales lists and deactivates customers, which signs them out; editors can't", async () => {
    const v = await verified("off@example.com");
    const sales = await loginAs(app, "sales@example.com", PASSWORD);
    const list = await sales.agent.get("/v1/admin/customers?q=off@example").expect(200);
    expect(list.body.items).toHaveLength(1);
    expect(JSON.stringify(list.body)).not.toMatch(/Hash|googleSub|sessionVersion/);
    await sales.agent.patch(`/v1/admin/customers/${list.body.items[0].id}/status`).set("x-csrf-token", sales.csrf).send({ status: "inactive" }).expect(200);
    expect((await v.me()).customer).toBeNull();
    expect((await (await visitor()).post("/auth/login", { email: "off@example.com", password: PASSWORD })).status).toBe(401);
    const editor = await loginAs(app, "editor@example.com", PASSWORD);
    await editor.agent.get("/v1/admin/customers").expect(403);
  });
});
