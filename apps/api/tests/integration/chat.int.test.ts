import { createClient } from "redis";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from "vitest";
import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import type { RedisClient } from "../../src/config/redis.ts";
import { createApp } from "../../src/app.ts";
import { createMockAdapters } from "../../src/adapters/index.ts";
import { createMockAiProvider } from "../../src/adapters/ai/mock.ts";
import type { AiResponse } from "../../src/adapters/ai/types.ts";
import { createCache } from "../../src/lib/cache.ts";
import { AdminModel } from "../../src/modules/admins/admin.model.ts";
import { createAuthService } from "../../src/modules/auth/auth.service.ts";
import { budgetKey, memoryBudgetCounter } from "../../src/modules/chat/chat.service.ts";
import { ChatSessionModel } from "../../src/modules/chat/chat-session.model.ts";
import { FaqModel } from "../../src/modules/faqs/faq.model.ts";
import { LeadModel } from "../../src/modules/leads/lead.model.ts";
import { defaultSettings } from "../../src/modules/settings/settings.defaults.ts";
import { SettingsModel } from "../../src/modules/settings/settings.model.ts";
import { loginAs } from "../helpers/admin-session.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

const PASSWORD = "correct horse battery staple";
const env = parseEnv({ NODE_ENV: "test" });
const ai = createMockAiProvider();
const budget = memoryBudgetCounter();
let redis: RedisClient;
let app: ReturnType<typeof createApp>;

const say = (text: string): AiResponse => ({ text, toolCalls: [], usage: { inputTokens: 1000, outputTokens: 100 }, stopReason: "end_turn" });
const call = (name: string, input: Record<string, unknown>, id = `tu_${name}`): AiResponse => ({ text: "", toolCalls: [{ id, name, input }], usage: { inputTokens: 1000, outputTokens: 50 }, stopReason: "tool_use", raw: [{ type: "tool_use", id, name, input }] });

async function setAi(patch: Partial<ReturnType<typeof defaultSettings>["ai-settings"]>) {
  const value = { ...defaultSettings(env)["ai-settings"], ...patch };
  await SettingsModel.updateOne({ key: "ai-settings" }, { $set: { value } }, { upsert: true });
  await redis.flushDb();
}

beforeAll(async () => {
  await connectTestDb("chat_test");
  await Promise.all([AdminModel.init(), FaqModel.init(), ChatSessionModel.init(), LeadModel.init(), SettingsModel.init()]);
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  app = createApp({ env, logger: createLogger("silent"), redis, cache: createCache(redis), adapters: { ...createMockAdapters(), ai }, budget });
  await FaqModel.insertMany([
    { question: "What is the MOQ for wholesale products?", answer: "The MOQ is shown on each product page and confirmed in the quotation.", category: "moq", countries: ["AE", "SA"], status: "published" },
    { question: "Secret draft about MOQ discounts", answer: "Draft MOQ answer AED 999.", category: "moq", countries: ["AE", "SA"], status: "draft" },
  ]);
  const auth = createAuthService({ totpKey: Buffer.alloc(32).toString("base64") });
  await auth.createAdmin({ name: "Sales", email: "sales@example.com", password: PASSWORD, roles: ["sales"] });
  await auth.createAdmin({ name: "Editor", email: "editor@example.com", password: PASSWORD, roles: ["content_editor"] });
});

afterAll(async () => {
  await redis.quit();
  await disconnectTestDb();
});

beforeEach(async () => {
  await setAi({ enabled: true, model: "claude-opus-5-5" });
});

