import { createClient } from "redis";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import type { StoryInput } from "@binshahid/shared/schemas";
import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import type { RedisClient } from "../../src/config/redis.ts";
import { createApp } from "../../src/app.ts";
import { createMockAdapters } from "../../src/adapters/index.ts";
import { createMockStorageProvider } from "../../src/adapters/storage/mock.ts";
import { createCache } from "../../src/lib/cache.ts";
import { AdminModel } from "../../src/modules/admins/admin.model.ts";
import { AuditModel } from "../../src/modules/audit/audit.model.ts";
import { createAuthService } from "../../src/modules/auth/auth.service.ts";
import { MediaModel } from "../../src/modules/media/media.model.ts";
import { StoryModel } from "../../src/modules/stories/story.model.ts";
import { loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const PASSWORD = "correct horse battery staple";
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
const PDF = Buffer.from("%PDF-1.4\n%test\n");
const storage = createMockStorageProvider();
let redis: RedisClient;
let app: ReturnType<typeof createApp>;
let editor: Awaited<ReturnType<typeof loginAs>>;
let sales: Awaited<ReturnType<typeof loginAs>>;
let imageId: string;
let pdfId: string;

const base = (over: Partial<StoryInput> = {}): StoryInput => ({
  title: "[PLACEHOLDER] FBA launch support",
  slug: "fba-launch",
  clientName: "Example Trading LLC",
  showClientName: false,
  country: "AE",
  service: "fba_fbn",
  summary: "[PLACEHOLDER] How we prepared stock for Amazon FBA for this client.",
  body: "",
  videoUrl: "https://youtu.be/dQw4w9WgXcQ",
  screenshots: [],
  consent: { confirmed: true, date: "2026-11-20", reference: "Signed consent form CF-001" },
  status: "published",
  order: 0,
  ...over,
});

beforeAll(async () => {
  await connectTestDb("stories_test");
  await Promise.all([AdminModel.init(), StoryModel.init(), MediaModel.init()]);
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  await redis.flushDb();
  app = createApp({ env: parseEnv({ NODE_ENV: "test" }), logger: createLogger("silent"), redis, cache: createCache(redis), adapters: { ...createMockAdapters(), storage } });
  const auth = createAuthService({ totpKey: Buffer.alloc(32).toString("base64") });
  await auth.createAdmin({ name: "Editor", email: "editor@example.com", password: PASSWORD, roles: ["content_editor"] });
  await auth.createAdmin({ name: "Sales", email: "sales@example.com", password: PASSWORD, roles: ["sales"] });
  editor = await loginAs(app, "editor@example.com", PASSWORD);
  sales = await loginAs(app, "sales@example.com", PASSWORD);
  const img = await editor.agent.post("/v1/admin/media").set("x-csrf-token", editor.csrf).field("alt", "Sales dashboard, figures blurred").attach("file", PNG, { filename: "dash.png", contentType: "image/png" }).expect(201);
  imageId = img.body.id;
  const pdf = await editor.agent.post("/v1/admin/media").set("x-csrf-token", editor.csrf).field("alt", "Consent form").attach("file", PDF, { filename: "consent.pdf", contentType: "application/pdf" }).expect(201);
  pdfId = pdf.body.id;
});

afterAll(async () => {
  await redis.quit();
  await disconnectTestDb();
});

const post = (body: object) => editor.agent.post("/v1/admin/success-stories").set("x-csrf-token", editor.csrf).send(body);

describe("client success stories (T1.27, STORY-01..05)", () => {
  it("refuses to publish without recorded written consent, and needs a video or screenshots (STORY-04)", async () => {
    await post(base({ consent: { confirmed: false, date: "", reference: "" } })).expect(400);
    await post(base({ consent: { confirmed: true, date: "2026-11-20", reference: "" } })).expect(400);
    await post(base({ videoUrl: "", screenshots: [] })).expect(400);
    // The model refuses it too, whatever the route does.
    await expect(StoryModel.create({ title: "Direct insert", slug: "direct", clientName: "X", service: "va", summary: "A summary long enough to pass.", status: "published" })).rejects.toThrow(/consent/);
    // A draft without consent is fine.
    await post(base({ slug: "draft-story", status: "draft", consent: { confirmed: false, date: "", reference: "" } })).expect(201);
  });

  it("only embeds YouTube or Vimeo (STORY-03)", async () => {
    await post(base({ slug: "bad-video", videoUrl: "https://evil.example/watch?v=dQw4w9WgXcQ" })).expect(400);
    await post(base({ slug: "bad-video", videoUrl: "http://youtu.be/dQw4w9WgXcQ" })).expect(400);
  });

  it("accepts image screenshots from the media library only", async () => {
    await post(base({ slug: "pdf-shot", screenshots: [{ mediaId: pdfId, alt: "Consent", caption: "" }] })).expect(400);
    await post(base({ slug: "missing-shot", screenshots: [{ mediaId: "0123456789abcdef01234567", alt: "x", caption: "" }] })).expect(400);
  });

  it("publishes a story, hides the client name on request, serves screenshots and records an audit entry", async () => {
    const res = await post(base({ screenshots: [{ mediaId: imageId, alt: "Sales dashboard, figures blurred", caption: "First month" }] })).expect(201);
    expect(await AuditModel.countDocuments({ entity: "success_story", entityId: res.body.id })).toBe(1);
    const list = await request(app).get("/v1/public/success-stories").expect(200);
    expect(list.body.items.map((s: { slug: string }) => s.slug)).toEqual(["fba-launch"]);
    const story = list.body.items[0];
    expect(story).toMatchObject({ clientName: null, video: { provider: "youtube", videoId: "dQw4w9WgXcQ" } });
    expect(JSON.stringify(list.body)).not.toMatch(/Example Trading|consent|CF-001|mediaId|storageKey/);
    const img = await request(app).get(story.screenshots[0].path).expect(200);
    expect(img.headers["content-type"]).toBe("image/png");
    expect(img.body.equals(PNG)).toBe(true);
    await request(app).get("/v1/public/success-stories/fba-launch/screenshots/1").expect(404);
    await post(base({ title: "Duplicate slug" })).expect(409);
  });

  it("unpublishing removes the story and its images from the public site at once (cache cleared)", async () => {
    const [doc] = (await editor.agent.get("/v1/admin/success-stories").expect(200)).body.items.filter((s: { slug: string }) => s.slug === "fba-launch");
    await request(app).get("/v1/public/success-stories/fba-launch").expect(200);
    await editor.agent.put(`/v1/admin/success-stories/${doc.id}`).set("x-csrf-token", editor.csrf).send(base({ status: "draft", screenshots: [{ mediaId: imageId, alt: "Sales dashboard", caption: "" }] })).expect(200);
    await request(app).get("/v1/public/success-stories/fba-launch").expect(404);
    await request(app).get("/v1/public/success-stories/fba-launch/screenshots/0").expect(404);
    await request(app).get("/v1/public/success-stories/draft-story").expect(404);
  });

  it("keeps story management to content editors", async () => {
    await sales.agent.get("/v1/admin/success-stories").expect(403);
    await sales.agent.post("/v1/admin/success-stories").set("x-csrf-token", sales.csrf).send(base({ slug: "x" })).expect(403);
    await request(app).get("/v1/admin/success-stories").expect(401);
  });
});
