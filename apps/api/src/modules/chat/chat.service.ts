import { createHash, randomBytes } from "node:crypto";
import type { Country } from "@binshahid/shared/enums";
import type { ChatRequest, ChatResponse } from "@binshahid/shared/schemas";
import type { AiMessage, AiProvider } from "../../adapters/ai/types.ts";
import { checkReply, stripCardNumbers } from "../../ai/guardrails.ts";
import { costMicros } from "../../ai/pricing.ts";
import { countryContext, SYSTEM_PROMPT } from "../../ai/system-prompt.ts";
import type { RedisClient } from "../../config/redis.ts";
import type { Logger } from "pino";
import { notFound } from "../../lib/errors.ts";
import { pageOf, toSkip } from "../../lib/pagination.ts";
import type { FaqsService } from "../faqs/faqs.service.ts";
import type { LeadsService } from "../leads/leads.service.ts";
import type { SettingsService } from "../settings/settings.service.ts";
import { ChatSessionModel } from "./chat-session.model.ts";
import { CHAT_TOOLS, handoffInput, parseLeadInput, searchFaqsInput } from "./chat.tools.ts";

const MAX_TOOL_ROUNDS = 4;
const MAX_TOKENS = 4000;
const HISTORY_TURNS = 20;

/** Monthly spend counter (AI-10). Redis in the app; in-memory for unit tests. */
export interface BudgetCounter {
  get(key: string): Promise<number>;
  add(key: string, micros: number): Promise<void>;
}

export function redisBudgetCounter(redis: RedisClient): BudgetCounter {
  return {
    async get(key) {
      return Number((await redis.get(key)) ?? 0);
    },
    async add(key, micros) {
      await redis.incrBy(key, micros);
      await redis.expire(key, 60 * 60 * 24 * 40);
    },
  };
}

export function memoryBudgetCounter(): BudgetCounter {
  const m = new Map<string, number>();
  return { get: async (k) => m.get(k) ?? 0, add: async (k, n) => void m.set(k, (m.get(k) ?? 0) + n) };
}

export const budgetKey = (d = new Date()) => `ai:budget:${d.toISOString().slice(0, 7)}`;
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

function whatsappUrl(number: string, text: string): string {
  const digits = number.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : "";
}

interface Deps {
  ai: AiProvider;
  settings: SettingsService;
  faqs: FaqsService;
  leads: LeadsService;
  budget: BudgetCounter;
  logger?: Logger;
}

/**
 * AI assistant (T1.12, AI-01/06/07/08/09/10). Answers only from tool results; anything else
 * becomes a lead or a WhatsApp handoff. Replies pass code-level guardrails before they are sent.
 */
