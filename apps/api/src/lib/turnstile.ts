import { badRequest } from "./errors.ts";

/**
 * Cloudflare Turnstile check for public forms (FORM-01). Skipped until TURNSTILE_SECRET_KEY is set,
 * so local development and tests work without it.
 */
export async function verifyTurnstile(secret: string | undefined, token: unknown, ip?: string): Promise<void> {
  if (!secret) return;
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) throw badRequest("Spam check failed. Reload the page and try again.");
  const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = (await res.json()) as { success?: boolean };
  if (!data.success) throw badRequest("Spam check failed. Reload the page and try again.");
}
