/**
 * Code-level guardrails for the AI assistant (docs/05 "Guardrails"). These run on every reply,
 * whatever the model said, so a prompt-injection can't get unapproved claims to the customer.
 */

/** Words that must never reach a customer (docs/07-CONTENT-RULES.md). */
const BLOCKLIST = [/\bGCC\b/i, /\bguaranteed approvals?\b/i];
/** "guarantee" is allowed only when negated ("we can't guarantee approval"). */
const GUARANTEE = /\bguarantee(?:d|s)?\b/gi;
const NEGATION = /\b(?:not|no|never|cannot|can't|can not|don't|do not|won't|unable to|isn't|aren't)\b[^.!?]{0,40}$/i;

/** Currency amounts like "AED 120", "120 SAR", "$50", "50 dirhams". */
const AMOUNT = /(?:\b(?:AED|SAR|USD|US\$|Dhs?|SR)\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?(?:AED|SAR|USD|dirhams?|riyals?|Dhs?|SR)\b|\$\s?\d[\d,]*(?:\.\d+)?)/gi;

function digitsOf(s: string): string {
  return s.replace(/[^\d.]/g, "").replace(/\.0+$/, "");
}

/** Amounts the model wrote that never appeared in this turn's tool results. */
export function unsupportedAmounts(reply: string, toolText: string): string[] {
  const allowed = new Set((toolText.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map(digitsOf));
  return (reply.match(AMOUNT) ?? []).filter((m) => !allowed.has(digitsOf(m)));
}

export function blockedTerms(reply: string): string[] {
  const hits = BLOCKLIST.filter((re) => re.test(reply)).map((re) => re.source);
  for (const m of reply.matchAll(GUARANTEE)) {
    if (!NEGATION.test(reply.slice(0, m.index))) hits.push(`unnegated:${m[0]}`);
  }
  return hits;
}

export interface GuardrailResult {
  ok: boolean;
  reasons: string[];
}

export function checkReply(reply: string, toolText: string): GuardrailResult {
  const reasons = [...unsupportedAmounts(reply, toolText).map((a) => `amount:${a}`), ...blockedTerms(reply).map((t) => `term:${t}`)];
  return { ok: reasons.length === 0, reasons };
}

/** Removes card-number-like digit runs (13–19 digits, spaces/dashes allowed) before storing transcripts. */
export function stripCardNumbers(text: string): string {
  return text.replace(/\b(?:\d[ -]?){12,18}\d\b/g, (m) => (m.replace(/\D/g, "").length >= 13 ? "[removed]" : m));
}