export function createChatService({ ai, settings, faqs, leads, budget, logger }: Deps) {
  return {
    /**
     * `verifyNewSession` runs (and may throw) whenever a new session is about to be created —
     * including when the client sends a token we don't know — so the spam check can't be skipped
     * by inventing a session token.
     */
    async reply(req: ChatRequest, opts: { verifyNewSession?: () => Promise<void> } = {}): Promise<ChatResponse> {
      const [aiSettings, site] = await Promise.all([settings.get("ai-settings"), settings.get("site-settings")]);
      const off = (unavailable: Exclude<ChatResponse["unavailable"], false>, sessionToken: string | null = req.sessionToken ?? null): ChatResponse => ({
        sessionToken,
        reply: aiSettings.handoffMessage,
        handoff: true,
        leadCreated: false,
        unavailable,
      });

      if (!aiSettings.enabled || !ai.available) return off("disabled");
      if ((await budget.get(budgetKey())) >= aiSettings.monthlyBudgetUsd * 1_000_000) return off("budget");

      // Find or start the session.
      let token = req.sessionToken;
      let session = token ? await ChatSessionModel.findOne({ tokenHash: hashToken(token) }) : null;
      if (!session) {
        await opts.verifyNewSession?.();
        token = randomBytes(24).toString("base64url");
        session = await ChatSessionModel.create({ tokenHash: hashToken(token), country: req.country, aiModel: aiSettings.model, messages: [] });
      }
      if (req.country && session.country !== req.country) session.country = req.country;
      const country = (session.country ?? undefined) as Country | undefined;
      const userTurns = session.messages.filter((m) => m.role === "user").length;
      if (userTurns >= aiSettings.maxMessagesPerSession) return off("session_limit", token!);

      const userText = stripCardNumbers(req.message);
      // Earlier turns go back as plain text; this turn's tool loop replays the provider's own blocks.
      const history: AiMessage[] = session.messages.slice(-HISTORY_TURNS).map((m) => (m.role === "user" ? { role: "user", content: m.content } : { role: "assistant", content: m.content }));
      const messages: AiMessage[] = [...history, { role: "user", content: userText }];
      const system = [SYSTEM_PROMPT, countryContext(country)];

      let toolText = "";
      let handoff = false;
      let leadCreated = false;
      let text = "";
      let failed = false;
      const usage = { inputTokens: 0, outputTokens: 0 };
      const toolLog: { name: string; input: unknown }[] = [];
      let spentModel = aiSettings.model;

      try {
        for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
          const res = await ai.chat({ model: aiSettings.model, system, messages, tools: CHAT_TOOLS, maxTokens: MAX_TOKENS });
          usage.inputTokens += res.usage.inputTokens;
          usage.outputTokens += res.usage.outputTokens;
          if (res.model) spentModel = res.model;
          if (res.stopReason !== "tool_use" || res.toolCalls.length === 0 || round === MAX_TOOL_ROUNDS) {
            text = res.stopReason === "end_turn" ? res.text : "";
            if (res.stopReason !== "end_turn") failed = true;
            break;
          }
          messages.push({ role: "assistant", content: res.text, toolCalls: res.toolCalls, raw: res.raw });
          const results = await Promise.all(
            res.toolCalls.map(async (call) => {
              toolLog.push({ name: call.name, input: call.name === "create_lead" ? { service: call.input.service, country: call.input.country } : call.input });
              try {
                if (call.name === "search_faqs") {
                  const input = searchFaqsInput.parse(call.input);
                  const hits = await faqs.search(input.query, input.country ?? country);
                  const content = JSON.stringify({ results: hits.map((f) => ({ question: f.question, answer: f.answer })) });
                  toolText += `\n${content}`;
                  return { toolUseId: call.id, content };
                }
                if (call.name === "create_lead") {
                  if (leadCreated) return { toolUseId: call.id, content: JSON.stringify({ ok: true, note: "Lead already sent this turn." }) };
                  const parsed = parseLeadInput(call.input, country);
                  if (!parsed.success) {
                    const missing = [...new Set(parsed.error.issues.map((i) => (i.path[0] === "consent" ? "consent_confirmed" : String(i.path[0]))))];
                    return { toolUseId: call.id, content: JSON.stringify({ ok: false, error: "Missing or invalid fields. Ask the customer for them.", fields: missing }), isError: true };
                  }
                  const lead = await leads.create(parsed.data, { chatSession: String(session!._id) });
                  session!.lead = lead.id as never;
                  leadCreated = true;
                  return { toolUseId: call.id, content: JSON.stringify({ ok: true, message: "The team has the request and will follow up." }) };
                }
                if (call.name === "handoff_to_human") {
                  handoffInput.parse(call.input);
                  handoff = true;
                  const url = whatsappUrl(site.whatsappNumber, "Hello BinShahid Nexus, I was chatting with your assistant.");
                  return { toolUseId: call.id, content: JSON.stringify({ message: aiSettings.handoffMessage, whatsapp: url ? "available" : "not configured; offer the contact form instead" }) };
                }
                return { toolUseId: call.id, content: JSON.stringify({ error: "Unknown tool" }), isError: true };
              } catch (err) {
                logger?.warn({ err, tool: call.name }, "chat tool failed");
                return { toolUseId: call.id, content: JSON.stringify({ error: "Tool input was invalid." }), isError: true };
              }
            }),
          );
          messages.push({ role: "tool", results });
        }
      } catch (err) {
        logger?.error({ err }, "AI provider error");
        return off("error", token!);
      }

      // Guardrails (docs/05): unsupported amounts or blocked terms → handoff message instead.
      const check = checkReply(text, toolText);
      const flagged = !check.ok || failed || !text;
      const reply = flagged ? aiSettings.handoffMessage : text;
      if (flagged) handoff = true;

      const micros = costMicros(spentModel, usage);
      await budget.add(budgetKey(), micros);
      session.messages.push({ role: "user", content: userText.slice(0, 4000), at: new Date() } as never);
      session.messages.push({ role: "assistant", content: stripCardNumbers(reply).slice(0, 4000), toolCalls: toolLog, flagReasons: check.reasons, at: new Date() } as never);
      session.aiModel = spentModel;
      session.inputTokens += usage.inputTokens;
      session.outputTokens += usage.outputTokens;
      session.costMicros += micros;
      if (flagged && !check.ok) session.flagged = true;
      if (handoff) session.handoff = true;
      await session.save();

      return { sessionToken: token!, reply, handoff, leadCreated, unavailable: false };
    },

    async adminList(q: { page: number; limit: number; flagged?: "true" | "false" | undefined }) {
      const filter = q.flagged ? { flagged: q.flagged === "true" } : {};
      const [items, total] = await Promise.all([
        ChatSessionModel.find(filter).sort({ createdAt: -1 }).skip(toSkip(q).skip).limit(q.limit).select("-messages.toolCalls"),
        ChatSessionModel.countDocuments(filter),
      ]);
      return pageOf(
        items.map((d) => {
          const j = d.toJSON() as Record<string, unknown> & { messages?: { content: string }[] };
          return { ...j, messageCount: j.messages?.length ?? 0, firstMessage: j.messages?.[0]?.content ?? "", messages: undefined };
        }),
        total,
        q,
      );
    },

    async adminGet(id: string) {
      const doc = await ChatSessionModel.findById(id);
      if (!doc) throw notFound("Chat session not found");
      return doc.toJSON();
    },
  };
}

export type ChatService = ReturnType<typeof createChatService>;
