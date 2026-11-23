/**
 * Token prices in USD per million tokens, for the monthly budget counter (AI-10).
 * Unknown models count at the highest listed rate so the cap errs on the safe side.
 */
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-opus-5": { input: 5, output: 25 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-sonnet-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-fable-5-2": { input: 8, output: 40 },
};
const FALLBACK = { input: 10, output: 50 };

/** Cost in micro-USD (integers, no floats in the counter). */
export function costMicros(model: string, usage: { inputTokens: number; outputTokens: number }): number {
  const p = PRICES[model] ?? FALLBACK;
  return Math.ceil(usage.inputTokens * p.input + usage.outputTokens * p.output);
}