describe("AI chat (T1.12)", () => {
  it("is off until enabled in AI settings, and the widget gets the handoff message", async () => {
    await setAi({ enabled: false });
    const res = await request(app).post("/v1/public/chat").send({ message: "Hi" }).expect(200);
    expect(res.body).toMatchObject({ unavailable: "disabled", handoff: true, sessionToken: null });
  });

  it("answers from published FAQs only, through the search_faqs tool", async () => {
    ai.push(call("search_faqs", { query: "MOQ wholesale" }), say("The MOQ is shown on each product page and confirmed in the quotation."));
    const before = ai.calls.length;
    const res = await request(app).post("/v1/public/chat").send({ message: "What is your MOQ?", country: "AE" }).expect(200);
    expect(res.body.reply).toContain("MOQ is shown on each product page");
    expect(res.body.sessionToken).toMatch(/^[A-Za-z0-9_-]{32,}$/);
    const second = ai.calls[before + 1]!;
    const toolTurn = second.messages.at(-1) as { role: "tool"; results: { content: string }[] };
    expect(toolTurn.role).toBe("tool");
    expect(toolTurn.results[0]!.content).toContain("product page");
    expect(toolTurn.results[0]!.content).not.toContain("Draft");
    expect(second.system[1]).toContain("UAE");
    const session = await ChatSessionModel.findOne().sort({ createdAt: -1 });
    expect(session?.messages.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(session?.messages[1]?.toolCalls?.[0]?.name).toBe("search_faqs");
  });

  it("replaces invented prices and blocked terms with the handoff message and flags the session", async () => {
    ai.push(say("Storage costs AED 45 per pallet per month."));
    const res = await request(app).post("/v1/public/chat").send({ message: "How much is storage?" }).expect(200);
    expect(res.body.reply).not.toContain("45");
    expect(res.body.handoff).toBe(true);
    const flagged = await ChatSessionModel.findOne({ flagged: true });
    expect(flagged?.messages[1]?.flagReasons).toContain("amount:AED 45");

    ai.push(say("Yes, we deliver across the GCC."));
    const gcc = await request(app).post("/v1/public/chat").send({ message: "Do you ship to Qatar?" }).expect(200);
    expect(gcc.body.reply).not.toMatch(/GCC/);
  });

  it("creates a lead only with consent, linked to the chat session", async () => {
    const details = { name: "Sara Khan", company: "Acme Trading", country: "SA", email: "sara@example.com", service: "3pl", quantity: "40 pallets", details: "Storage in Riyadh for 40 pallets" };
    ai.push(call("create_lead", { ...details, consent_confirmed: false }, "tu_1"), say("Do you agree to be contacted by our team?"));
    const first = await request(app).post("/v1/public/chat").send({ message: "I need 3PL storage, I'm Sara from Acme, sara@example.com" }).expect(200);
    expect(first.body.leadCreated).toBe(false);
    expect(await LeadModel.countDocuments({ email: "sara@example.com" })).toBe(0);

    ai.push(call("create_lead", { ...details, consent_confirmed: true }, "tu_2"), say("Thanks Sara — our team will follow up."));
    const second = await request(app).post("/v1/public/chat").send({ sessionToken: first.body.sessionToken, message: "Yes, please contact me" }).expect(200);
    expect(second.body.leadCreated).toBe(true);
    const lead = await LeadModel.findOne({ email: "sara@example.com" });
    expect(lead?.source).toBe("chatbot");
    const session = await ChatSessionModel.findOne({ lead: lead!._id });
    expect(session?.messages).toHaveLength(4);
    expect(String(lead?.chatSession)).toBe(String(session?._id));
  });

  it("stops at the session message limit and the monthly budget", async () => {
    await setAi({ enabled: true, maxMessagesPerSession: 1 });
    ai.push(say("Hello! How can I help?"));
    const first = await request(app).post("/v1/public/chat").send({ message: "Hi" }).expect(200);
    const limited = await request(app).post("/v1/public/chat").send({ sessionToken: first.body.sessionToken, message: "Another question" }).expect(200);
    expect(limited.body.unavailable).toBe("session_limit");

    await setAi({ enabled: true, monthlyBudgetUsd: 1 });
    await budget.add(budgetKey(), 1_000_000);
    const over = await request(app).post("/v1/public/chat").send({ message: "Hi" }).expect(200);
    expect(over.body.unavailable).toBe("budget");
  });

  it("strips card numbers from stored transcripts and validates input", async () => {
    await setAi({ enabled: true, monthlyBudgetUsd: 100_000 });
    ai.push(say("Please don't share card details here. Our team will send a secure payment link for approved quotations."));
    await request(app).post("/v1/public/chat").send({ message: "my card is 4111 1111 1111 1111" }).expect(200);
    const s = await ChatSessionModel.findOne({ "messages.content": /\[removed\]/ });
    expect(s).not.toBeNull();
    expect(JSON.stringify(s?.toJSON())).not.toContain("4111 1111");
    await request(app).post("/v1/public/chat").send({ message: "" }).expect(400);
    await request(app).post("/v1/public/chat").send({ message: "hi", sessionToken: "short" }).expect(400);
  });

  it("shows transcripts to sales only", async () => {
    const sales = await loginAs(app, "sales@example.com", PASSWORD);
    const editor = await loginAs(app, "editor@example.com", PASSWORD);
    const list = await sales.agent.get("/v1/admin/chat-sessions").expect(200);
    expect(list.body.total).toBeGreaterThan(0);
    expect(list.body.items[0]).not.toHaveProperty("tokenHash");
    await sales.agent.get(`/v1/admin/chat-sessions/${list.body.items[0].id}`).expect(200);
    await editor.agent.get("/v1/admin/chat-sessions").expect(403);
  });

  it("needs Turnstile for every new session and for chat-form leads, even with a made-up session token", async () => {
    // A missing token is rejected before any call to Cloudflare, so no network is needed here.
    const guarded = createApp({ env: parseEnv({ NODE_ENV: "test", TURNSTILE_SECRET_KEY: "test-secret" }), logger: createLogger("silent"), redis, cache: createCache(redis), adapters: { ...createMockAdapters(), ai }, budget });
    const sessions = await ChatSessionModel.countDocuments();
    await request(guarded).post("/v1/public/chat").send({ message: "Hi" }).expect(400);
    await request(guarded).post("/v1/public/chat").send({ message: "Hi", sessionToken: "x".repeat(40) }).expect(400);
    expect(await ChatSessionModel.countDocuments()).toBe(sessions);
    const leads = await LeadModel.countDocuments();
    const lead = { name: "Test Buyer", country: "AE", email: "buyer@example.com", service: "general", details: "Please call me about wholesale.", consent: true };
    await request(guarded).post("/v1/public/leads").send(lead).expect(400);
    expect(await LeadModel.countDocuments()).toBe(leads);
  });
});
