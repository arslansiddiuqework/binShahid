/**
 * AI assistant provider (docs/05-AI-ASSISTANT-SPEC.md). The assistant answers only through tools
 * that read published data (AI-06). Implementations: `claude.ts` (Anthropic) and `mock.ts` (tests).
 */
export interface AiTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface AiToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export type AiMessage =
  | { role: "user"; content: string }
  /** `raw` is the provider's own content blocks for this turn, passed back unchanged (keeps thinking blocks valid). */
  | { role: "assistant"; content: string; toolCalls?: AiToolCall[]; raw?: unknown }
  | { role: "tool"; results: { toolUseId: string; content: string; isError?: boolean }[] };

export interface AiResponse {
  text: string;
  toolCalls: AiToolCall[];
  usage: { inputTokens: number; outputTokens: number };
  stopReason: "end_turn" | "tool_use" | "max_tokens" | "refusal" | "other";
  /** Provider content blocks to replay on the next request. */
  raw?: unknown;
  /** Model that produced the answer (may differ after a server-side fallback). */
  model?: string;
}

export interface AiProvider {
  id: string;
  /** False when the provider can't be used (e.g. no API key); the chat then offers the lead form. */
  available: boolean;
  chat(input: { model: string; system: string[]; messages: AiMessage[]; tools: AiTool[]; maxTokens: number }): Promise<AiResponse>;
}
