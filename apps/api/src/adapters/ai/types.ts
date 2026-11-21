/**
 * AI assistant provider (docs/05-AI-ASSISTANT-SPEC.md). The assistant answers only through tools
 * that read published data (AI-06). The Claude implementation is added in T1.12.
 */
export interface AiTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export type AiMessage =
  | { role: "user" | "assistant"; content: string }
  | { role: "tool"; toolUseId: string; content: string };

export interface AiToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface AiResponse {
  text: string;
  toolCalls: AiToolCall[];
  usage: { inputTokens: number; outputTokens: number };
  stopReason: "end_turn" | "tool_use" | "max_tokens" | "other";
}

export interface AiProvider {
  id: string;
  chat(input: { system: string; messages: AiMessage[]; tools: AiTool[]; maxTokens: number }): Promise<AiResponse>;
}
