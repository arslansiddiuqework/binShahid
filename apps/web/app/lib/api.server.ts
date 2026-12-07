import { data } from "react-router";
import type { Country, Marketplace } from "@binshahid/shared/enums";
import type { FaqCategory, PublicCategory, PublicFaq, PublicProduct, PublicStory } from "@binshahid/shared/schemas";

/**
 * Server-side calls from the website to the API (loaders only). Uses the internal URL in Docker
 * (`API_INTERNAL_URL=http://api:4000`) and falls back to API_URL / localhost in development.
 */
export const API_INTERNAL_URL = (process.env.API_INTERNAL_URL || process.env.API_URL || "http://localhost:4000").replace(/\/$/, "");

/**
 * The API is unreachable or failing. Thrown as a 503 route response so a page that needs the API
 * shows "temporarily unavailable" (root ErrorBoundary) instead of a crash; helpers that can fall
 * back (FAQs, CMS content, settings) catch it and carry on.
 */
function apiUnavailable(reason: string): never {
  console.error(`[api] unavailable: ${reason}`);
  throw data({ reason: "api_unavailable" }, { status: 503 });
}

/**
 * Circuit breaker: after the API fails, skip calls for a short while so every page doesn't wait
 * for another timeout (each failed attempt can cost 1–5 s). Per server instance, in memory.
 */
const BREAKER_MS = 30_000;
let apiDownUntil = 0;

function tripBreaker(reason: string): never {
  apiDownUntil = Date.now() + BREAKER_MS;
  apiUnavailable(reason);
}

export async function apiGet<T>(path: string, init: { timeoutMs?: number } = {}): Promise<{ status: number; body: T }> {
  if (Date.now() < apiDownUntil) apiUnavailable("circuit open (recent failure)");
  let res: Response;
  try {
    res = await fetch(`${API_INTERNAL_URL}/v1/public${path}`, { signal: AbortSignal.timeout(init.timeoutMs ?? 5000), headers: { accept: "application/json" } });
  } catch (err) {
    tripBreaker((err as Error).message);
  }
  if (res.status >= 500) tripBreaker(`status ${res.status}`);
  // A non-JSON answer (e.g. a proxy's HTML error page) also means the API isn't really there.
  if (!(res.headers.get("content-type") ?? "").includes("application/json")) tripBreaker(`non-JSON response (status ${res.status})`);
  return { status: res.status, body: (await res.json()) as T };
}

/** True when an error thrown by apiGet means "API unavailable" (a 503 route response). */
export function isApiUnavailable(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { init?: { status?: number } }).init?.status === 503;
}

export const catalogueApi = {
  async products(country: Country, opts: { category?: string | null; q?: string | null } = {}) {
    const qs = new URLSearchParams({ country });
    if (opts.category) qs.set("category", opts.category);
    if (opts.q) qs.set("q", opts.q);
    const { status, body } = await apiGet<{ items: PublicProduct[] }>(`/catalogue/products?${qs}`);
    return status === 200 ? body.items : [];
  },
  async categories(country: Country) {
    const { body } = await apiGet<{ items: PublicCategory[] }>(`/catalogue/categories?country=${country}`);
    return body.items ?? [];
  },
  async product(slug: string, country: Country) {
    const { status, body } = await apiGet<{ exists: boolean; name?: string; product: PublicProduct | null }>(
      `/catalogue/products/${encodeURIComponent(slug)}?country=${country}`,
    );
    return status === 404 ? { exists: false as const, product: null, name: undefined } : body;
  },
  async eligible(marketplace: Marketplace, country: Country) {
    const { body } = await apiGet<{ items: { id: string; name: string; sku: string; moq: number }[] }>(`/catalogue/eligible?country=${country}&marketplace=${marketplace}`);
    return body.items ?? [];
  },
  async slugs() {
    const { body } = await apiGet<{ items: string[] }>("/catalogue/slugs");
    return body.items ?? [];
  },
};

export interface PublicSettings {
  site: { companyName: string; contactEmail: string; phone: string; whatsappNumber: string; addresses: { AE: string; SA: string }; social?: { facebook?: string; instagram?: string; linkedin?: string }; analytics?: { ga4Id?: string }; keyFigures?: { value: string; label: string }[] };
  flags: { customerPortal: boolean; offersCustomsBrokerage: boolean; offersInsurance: boolean; offersDoorToDoor: boolean; arabicEnabled: boolean };
}

let settingsCache: { at: number; value: PublicSettings } | null = null;

/** Public settings with a 30-second in-process cache (the API also caches in Redis). */
export async function publicSettings(): Promise<PublicSettings | null> {
  if (settingsCache && Date.now() - settingsCache.at < 30_000) return settingsCache.value;
  try {
    const { status, body } = await apiGet<PublicSettings>("/settings", { timeoutMs: 3000 });
    if (status !== 200) return settingsCache?.value ?? null;
    settingsCache = { at: Date.now(), value: body };
    return body;
  } catch {
    return settingsCache?.value ?? null;
  }
}

/** Published FAQs for a category (T1.04). Empty list if the API is unavailable. */
/** Published client success stories (STORY-01); an empty list if the API is down. */
export const storiesApi = {
  async list(): Promise<PublicStory[]> {
    try {
      const { body } = await apiGet<{ items: PublicStory[] }>("/success-stories", { timeoutMs: 3000 });
      return body.items ?? [];
    } catch {
      return [];
    }
  },
  async get(slug: string): Promise<PublicStory | null> {
    const { status, body } = await apiGet<PublicStory>(`/success-stories/${encodeURIComponent(slug)}`);
    return status === 200 ? body : null;
  },
};

export async function faqsFor(category: FaqCategory, country?: Country | null): Promise<PublicFaq[]> {
  try {
    const qs = new URLSearchParams({ category, ...(country ? { country } : {}) });
    const { body } = await apiGet<{ items: PublicFaq[] }>(`/faqs?${qs}`);
    return body.items ?? [];
  } catch {
    return [];
  }
}

/**
 * CMS content for a service or page (T1.01). Returns null if missing or the API is unavailable,
 * so pages fall back to the copy in en.json. HTML fields are sanitised by the API on save.
 */
export async function cmsContent<T>(kind: "services" | "pages", key: string): Promise<T | null> {
  try {
    const { status, body } = await apiGet<{ content: T }>(`/${kind}/${encodeURIComponent(key)}`, { timeoutMs: 3000 });
    return status === 200 ? body.content : null;
  } catch {
    return null;
  }
}
