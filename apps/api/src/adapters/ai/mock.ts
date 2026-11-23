import type { AiProvider, AiResponse } from "./types.ts";

/** Scripted AI for tests: returns queued responses in order, then a handoff-style reply. */
export function createMockAiProvider(script: AiResponse[] = []): AiProvider & { calls: Parameters<AiProvider["chat"]>[0][]; push: (...r: AiResponse[]) => void } {
  const queue = [...script];
  const calls: Parameters<AiProvider["chat"]>[0][] = [];
  return {
    id: "mock",
    available: true,
    calls,
    push: (...r) => void queue.push(...r),
    async chat(input) {
      calls.push(structuredClone(input));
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
