import { createClient } from "redis";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import type { RedisClient } from "../../src/config/redis.ts";
import { createApp } from "../../src/app.ts";
import { createMockAdapters } from "../../src/adapters/index.ts";
import { createMockStorageProvider } from "../../src/adapters/storage/mock.ts";
import { createCache } from "../../src/lib/cache.ts";
import { AdminModel } from "../../src/modules/admins/admin.model.ts";
import { createAuthService } from "../../src/modules/auth/auth.service.ts";
import { MediaModel } from "../../src/modules/media/media.model.ts";
import { defaultSettings } from "../../src/modules/settings/settings.defaults.ts";
import { SettingsModel } from "../../src/modules/settings/settings.model.ts";
import { createSettingsService, type SettingsService } from "../../src/modules/settings/settings.service.ts";
import { loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const PASSWORD = "correct horse battery staple";
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
let redis: RedisClient;
let app: ReturnType<typeof createApp>;
let settings: SettingsService;
const storage = createMockStorageProvider();

beforeAll(async () => {
  await connectTestDb("settings_media_test");
  await Promise.all([AdminModel.init(), SettingsModel.init(), MediaModel.init()]);
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  await redis.flushDb();
  const env = parseEnv({ NODE_ENV: "test", CUSTOMER_PORTAL_ENABLED: "true" });
  settings = createSettingsService(createCache(redis), defaultSettings(env));
  app = createApp({ env, logger: createLogger("silent"), redis, cache: createCache(redis), settings, adapters: { ...createMockAdapters(), storage } });
  const auth = createAuthService({ totpKey: Buffer.alloc(32).toString("base64") });
  await auth.createAdmin({ name: "Super", email: "super@example.com", password: PASSWORD, roles: ["super_admin"] });
  await auth.createAdmin({ name: "Editor", email: "editor@example.com", password: PASSWORD, roles: ["content_editor"] });
  await auth.createAdmin({ name: "Sales", email: "sales@example.com", password: PASSWORD, roles: ["sales"] });
});

afterAll(async () => {
  await redis.quit();
  await disconnectTestDb();
});

describe("settings (T0.04, TECH-03)", () => {
  it("writes first-boot defaults once and never overwrites them", async () => {
    expect((await settings.ensureDefaults()).length).toBe(6);
    const flags = await settings.get("feature-flags");
    expect(flags.customerPortal).toBe(true); // seeded from CUSTOMER_PORTAL_ENABLED
    expect(flags.offersCustomsBrokerage).toBe(false);
    await SettingsModel.updateOne({ key: "feature-flags" }, { $set: { "value.offersInsurance": true } });
    expect(await settings.ensureDefaults()).toEqual([]);
    const doc = await SettingsModel.findOne({ key: "feature-flags" }).lean();
    expect((doc?.value as { offersInsurance: boolean }).offersInsurance).toBe(true);
  });

  it("caches reads in Redis and clears the cache on save", async () => {
    await redis.del("cache:settings:site-settings");
    await settings.get("site-settings");
    expect(await redis.exists("cache:settings:site-settings")).toBe(1);
    const { agent, csrf } = await loginAs(app, "editor@example.com", PASSWORD);
    const current = await settings.get("site-settings");
    await agent.put("/v1/admin/settings/site-settings").set("x-csrf-token", csrf).send({ ...current, phone: "+971 4 000 0000" }).expect(200);
    expect(await redis.exists("cache:settings:site-settings")).toBe(0);
    expect((await settings.get("site-settings")).phone).toBe("+971 4 000 0000");
  });

  it("validates values with the shared schema", async () => {
    const { agent, csrf } = await loginAs(app, "super@example.com", PASSWORD);
    const res = await agent.put("/v1/admin/settings/feature-flags").set("x-csrf-token", csrf).send({ customerPortal: "yes" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_error");
  });

  it("lets content editors edit site settings but not feature flags", async () => {
    const editor = await loginAs(app, "editor@example.com", PASSWORD);
    const flags = await settings.get("feature-flags");
    await editor.agent.put("/v1/admin/settings/feature-flags").set("x-csrf-token", editor.csrf).send(flags).expect(403);
    const sup = await loginAs(app, "super@example.com", PASSWORD);
    await sup.agent.put("/v1/admin/settings/feature-flags").set("x-csrf-token", sup.csrf).send({ ...flags, offersDoorToDoor: true }).expect(200);
    expect((await settings.get("feature-flags")).offersDoorToDoor).toBe(true);
  });

  it("rejects unknown settings keys", async () => {
    const sup = await loginAs(app, "super@example.com", PASSWORD);
    await sup.agent.put("/v1/admin/settings/secret-stuff").set("x-csrf-token", sup.csrf).send({}).expect(400);
  });

  it("exposes only safe public settings", async () => {
    const res = await request(app).get("/v1/public/settings").expect(200);
    expect(res.body.countries.map((c: { code: string }) => c.code)).toEqual(["AE", "SA"]);
    expect(res.body.flags).toHaveProperty("offersCustomsBrokerage");
    expect(JSON.stringify(res.body)).not.toMatch(/recipients|monthlyBudget|handoffMessage|aiPricingAnswers/);
  });
});

describe("media uploads (T0.04)", () => {
  it("uploads an image with alt text to storage", async () => {
    const { agent, csrf } = await loginAs(app, "editor@example.com", PASSWORD);
    const res = await agent
      .post("/v1/admin/media")
      .set("x-csrf-token", csrf)
      .field("alt", "Steel water bottle, front view")
      .attach("file", PNG, { filename: "bottle.png", contentType: "image/png" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ alt: "Steel water bottle, front view", contentType: "image/png", filename: "bottle.png" });
    expect(res.body.storageKey).toMatch(/^media\/\d{4}\/\d{2}\/[\w-]+\.png$/);
    expect(storage.objects.has(res.body.storageKey)).toBe(true);

    await agent.delete(`/v1/admin/media/${res.body.id}`).set("x-csrf-token", csrf).expect(204);
    expect(storage.objects.has(res.body.storageKey)).toBe(false);
  });

  it("requires alt text", async () => {
    const { agent, csrf } = await loginAs(app, "editor@example.com", PASSWORD);
    const res = await agent.post("/v1/admin/media").set("x-csrf-token", csrf).attach("file", PNG, { filename: "a.png", contentType: "image/png" });
    expect(res.status).toBe(400);
  });

  it("rejects files that only pretend to be images", async () => {
    const { agent, csrf } = await loginAs(app, "editor@example.com", PASSWORD);
    const res = await agent
      .post("/v1/admin/media")
      .set("x-csrf-token", csrf)
      .field("alt", "fake")
      .attach("file", Buffer.from("<script>alert(1)</script>"), { filename: "evil.png", contentType: "image/png" });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/File type not allowed/);
  });

  it("rejects files over 10 MB", async () => {
    const { agent, csrf } = await loginAs(app, "editor@example.com", PASSWORD);
    const big = Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024)]);
    const res = await agent.post("/v1/admin/media").set("x-csrf-token", csrf).field("alt", "big").attach("file", big, { filename: "big.png", contentType: "image/png" });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/10 MB/);
  });

  it("doesn't let sales staff manage media", async () => {
    const { agent } = await loginAs(app, "sales@example.com", PASSWORD);
    await agent.get("/v1/admin/media").expect(403);
  });
});
