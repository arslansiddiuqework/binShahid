import Anthropic from "@anthropic-ai/sdk";
import type { AiMessage, AiProvider, AiResponse } from "./types.ts";

/** Models that accept the server-side refusal fallback (`fallbacks: "default"`). */
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5", "claude-fable-5-1", "claude-fable-5-2"]);

function toParams(messages: AiMessage[]): Anthropic.Beta.BetaMessageParam[] {
  return messages.map((m): Anthropic.Beta.BetaMessageParam => {
    if (m.role === "user") return { role: "user", content: m.content };
    if (m.role === "tool") {
      return {
        role: "user",
        content: m.results.map((r) => ({ type: "tool_result" as const, tool_use_id: r.toolUseId, content: r.content, ...(r.isError ? { is_error: true } : {}) })),
      };
    }
    // Replay the provider's own blocks unchanged so thinking blocks stay valid across the tool loop.
    if (m.raw) return { role: "assistant", content: m.raw as Anthropic.Beta.BetaContentBlockParam[] };
    const blocks: Anthropic.Beta.BetaContentBlockParam[] = [];
    if (m.content) blocks.push({ type: "text", text: m.content });
    for (const c of m.toolCalls ?? []) blocks.push({ type: "tool_use", id: c.id, name: c.name, input: c.input });
    return { role: "assistant", content: blocks };
  });
}

function stopReason(r: string | null): AiResponse["stopReason"] {
  return r === "end_turn" || r === "tool_use" || r === "max_tokens" || r === "refusal" ? r : "other";
}

/**
 * Claude via the Anthropic TypeScript SDK (T1.12). Low effort suits short customer chat;
 * the stable system prompt is cached. Refusals fall back server-side on models that support it.
 */
export function createClaudeAiProvider({ apiKey }: { apiKey: string | undefined }): AiProvider {
  const client = apiKey ? new Anthropic({ apiKey, maxRetries: 2, timeout: 60_000 }) : null;
  return {
    id: "claude",
    available: client !== null,
    async chat({ model, system, messages, tools, maxTokens }) {
      if (!client) throw new Error("ANTHROPIC_API_KEY is not set");
      const [base, ...rest] = system;
      const response = await client.beta.messages.create({
        model,
        max_tokens: maxTokens,
        output_config: { effort: "low" },
        system: [
          { type: "text", text: base ?? "", cache_control: { type: "ephemeral" } },
          ...rest.map((text) => ({ type: "text" as const, text })),
        ],
        tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema as Anthropic.Beta.BetaTool.InputSchema })),
        messages: toParams(messages),
        ...(FALLBACK_MODELS.has(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      });
      const text = response.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      const toolCalls = response.content
        .filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use")
        .map((b) => ({ id: b.id, name: b.name, input: (b.input ?? {}) as Record<string, unknown> }));
      const u = response.usage;
      return {
        text,
        toolCalls,
        stopReason: stopReason(response.stop_reason),
        usage: { inputTokens: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0), outputTokens: u.output_tokens },
        raw: response.content,
        model: response.model,
      };
    },
  };
}
