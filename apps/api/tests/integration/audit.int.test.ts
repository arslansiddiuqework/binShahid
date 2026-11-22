import { createClient } from "redis";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import type { RedisClient } from "../../src/config/redis.ts";
import { createApp } from "../../src/app.ts";
import { createCache } from "../../src/lib/cache.ts";
import { AdminModel } from "../../src/modules/admins/admin.model.ts";
import { AuditModel } from "../../src/modules/audit/audit.model.ts";
import { recordAudit } from "../../src/modules/audit/audit.service.ts";
import { createAuthService } from "../../src/modules/auth/auth.service.ts";
import { defaultSettings } from "../../src/modules/settings/settings.defaults.ts";
import { SettingsModel } from "../../src/modules/settings/settings.model.ts";
import { createSettingsService } from "../../src/modules/settings/settings.service.ts";
import { createAdminWith2fa, loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const PASSWORD = "correct horse battery staple";
let redis: RedisClient;
let app: ReturnType<typeof createApp>;
let sup: Awaited<ReturnType<typeof loginAs>>;
let editor: Awaited<ReturnType<typeof loginAs>>;

beforeAll(async () => {
  await connectTestDb("audit_test");
  await Promise.all([AdminModel.init(), SettingsModel.init(), AuditModel.init()]);
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  await redis.flushDb();
  const env = parseEnv({ NODE_ENV: "test" });
  const cache = createCache(redis);
  const settings = createSettingsService(cache, defaultSettings(env));
  await settings.ensureDefaults();
  app = createApp({ env, logger: createLogger("silent"), redis, cache, settings });
  const auth = createAuthService({ totpKey: Buffer.alloc(32).toString("base64") });
  const { secret } = await createAdminWith2fa(auth, { name: "Super", email: "super@example.com", password: PASSWORD, roles: ["super_admin"] });
  await auth.createAdmin({ name: "Editor", email: "editor@example.com", password: PASSWORD, roles: ["content_editor"] });
  sup = await loginAs(app, "super@example.com", PASSWORD, secret);
  editor = await loginAs(app, "editor@example.com", PASSWORD);
});

afterAll(async () => {
  await redis.quit();
  await disconnectTestDb();
});

describe("audit log (ADM-05, T1.20)", () => {
  it("records logins and settings changes with only the changed fields", async () => {
    const flags = (await sup.agent.get("/v1/admin/settings")).body["feature-flags"];
    await sup.agent.put("/v1/admin/settings/feature-flags").set("x-csrf-token", sup.csrf).send({ ...flags, offersInsurance: true }).expect(200);
    const entry = await AuditModel.findOne({ entity: "settings", entityId: "feature-flags" }).lean();
    expect(entry?.action).toBe("update");
    expect(entry?.diff).toEqual({ offersInsurance: { from: false, to: true } });
    expect(await AuditModel.countDocuments({ entity: "admin", action: "login" })).toBeGreaterThanOrEqual(2);
  });

  it("scrubs secret-looking fields", async () => {
    await recordAudit({ entity: "admin", action: "update", diff: { password: "hunter2", nested: { apiKey: "abc", ok: 1 } } });
    const entry = await AuditModel.findOne({ entity: "admin", action: "update" }).lean();
    expect(entry?.diff).toEqual({ password: "[REDACTED]", nested: { apiKey: "[REDACTED]", ok: 1 } });
  });

  it("is append-only", async () => {
    await expect(AuditModel.updateOne({}, { action: "delete" })).rejects.toThrow(/append-only/);
    await expect(AuditModel.deleteMany({})).rejects.toThrow(/append-only/);
  });

  it("lets only super admins read the log", async () => {
    const res = await sup.agent.get("/v1/admin/audit?entity=settings").expect(200);
    expect(res.body.items[0]).toMatchObject({ entity: "settings", action: "update" });
    await editor.agent.get("/v1/admin/audit").expect(403);
  });
});
