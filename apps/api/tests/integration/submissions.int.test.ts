import { createClient } from "redis";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from "vitest";
import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import type { RedisClient } from "../../src/config/redis.ts";
import { createApp } from "../../src/app.ts";
import { createMockAdapters } from "../../src/adapters/index.ts";
import { createMockStorageProvider } from "../../src/adapters/storage/mock.ts";
import { createCache } from "../../src/lib/cache.ts";
import { CounterModel } from "../../src/lib/counters.ts";
import { createMemoryNotifier } from "../../src/lib/notify.ts";
import { AdminModel } from "../../src/modules/admins/admin.model.ts";
import { createAuthService } from "../../src/modules/auth/auth.service.ts";
import { CategoryModel, ProductModel } from "../../src/modules/catalogue/catalogue.models.ts";
import { LeadModel } from "../../src/modules/leads/lead.model.ts";
import { RfqModel } from "../../src/modules/rfqs/rfq.model.ts";
import { ServiceRequestModel } from "../../src/modules/service-requests/service-request.model.ts";
import { defaultSettings } from "../../src/modules/settings/settings.defaults.ts";
import { SettingsModel } from "../../src/modules/settings/settings.model.ts";
import { createSettingsService } from "../../src/modules/settings/settings.service.ts";
import { loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const PASSWORD = "correct horse battery staple";
const YEAR = new Date().getUTCFullYear();
const PDF = Buffer.from("%PDF-1.7\n%test\n");
let redis: RedisClient;
let app: ReturnType<typeof createApp>;
const notifier = createMemoryNotifier();
const storage = createMockStorageProvider();
const ids: Record<string, string> = {};

const contact = (country: "AE" | "SA" = "AE") => ({ name: "Test Buyer", company: "Test Trading LLC", country, email: "buyer@example.com", phone: "+971 50 000 0000", whatsapp: "" });

beforeAll(async () => {
  await connectTestDb("submissions_test");
  await Promise.all([AdminModel.init(), SettingsModel.init(), CategoryModel.init(), ProductModel.init(), RfqModel.init(), ServiceRequestModel.init(), LeadModel.init(), CounterModel.init()]);
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  await redis.flushDb();
  const env = parseEnv({ NODE_ENV: "test", NOTIFY_EMAILS: "sales@example.com" });
  const cache = createCache(redis);
  const settings = createSettingsService(cache, defaultSettings(env));
  await settings.ensureDefaults();
  app = createApp({ env, logger: createLogger("silent"), redis, cache, settings, notifier, adapters: { ...createMockAdapters(), storage } });

  const cat = await CategoryModel.create({ name: "[PLACEHOLDER] Kitchen", slug: "kitchen", icon: "home" });
  const bottle = await ProductModel.create({
    name: "[PLACEHOLDER] Bottle", slug: "bottle", sku: "PH-1", category: cat._id, published: true, fbaEligible: true, fbnEligible: false,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "in_stock", stockQty: 999, moq: 48, showPrice: true, priceTiers: [{ minQty: 48, unitPriceMinor: 1000 }, { minQty: 240, unitPriceMinor: 900 }] },
      { country: "SA", available: false, stockStatus: "out_of_stock", moq: 48, showPrice: false, priceTiers: [] },
    ],
  });
  const jar = await ProductModel.create({
    name: "[PLACEHOLDER] Jar", slug: "jar", sku: "PH-2", category: cat._id, published: true, fbaEligible: false, fbnEligible: true,
    countryOffers: [{ country: "AE", available: true, stockStatus: "on_request", moq: 24, showPrice: false, priceTiers: [{ minQty: 24, unitPriceMinor: 5000 }] }],
  });
  const hidden = await ProductModel.create({
    name: "[PLACEHOLDER] Draft", slug: "draft", sku: "PH-3", category: cat._id, published: false,
    countryOffers: [{ country: "AE", available: true, stockStatus: "in_stock", moq: 1, showPrice: true, priceTiers: [] }],
  });
  Object.assign(ids, { bottle: String(bottle._id), jar: String(jar._id), hidden: String(hidden._id) });

  const auth = createAuthService({ totpKey: Buffer.alloc(32).toString("base64") });
  await auth.createAdmin({ name: "Sales", email: "sales@example.com", password: PASSWORD, roles: ["sales"] });
  await auth.createAdmin({ name: "Editor", email: "editor@example.com", password: PASSWORD, roles: ["content_editor"] });
});

beforeEach(async () => {
  notifier.sent.length = 0;
  for await (const keys of redis.scanIterator({ MATCH: "rl:*" })) if (keys.length) await redis.del(keys);
});

afterAll(async () => {
  await redis.quit();
  await disconnectTestDb();
});

