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
import { FaqModel } from "../../src/modules/faqs/faq.model.ts";
import { createFaqsService } from "../../src/modules/faqs/faqs.service.ts";
import { loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const PASSWORD = "correct horse battery staple";
let redis: RedisClient;
let app: ReturnType<typeof createApp>;
let editor: Awaited<ReturnType<typeof loginAs>>;
let sales: Awaited<ReturnType<typeof loginAs>>;

beforeAll(async () => {
  await connectTestDb("faqs_test");
  await Promise.all([AdminModel.init(), FaqModel.init()]);
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  await redis.flushDb();
  app = createApp({ env: parseEnv({ NODE_ENV: "test" }), logger: createLogger("silent"), redis, cache: createCache(redis) });
  await FaqModel.insertMany([
    { question: "Do you deliver to KSA warehouses?", answer: "We quote delivery options to warehouses in KSA.", category: "china", countries: ["SA"], status: "published" },
    { question: "How is 3PL storage priced?", answer: "Storage can be priced per pallet per month.", category: "3pl", countries: ["AE", "SA"], status: "published" },
    { question: "Secret draft question?", answer: "Not approved yet.", category: "3pl", countries: ["AE", "SA"], status: "draft" },
  ]);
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

describe("FAQs (T1.04, AI-02)", () => {
  it("only returns published FAQs, filtered by category and country", async () => {
    const all = await request(app).get("/v1/public/faqs").expect(200);
    expect(all.body.items.map((f: { question: string }) => f.question)).not.toContain("Secret draft question?");
    const ae3pl = await request(app).get("/v1/public/faqs?category=3pl&country=AE").expect(200);
    expect(ae3pl.body.items).toHaveLength(1);
    const aeChina = await request(app).get("/v1/public/faqs?category=china&country=AE").expect(200);
    expect(aeChina.body.items).toEqual([]);
    await request(app).get("/v1/public/faqs?category=shopify").expect(400);
  });

  it("lets content editors create, publish and delete FAQs, and clears the cache", async () => {
    const created = await editor.agent
      .post("/v1/admin/faqs")
      .set("x-csrf-token", editor.csrf)
      .send({ question: "What is the MOQ for bottles?", answer: "The MOQ is shown on each product page.", category: "moq", countries: ["AE"], status: "draft", order: 0 })
      .expect(201);
    expect((await request(app).get("/v1/public/faqs?category=moq")).body.items).toEqual([]);
    const { question, answer, category, countries, order } = created.body;
    await editor.agent.put(`/v1/admin/faqs/${created.body.id}`).set("x-csrf-token", editor.csrf).send({ question, answer, category, countries, order, status: "published" }).expect(200);
    expect((await request(app).get("/v1/public/faqs?category=moq")).body.items).toHaveLength(1);
    await editor.agent.delete(`/v1/admin/faqs/${created.body.id}`).set("x-csrf-token", editor.csrf).expect(204);
    expect((await request(app).get("/v1/public/faqs?category=moq")).body.items).toEqual([]);
  });

  it("keeps FAQ management to content editors", async () => {
    await sales.agent.get("/v1/admin/faqs").expect(403);
  });

  it("searches published FAQs by keyword for the assistant", async () => {
    const service = createFaqsService(createCache(redis));
    const hits = await service.search("how much does pallet storage cost", "AE");
    expect(hits[0]?.question).toBe("How is 3PL storage priced?");
    expect(await service.search("secret draft")).toEqual([]);
  });
});
