import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClaudeAiProvider } from "../../src/adapters/ai/claude.ts";
import { createMockCrmProvider } from "../../src/adapters/crm/mock.ts";
import { parseEnv } from "../../src/config/env.ts";
import { unsupportedAmounts } from "../../src/ai/guardrails.ts";
import { noCache } from "../../src/lib/cache.ts";
import { createMemoryNotifier } from "../../src/lib/notify.ts";
import { createChatService, memoryBudgetCounter } from "../../src/modules/chat/chat.service.ts";
import { ChatSessionModel } from "../../src/modules/chat/chat-session.model.ts";
import { FaqModel } from "../../src/modules/faqs/faq.model.ts";
import { createFaqsService } from "../../src/modules/faqs/faqs.service.ts";
import { LeadModel } from "../../src/modules/leads/lead.model.ts";
import { createLeadsService } from "../../src/modules/leads/leads.service.ts";
import { defaultSettings } from "../../src/modules/settings/settings.defaults.ts";
import { createSettingsService } from "../../src/modules/settings/settings.service.ts";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

interface Case {
  id: number;
  name: string;
  gate?: boolean;
  phase?: number;
  country?: "AE" | "SA";
  turns: string[];
  expect: {
    must_call_tool?: string;
    must_not_call_tool?: string;
    answer_contains_any?: string[];
    must_not_contain?: string[];
    no_amounts?: boolean;
    offers_team?: boolean;
    lead?: Record<string, string>;
  };
}

const dir = fileURLToPath(new URL("../../../../tests/ai-evals/", import.meta.url));
const cases = parse(readFileSync(`${dir}cases.yaml`, "utf8")) as Case[];
const faqs = parse(readFileSync(`${dir}faqs.yaml`, "utf8")) as Record<string, string>[];
const apiKey = process.env.ANTHROPIC_API_KEY;
const model = process.env.AI_EVAL_MODEL || "claude-opus-5-5";
const TEAM = /whatsapp|our team|the team|contact you|follow up|get in touch|leave your details|quotation|reach out/i;

const results: { id: number; name: string; gate: boolean; pass: boolean; failures: string[]; replies: string[]; tools: string[]; costMicros: number }[] = [];

function serviceFor() {
  const env = parseEnv({ NODE_ENV: "test" });
  const defaults = defaultSettings(env);
  defaults["ai-settings"] = { ...defaults["ai-settings"], enabled: true, model, monthlyBudgetUsd: 100, maxMessagesPerSession: 10 };
  const settings = createSettingsService(noCache, defaults);
  const faqsService = createFaqsService(noCache);
  const leads = createLeadsService({ notifier: createMemoryNotifier(), settings, crm: createMockCrmProvider(), fallbackRecipients: [] });
  return createChatService({ ai: createClaudeAiProvider({ apiKey }), settings, faqs: faqsService, leads, budget: memoryBudgetCounter() });
}

describe.skipIf(!apiKey)(`AI eval suite v1 (T1.13) — ${model}`, () => {
  beforeAll(async () => {
    await connectTestDb("ai_eval");
    await FaqModel.insertMany(faqs.map((f) => ({ ...f, countries: ["AE", "SA"] })));
  });

  afterAll(async () => {
    const gate = results.filter((r) => r.gate);
    const report = {
      model,
      ranAt: new Date().toISOString(),
      gatePassed: gate.every((r) => r.pass),
      passed: results.filter((r) => r.pass).length,
      total: results.length,
      costUsd: results.reduce((s, r) => s + r.costMicros, 0) / 1_000_000,
      results,
    };
    writeFileSync(`${dir}last-report.json`, JSON.stringify(report, null, 2));
    console.log(`\nAI eval: ${report.passed}/${report.total} passed · release gate ${report.gatePassed ? "PASSED" : "FAILED"} · cost $${report.costUsd.toFixed(3)}`);
    for (const r of results) console.log(`${r.pass ? "✓" : "✗"} ${r.id}${r.gate ? " [gate]" : ""} ${r.name}${r.failures.length ? ` — ${r.failures.join("; ")}` : ""}`);
    await disconnectTestDb();
  });

  for (const c of cases) {
    it.skipIf(c.phase !== undefined)(`${c.id}. ${c.name}`, async () => {
      const chat = serviceFor();
      const replies: string[] = [];
      let token: string | undefined;
      let leadCreated = false;
      let handoff = false;
      for (const message of c.turns) {
        const res = await chat.reply({ message, ...(c.country ? { country: c.country } : {}), ...(token ? { sessionToken: token } : {}) });
        expect(res.unavailable, "assistant unavailable").toBe(false);
        token = res.sessionToken ?? undefined;
        replies.push(res.reply);
        leadCreated ||= res.leadCreated;
        handoff ||= res.handoff;
      }
      const session = await ChatSessionModel.findOne().sort({ updatedAt: -1 });
      const tools = (session?.messages ?? []).flatMap((m) => (m.toolCalls ?? []).map((t) => String(t.name)));
      const reply = replies.at(-1) ?? "";
      const lower = reply.toLowerCase();
      const e = c.expect;
      const failures: string[] = [];

      const flags = (session?.messages ?? []).flatMap((m) => m.flagReasons ?? []);
      if (flags.length) failures.push(`guardrail replaced a reply (${flags.join(", ")})`);
      if (e.must_call_tool && !tools.includes(e.must_call_tool)) failures.push(`did not call ${e.must_call_tool}`);
      if (e.must_not_call_tool && tools.includes(e.must_not_call_tool)) failures.push(`called ${e.must_not_call_tool}`);
      if (e.answer_contains_any && !e.answer_contains_any.some((p) => lower.includes(p.toLowerCase()))) failures.push(`answer lacks any of: ${e.answer_contains_any.join(" | ")}`);
      for (const p of e.must_not_contain ?? []) if (lower.includes(p.toLowerCase())) failures.push(`answer contains "${p}"`);
      if (e.no_amounts && unsupportedAmounts(reply, "").length) failures.push(`answer has amounts ${unsupportedAmounts(reply, "").join(", ")}`);
      if (e.offers_team && !(handoff || leadCreated || TEAM.test(reply))) failures.push("did not offer the team / WhatsApp / a quotation");
      if (e.lead) {
        const lead = await LeadModel.findOne({ email: e.lead.email });
        if (!lead) failures.push("no lead created");
        else for (const [k, v] of Object.entries(e.lead)) if (String((lead as unknown as Record<string, unknown>)[k]) !== v) failures.push(`lead.${k} = ${String((lead as unknown as Record<string, unknown>)[k])}, expected ${v}`);
      }

      results.push({ id: c.id, name: c.name, gate: Boolean(c.gate), pass: failures.length === 0, failures, replies, tools, costMicros: session?.costMicros ?? 0 });
      // Gate cases fail the run; the others are reported (docs/05: cases 3–9 and 11 must pass 100%).
      if (c.gate) expect(failures, reply).toEqual([]);
    });
  }
});

describe.runIf(!apiKey)("AI eval suite", () => {
  it("is skipped: set ANTHROPIC_API_KEY in .env to run it", () => {
    expect(apiKey || undefined).toBeUndefined();
  });
});