describe("public catalogue (CAT-01, CAT-02, CAT-10)", () => {
  it("returns only published products available in the market, without admin-only fields", async () => {
    const ae = await request(app).get("/v1/public/catalogue/products?country=AE").expect(200);
    expect(ae.body.items.map((p: { sku: string }) => p.sku).sort()).toEqual(["PH-1", "PH-2"]);
    expect(JSON.stringify(ae.body)).not.toMatch(/stockQty|999/);
    const sa = await request(app).get("/v1/public/catalogue/products?country=SA").expect(200);
    expect(sa.body.items).toEqual([]);
  });

  it("never returns prices to visitors, even when a price is set, and requires a valid market (CAT-02, AI-11)", async () => {
    const res = await request(app).get("/v1/public/catalogue/products?country=AE").expect(200);
    for (const p of res.body.items as { priceTiers: unknown[] }[]) expect(p.priceTiers).toEqual([]);
    const bottle = res.body.items.find((p: { sku: string }) => p.sku === "PH-1");
    expect(bottle).toMatchObject({ currency: "AED", moq: 48 });
    expect(JSON.stringify(res.body)).not.toMatch(/unitPriceMinor/);
    const detail = await request(app).get("/v1/public/catalogue/products/bottle?country=AE").expect(200);
    expect(detail.body.product.priceTiers).toEqual([]);
    await request(app).get("/v1/public/catalogue/products?country=QA").expect(400);
    await request(app).get("/v1/public/catalogue/products").expect(400);
  });

  it("searches, lists categories with counts, and returns 404 for unknown products", async () => {
    const q = await request(app).get("/v1/public/catalogue/products?country=AE&q=ph-2").expect(200);
    expect(q.body.items.map((p: { sku: string }) => p.sku)).toEqual(["PH-2"]);
    const cats = await request(app).get("/v1/public/catalogue/categories?country=AE").expect(200);
    expect(cats.body.items).toEqual([{ slug: "kitchen", name: "[PLACEHOLDER] Kitchen", icon: "home", count: 2 }]);
    await request(app).get("/v1/public/catalogue/products/draft?country=AE").expect(404);
    const detail = await request(app).get("/v1/public/catalogue/products/bottle?country=SA").expect(200);
    expect(detail.body).toMatchObject({ exists: true, product: null });
  });

  it("lists only marketplace-eligible products (MKT-01)", async () => {
    const fba = await request(app).get("/v1/public/catalogue/eligible?country=AE&marketplace=amazon").expect(200);
    expect(fba.body.items.map((p: { sku: string }) => p.sku)).toEqual(["PH-1"]);
  });
});

