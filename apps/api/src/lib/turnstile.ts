import { badRequest } from "./errors.ts";

/**
 * Cloudflare Turnstile check for public forms and chat (FORM-01). Skipped when TURNSTILE_SECRET_KEY is
 * empty so local development and tests work without it; production refuses to start without it (env.ts).
 */
export async function verifyTurnstile(secret: string | undefined, token: unknown, ip?: string): Promise<void> {
  if (!secret) return;
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) throw badRequest("Spam check failed. Reload the page and try again.");
  const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
  let data: { success?: boolean };
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(5000) });
    data = (await res.json()) as { success?: boolean };
  } catch {
    // Fail closed: if Cloudflare can't be reached, the submission is refused rather than let through.
    throw badRequest("Spam check failed. Reload the page and try again.");
  }
  if (!data.success) throw badRequest("Spam check failed. Reload the page and try again.");
}
