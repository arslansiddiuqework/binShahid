/**
 * API client for /v1/admin (T0.14). Same-origin in development via the Vite proxy; cookies carry
 * the session and every state-changing request sends the CSRF token in `x-csrf-token`.
 */
const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

let csrfToken: string | null = null;

export function setCsrfToken(token: string | null) {
  csrfToken = token;
}

async function fetchCsrf(): Promise<string> {
  const res = await fetch(`${BASE}/v1/admin/auth/csrf`, { credentials: "include" });
  const body = (await res.json()) as { csrfToken: string };
  csrfToken = body.csrfToken;
  return csrfToken;
}

async function toError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as { error?: { code: string; message: string; details?: unknown } };
    if (body.error) return new ApiError(res.status, body.error.code, body.error.message, body.error.details);
  } catch {
    /* not JSON */
  }
  return new ApiError(res.status, "http_error", res.statusText);
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}, retried = false): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) headers.set("x-csrf-token", csrfToken ?? (await fetchCsrf()));

  let res: Response;
  try {
    res = await fetch(`${BASE}/v1/admin${path}`, { ...init, method, headers, body, credentials: "include" });
  } catch {
    throw new ApiError(0, "network", "Network error");
  }
  if (res.status === 403 && !retried) {
    const err = await toError(res.clone());
    if (err.code === "csrf_invalid") {
      await fetchCsrf();
      return api<T>(path, init, true);
    }
  }
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Maps an ApiError to an i18n key for display. */
export function errorKey(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "network") return "errors.network";
    if (err.status === 403) return "errors.forbidden";
    if (err.status === 409) return "errors.conflict";
    if (err.status === 400) return "errors.invalid";
  }
  return "errors.generic";
}