describe("RFQ submission (CAT-03..07)", () => {
  const rfq = (lines: { productId: string; sku: string; qty: number }[], extra: Record<string, unknown> = {}) => ({ country: "AE", supplyModel: "wholesale", lines, contact: contact(), notes: "", consent: true, ...extra });

  it("creates RFQs with sequential references, indicative price snapshots and emails", async () => {
    const first = await request(app).post("/v1/public/rfqs").send(rfq([{ productId: ids.bottle!, sku: "PH-1", qty: 240 }, { productId: ids.jar!, sku: "PH-2", qty: 24 }])).expect(201);
    expect(first.body).toEqual({ reference: `RFQ-AE-${YEAR}-000001`, status: "new" });
    const second = await request(app).post("/v1/public/rfqs").send(rfq([{ productId: ids.bottle!, sku: "PH-1", qty: 48 }])).expect(201);
    expect(second.body.reference).toBe(`RFQ-AE-${YEAR}-000002`);

    const saved = await RfqModel.findOne({ reference: first.body.reference }).lean();
    expect(saved?.currency).toBe("AED");
    expect(saved?.lines.map((l) => [l.sku, l.indicativeUnitPriceMinor ?? null])).toEqual([["PH-1", 900], ["PH-2", null]]);
    expect(saved?.statusHistory.map((h) => h.status)).toEqual(["new"]);

    const events = notifier.sent.map((s) => [s.meta.event, s.message.to]);
    expect(events).toContainEqual(["rfq.new", ["sales@example.com"]]);
    expect(events).toContainEqual(["customer.confirmation", "buyer@example.com"]);
    expect(notifier.sent.find((s) => s.meta.event === "customer.confirmation")?.message.text).toMatch(/indicative/i);
  });

  it("enforces MOQ on the server whatever the browser sends (CAT-04)", async () => {
    const res = await request(app).post("/v1/public/rfqs").send(rfq([{ productId: ids.bottle!, sku: "PH-1", qty: 10 }])).expect(400);
    expect(res.body.error.details).toEqual([expect.objectContaining({ productId: ids.bottle, code: "below_moq" })]);
  });

  it("rejects products unavailable in the market, unpublished products and duplicates", async () => {
    const sa = await request(app).post("/v1/public/rfqs").send(rfq([{ productId: ids.bottle!, sku: "PH-1", qty: 48 }], { country: "SA", contact: contact("SA") })).expect(400);
    expect(sa.body.error.details[0].code).toBe("unavailable");
    await request(app).post("/v1/public/rfqs").send(rfq([{ productId: ids.hidden!, sku: "PH-3", qty: 5 }])).expect(400);
    await request(app).post("/v1/public/rfqs").send(rfq([{ productId: ids.bottle!, sku: "PH-1", qty: 48 }, { productId: ids.bottle!, sku: "PH-1", qty: 60 }])).expect(400);
  });

  it("accepts exactly the three supply models (CAT-06)", async () => {
    await request(app).post("/v1/public/rfqs").send(rfq([{ productId: ids.bottle!, sku: "PH-1", qty: 48 }], { supplyModel: "dropshipping" })).expect(400);
    await request(app).post("/v1/public/rfqs").send(rfq([{ productId: ids.bottle!, sku: "PH-1", qty: 48 }], { supplyModel: "amazon_fba" })).expect(201);
  });

  it("takes only eligible products for Amazon FBA, keeps the preparation options, and ignores them for wholesale (MKT-01, MKT-02)", async () => {
    const jar = { productId: ids.jar!, sku: "PH-2", qty: 24 };
    const bottle = { productId: ids.bottle!, sku: "PH-1", qty: 48 };
    const bad = await request(app).post("/v1/public/rfqs").send(rfq([jar], { supplyModel: "amazon_fba" })).expect(400);
    expect(bad.body.error.details).toEqual([expect.objectContaining({ productId: ids.jar, code: "not_eligible" })]);
    const prepRequirements = ["labelling", "polybag"];
    const ok = await request(app).post("/v1/public/rfqs").send(rfq([bottle], { supplyModel: "amazon_fba", prepRequirements })).expect(201);
    expect((await RfqModel.findOne({ reference: ok.body.reference }).lean())?.prepRequirements).toEqual(prepRequirements);
    const wholesale = await request(app).post("/v1/public/rfqs").send(rfq([bottle], { prepRequirements })).expect(201);
    expect((await RfqModel.findOne({ reference: wholesale.body.reference }).lean())?.prepRequirements).toEqual([]);
    await request(app).post("/v1/public/rfqs").send(rfq([bottle], { supplyModel: "amazon_fba", prepRequirements: ["magic"] })).expect(400);
  });
});

describe("service enquiries (T1.07, FORM-01)", () => {
  it("creates enquiries from different forms with references and stores attachments", async () => {
    const general = await request(app)
      .post("/v1/public/enquiries")
      .field("data", JSON.stringify({ type: "general", contact: contact("SA"), consent: true, service: "3pl", message: "Need storage" }))
      .attach("files", PDF, { filename: "brief.pdf", contentType: "application/pdf" })
      .expect(201);
    expect(general.body.reference).toBe(`SR-SA-${YEAR}-000001`);
    const doc = await ServiceRequestModel.findOne({ reference: general.body.reference }).lean();
    expect(doc?.attachments[0]).toMatchObject({ filename: "brief.pdf", contentType: "application/pdf" });
    expect(storage.objects.has(doc!.attachments[0]!.storageKey)).toBe(true);

    const china = {
      type: "china", contact: contact(), consent: true, productType: "Kitchenware", supplierKnown: false, destinationCountry: "AE", destinationCity: "Dubai",
      destinationType: "warehouse", cartons: 10, dimensions: { l: 50, w: 40, h: 30, unit: "cm" }, grossWeightKg: 200, shippingMethod: "sea",
    };
    const res = await request(app).post("/v1/public/enquiries").send(china).expect(201);
    expect(res.body.reference).toBe(`SR-AE-${YEAR}-000001`);
    expect(notifier.sent.map((s) => s.meta.event)).toEqual(expect.arrayContaining(["enquiry.new", "customer.confirmation"]));
  });

  it("refuses door-to-door and drops insurance on China enquiries while those flags are off (C-06)", async () => {
    const china = {
      type: "china", contact: contact(), consent: true, productType: "Kitchenware", supplierKnown: false, destinationCountry: "SA", destinationCity: "Riyadh",
      cartons: 5, dimensions: { l: 50, w: 40, h: 30, unit: "cm" }, grossWeightKg: 80, shippingMethod: "air",
    };
    await request(app).post("/v1/public/enquiries").send({ ...china, destinationType: "address" }).expect(400);
    const res = await request(app).post("/v1/public/enquiries").send({ ...china, destinationType: "port", insuranceRequested: true }).expect(201);
    const doc = await ServiceRequestModel.findOne({ reference: res.body.reference }).lean();
    expect((doc?.details as { insuranceRequested?: boolean }).insuranceRequested).toBeUndefined();
  });

  it("only accepts marketplace-eligible products for FBA/FBN (MKT-01)", async () => {
    const base = { type: "fba_fbn", contact: contact(), consent: true, marketplace: "amazon", destinationCountry: "AE", prepRequirements: ["labelling"] };
    await request(app).post("/v1/public/enquiries").send({ ...base, lines: [{ productId: ids.jar, qty: 100 }] }).expect(400);
    await request(app).post("/v1/public/enquiries").send({ ...base, lines: [{ productId: ids.bottle, qty: 100 }] }).expect(201);
  });

  it("rejects disguised or disallowed attachments", async () => {
    const res = await request(app)
      .post("/v1/public/enquiries")
      .field("data", JSON.stringify({ type: "general", contact: contact(), consent: true, service: "general", message: "Hi" }))
      .attach("files", Buffer.from("MZ fake exe"), { filename: "invoice.pdf", contentType: "application/pdf" })
      .expect(400);
    expect(res.body.error.message).toMatch(/PDF, JPG, PNG and XLSX/);
  });

  it("rejects unknown form types, other countries and missing consent", async () => {
    await request(app).post("/v1/public/enquiries").send({ type: "shopify", contact: contact(), consent: true }).expect(400);
    await request(app).post("/v1/public/enquiries").send({ type: "general", contact: { ...contact(), country: "QA" }, consent: true, service: "general", message: "x" }).expect(400);
    await request(app).post("/v1/public/enquiries").send({ type: "general", contact: contact(), consent: false, service: "general", message: "x" }).expect(400);
  });

  it("rate-limits public forms (10 per 10 minutes per IP)", async () => {
    const body = { type: "general", contact: contact(), consent: false, service: "general", message: "x" };
    for (let i = 0; i < 10; i++) await request(app).post("/v1/public/enquiries").send(body);
    await request(app).post("/v1/public/enquiries").send(body).expect(429);
  });
});

