import type { ServiceFormType } from "@binshahid/shared/enums";
import type { ChatRequest, ChatResponse } from "@binshahid/shared/schemas";

export interface SubmissionResult {
  reference: string;
}

/** A failed submission with an i18n key and optional per-product details (e.g. below MOQ). */
export class SubmissionError extends Error {
  constructor(
    public readonly key: string,
    public readonly details: { productId?: string; code?: string; message?: string }[] = [],
  ) {
    super(key);
  }
}

async function post(apiUrl: string, path: string, payload: unknown, files: File[] = [], turnstileToken?: string, portal = false): Promise<Response> {
  const data = { ...(payload as object), ...(turnstileToken ? { turnstileToken } : {}) };
  const init: RequestInit = files.length
    ? (() => {
        const body = new FormData();
        body.set("data", JSON.stringify(data));
        for (const f of files) body.append("files", f, f.name);
        return { method: "POST", body };
      })()
    : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };
  try {
    if (portal) {
      const csrf = await fetch(`${apiUrl}/v1/portal/auth/csrf`, { credentials: "include" });
      const headers = new Headers(init.headers);
      headers.set("x-csrf-token", ((await csrf.json()) as { csrfToken: string }).csrfToken);
      const res = await fetch(`${apiUrl}/v1/portal${path}`, { ...init, headers, credentials: "include" });
      // Session ended meanwhile: still send the request, as a visitor. The spam check hasn't run yet (401 comes first).
      if (res.status !== 401) return res;
    }
    return await fetch(`${apiUrl}/v1/public${path}`, init);
  } catch {
    throw new SubmissionError("errors.network");
  }
}

async function handle(res: Response): Promise<SubmissionResult> {
  if (res.ok) return (await res.json()) as SubmissionResult;
  let details: SubmissionError["details"] = [];
  try {
    const body = (await res.json()) as { error?: { details?: unknown } };
    if (Array.isArray(body.error?.details)) details = body.error.details as SubmissionError["details"];
  } catch {
    /* not JSON */
  }
  if (res.status === 429) throw new SubmissionError("errors.rateLimited");
  if (res.status === 400) throw new SubmissionError("errors.invalid", details);
  throw new SubmissionError("errors.submit");
}

/** POST /v1/public/enquiries — every service form (T1.07). */
export async function submitEnquiry(apiUrl: string, type: ServiceFormType, payload: unknown, files: File[], turnstileToken?: string) {
  return handle(await post(apiUrl, "/enquiries", { ...(payload as object), type }, files, turnstileToken));
}

/** POST /v1/public/rfqs, or /v1/portal/rfqs when signed in so it appears in the account (CAT-07). */
export async function submitRfq(apiUrl: string, payload: unknown, files: File[], turnstileToken?: string, signedIn = false) {
  return handle(await post(apiUrl, "/rfqs", payload, files, turnstileToken, signedIn));
}

/** POST /v1/public/leads (AI-08). */
export async function submitLead(apiUrl: string, payload: unknown, turnstileToken?: string) {
  const res = await post(apiUrl, "/leads", payload, [], turnstileToken);
  if (res.ok) return { id: ((await res.json()) as { id: string }).id };
  if (res.status === 429) throw new SubmissionError("errors.rateLimited");
  throw new SubmissionError(res.status === 400 ? "errors.invalid" : "errors.submit");
}

/** POST /v1/public/chat (T1.12): one message; the API keeps the transcript. */
export async function sendChat(apiUrl: string, payload: ChatRequest): Promise<ChatResponse> {
  const res = await post(apiUrl, "/chat", payload);
  if (res.ok) return (await res.json()) as ChatResponse;
  if (res.status === 429) throw new SubmissionError("errors.rateLimited");
  throw new SubmissionError(res.status === 400 ? "errors.invalid" : "errors.submit");
}
