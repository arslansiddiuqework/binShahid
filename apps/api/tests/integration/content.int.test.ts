import { createClient } from "redis";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import type { RedisClient } from "../../src/config/redis.ts";
import { createApp } from "../../src/app.ts";
import { createCache } from "../../src/lib/cache.ts";
import { AdminModel } from "../../src/modules/admins/admin.model.ts";
import { createAuthService } from "../../src/modules/auth/auth.service.ts";
import { AuditModel } from "../../src/modules/audit/audit.model.ts";
import { PageModel, ServiceContentModel } from "../../src/modules/content/content.models.ts";
import { SEED_PAGES, SEED_SERVICES } from "../../src/seed/content.seed.ts";
import { loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const PASSWORD = "correct horse battery staple";
let redis: RedisClient;
let app: ReturnType<typeof createApp>;
let editor: Awaited<ReturnType<typeof loginAs>>;
let sales: Awaited<ReturnType<typeof loginAs>>;

beforeAll(async () => {
  await connectTestDb("content_test");
  await Promise.all([AdminModel.init(), ServiceContentModel.init(), PageModel.init()]);
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  await redis.flushDb();
  app = createApp({ env: parseEnv({ NODE_ENV: "test" }), logger: createLogger("silent"), redis, cache: createCache(redis) });
  await ServiceContentModel.create({ key: "threePl", content: SEED_SERVICES.threePl });
  await PageModel.create({ key: "about", content: SEED_PAGES.about });
  const auth = createAuthService({ totpKey: Buffer.alloc(32).toString("base64") });
  await auth.createAdmin({ name: "Editor", email: "editor@example.com", password: PASSWORD, roles: ["content_editor"] });
  await auth.createAdmin({ name: "Sales", email: "sales@example.com", password: PASSWORD, roles: ["sales"] });
  editor = await loginAs(app, "editor@example.com", PASSWORD);
  sales = await loginAs(app, "sales@example.com", PASSWORD);
});

afterAll(async () => {
  await redis.quit();
  await disconnectTestDb();
});

describe("CMS content (T1.01, PAGE-01/03/07, TECH-03)", () => {
  it("serves published service and page content, 404 for missing, 400 for unknown keys", async () => {
    const svc = await request(app).get("/v1/public/services/threePl").expect(200);
    expect(svc.body.content.title).toBe(SEED_SERVICES.threePl.title);
    await request(app).get("/v1/public/services/china").expect(404);
    await request(app).get("/v1/public/services/amazonFba").expect(400);
    await request(app).get("/v1/public/services/shopify").expect(400);
    await request(app).get("/v1/public/pages/about").expect(200);
  });

  it("lets content editors update a service, clears the cache and records an audit entry", async () => {
    await request(app).get("/v1/public/services/threePl").expect(200); // warm cache
    const next = { ...SEED_SERVICES.threePl, title: "3PL warehousing in UAE and KSA" };
    await editor.agent.put("/v1/admin/content/services/threePl").set("x-csrf-token", editor.csrf).send(next).expect(200);
    const svc = await request(app).get("/v1/public/services/threePl").expect(200);
    expect(svc.body.content.title).toBe("3PL warehousing in UAE and KSA");
    expect(await AuditModel.countDocuments({ entity: "service", entityId: "threePl" })).toBe(1);
  });

  it("rejects invalid content", async () => {
    await editor.agent.put("/v1/admin/content/services/threePl").set("x-csrf-token", editor.csrf).send({ title: "" }).expect(400);
  });

  it("requires exactly Basic, Standard and Premium VA packages (VA-02)", async () => {
    const va = SEED_SERVICES.va;
    const packages = va.packages ?? [];
    expect(packages.map((p) => p.tier)).toEqual(["basic", "standard", "premium"]);
    const put = (body: object) => editor.agent.put("/v1/admin/content/services/va").set("x-csrf-token", editor.csrf).send(body);
    await put({ ...va, packages: packages.slice(0, 2) }).expect(400);
    await put({ ...va, packages: [packages[0], packages[0], packages[2]] }).expect(400);
    await put({ ...va, packages: packages.map((p) => ({ ...p, monthlyPriceMinor: { AE: 12.5, SA: null } })) }).expect(400);
    const priced = packages.map((p) => ({ ...p, monthlyPriceMinor: { AE: 150000, SA: null } }));
    await put({ ...va, packages: priced }).expect(200);
    const res = await request(app).get("/v1/public/services/va").expect(200);
    expect(res.body.content.packages[0].monthlyPriceMinor).toEqual({ AE: 150000, SA: null });
  });

  it("sanitises rich text on pages", async () => {
    const page = { ...SEED_PAGES.terms, bodyHtml: '<p onclick="x()">Hello <script>alert(1)</script><a href="javascript:alert(1)">bad</a> <a href="https://example.com">ok</a></p>' };
    const res = await editor.agent.put("/v1/admin/content/pages/terms").set("x-csrf-token", editor.csrf).send(page).expect(200);
    const html: string = res.body.content.bodyHtml;
    expect(html).not.toMatch(/script|onclick|javascript:/);
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("keeps content editing to content editors", async () => {
    await sales.agent.get("/v1/admin/content").expect(403);
    await sales.agent.put("/v1/admin/content/pages/about").set("x-csrf-token", sales.csrf).send(SEED_PAGES.about).expect(403);
    const list = await editor.agent.get("/v1/admin/content").expect(200);
    expect(list.body.services.map((s: { key: string }) => s.key)).toContain("threePl");
  });
});