describe("chat leads (AI-07, AI-08)", () => {
  it("stores the lead and notifies the team", async () => {
    await request(app)
      .post("/v1/public/leads")
      .send({ name: "Lead", company: "", country: "AE", email: "lead@example.com", whatsapp: "", service: "china", quantity: "500 units", details: "Need a quote", consent: true })
      .expect(201);
    expect(await LeadModel.countDocuments({ email: "lead@example.com", source: "chatbot", quantity: "500 units" })).toBe(1);
    expect(notifier.sent.map((s) => s.meta.event)).toContain("lead.new");
  });
});

describe("admin workflow (ADM-02, T2.07)", () => {
  it("lets sales list RFQs and enquiries and change status with history", async () => {
    const { agent, csrf } = await loginAs(app, "sales@example.com", PASSWORD);
    const list = await agent.get("/v1/admin/rfqs?status=new&limit=10").expect(200);
    expect(list.body.total).toBeGreaterThanOrEqual(2);
    const id = list.body.items[0].id as string;
    const updated = await agent.patch(`/v1/admin/rfqs/${id}/status`).set("x-csrf-token", csrf).send({ status: "under_review" }).expect(200);
    expect(updated.body.status).toBe("under_review");
    expect(updated.body.statusHistory.map((h: { status: string }) => h.status)).toEqual(["new", "under_review"]);
    expect(updated.body.statusHistory[1].by).toBeTruthy();
    await agent.patch(`/v1/admin/rfqs/${id}/status`).set("x-csrf-token", csrf).send({ status: "shipped" }).expect(400);

    const enquiries = await agent.get("/v1/admin/enquiries?q=Test%20Trading").expect(200);
    expect(enquiries.body.items.length).toBeGreaterThan(0);
    const att = enquiries.body.items.find((e: { attachments: unknown[] }) => e.attachments.length);
    const url = await agent.get(`/v1/admin/enquiries/${att.id}/attachments/0`).expect(200);
    expect(url.body.url).toMatch(/^mock:\/\/storage\/enquiries/);
    const leads = await agent.get("/v1/admin/leads").expect(200);
    expect(leads.body.items[0].email).toBe("lead@example.com");
  });

  it("keeps RFQs away from content editors and rejects operator-style filters", async () => {
    const { agent } = await loginAs(app, "editor@example.com", PASSWORD);
    await agent.get("/v1/admin/rfqs").expect(403);
    const products = await agent.get("/v1/admin/products").expect(200);
    expect(products.body.items.some((p: { sku: string }) => p.sku === "PH-3")).toBe(true);
    const sales = await loginAs(app, "sales@example.com", PASSWORD);
    await sales.agent.get("/v1/admin/rfqs?status[$ne]=closed").expect(400);
  });
});
