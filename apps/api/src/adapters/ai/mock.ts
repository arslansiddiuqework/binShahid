import type { AiProvider, AiResponse } from "./types.ts";

/** Scripted AI for tests: returns queued responses in order, then a handoff-style reply. */
export function createMockAiProvider(script: AiResponse[] = []): AiProvider {
  const queue = [...script];
  return {
    id: "mock",
    async chat() {
      return (
        queue.shift() ?? {
          text: "Our team will contact you about this.",
          toolCalls: [],
          usage: { inputTokens: 0, outputTokens: 0 },
          stopReason: "end_turn",
        }
      );
    },
  };
}
