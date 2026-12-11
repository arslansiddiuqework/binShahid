import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Country } from "@binshahid/shared/enums";
import type { PortalCustomer, PortalSession, PublicProduct } from "@binshahid/shared/schemas";
import { useRootData } from "./root-data";

/**
 * Customer session in the browser (CUST-03). The session lives in an httpOnly cookie on the API, so this
 * only holds what the API says about the visitor. A hint in localStorage keeps ordinary visitors from
 * making a session request on every page; it grants nothing.
 */
const HINT = "bst_signed_in";
const readHint = () => {
  try {
    return localStorage.getItem(HINT) === "1";
  } catch {
    return false;
  }
};
const writeHint = (on: boolean) => {
  try {
    if (on) localStorage.setItem(HINT, "1");
    else localStorage.removeItem(HINT);
  } catch {
    /* storage blocked: the visitor just sees "Log in" until the next account page */
  }
};

/** A failed account request; `key` is an i18n key. */
export class PortalError extends Error {
  constructor(
    public readonly key: string,
    public readonly code = "",
  ) {
    super(key);
  }
}

const ERROR_KEYS: Record<string, string> = { email_not_verified: "account.errors.notVerified", rate_limited: "errors.rateLimited", validation_error: "errors.invalid", bad_request: "account.errors.link" };

export async function portalFetch<T>(apiUrl: string, path: string, opts: { method?: "POST" | "PATCH"; json?: unknown; body?: FormData } = {}): Promise<T> {
  let res: Response;
  try {
    const headers: Record<string, string> = {};
    if (opts.method) {
      const csrf = await fetch(`${apiUrl}/v1/portal/auth/csrf`, { credentials: "include" });
      headers["x-csrf-token"] = ((await csrf.json()) as { csrfToken: string }).csrfToken;
    }
    if (opts.json !== undefined) headers["Content-Type"] = "application/json";
    res = await fetch(`${apiUrl}/v1/portal${path}`, { method: opts.method ?? "GET", credentials: "include", headers, body: opts.body ?? (opts.json !== undefined ? JSON.stringify(opts.json) : undefined) });
  } catch {
    throw new PortalError("errors.network");
  }
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;
  const code = ((await res.json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code ?? "";
  if (res.status === 401) throw new PortalError(path === "/auth/login" ? "account.errors.credentials" : "account.errors.signedOut", code);
  throw new PortalError(ERROR_KEYS[code] ?? "account.errors.generic", code);
}

interface CustomerContextValue {
  customer: PortalCustomer | null;
  /** False until we know whether someone is signed in. */
  ready: boolean;
  session: PortalSession | null;
  refresh: () => Promise<PortalSession | null>;
  setCustomer: (c: PortalCustomer | null) => void;
  logout: () => Promise<void>;
}

const Ctx = createContext<CustomerContextValue>({ customer: null, ready: false, session: null, refresh: async () => null, setCustomer: () => {}, logout: async () => {} });

export function CustomerProvider({ children }: { children: ReactNode }) {
  const { apiUrl } = useRootData().config;
  const [session, setSession] = useState<PortalSession | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const s = await portalFetch<PortalSession>(apiUrl, "/auth/me");
      setSession(s);
      writeHint(s.customer !== null);
      return s;
    } catch {
      return null;
    } finally {
      setReady(true);
    }
  }, [apiUrl]);

  const setCustomer = useCallback((customer: PortalCustomer | null) => {
    setSession((s) => ({ googleEnabled: s?.googleEnabled ?? false, googlePending: null, customer }));
    writeHint(customer !== null);
    setReady(true);
  }, []);

  const logout = useCallback(async () => {
    await portalFetch(apiUrl, "/auth/logout", { method: "POST" });
    setCustomer(null);
  }, [apiUrl, setCustomer]);

  useEffect(() => {
    if (readHint()) void refresh();
    else setReady(true);
  }, [refresh]);

  const value = useMemo(() => ({ customer: session?.customer ?? null, ready, session, refresh, setCustomer, logout }), [session, ready, refresh, setCustomer, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCustomer = () => useContext(Ctx);

/** Adds the signed-in customer's indicative prices to products rendered without them (CAT-02). */
export function usePricedProducts(products: PublicProduct[], country: Country | null): PublicProduct[] {
  const { apiUrl } = useRootData().config;
  const { customer } = useCustomer();
  const [priced, setPriced] = useState<{ country: Country; tiers: Map<string, PublicProduct["priceTiers"]> } | null>(null);
  const id = customer?.id;

  useEffect(() => {
    setPriced(null);
    if (!id || !country) return;
    let current = true;
    portalFetch<{ items: PublicProduct[] }>(apiUrl, `/catalogue/products?country=${country}`)
      .then((r) => current && setPriced({ country, tiers: new Map(r.items.map((p) => [p.id, p.priceTiers])) }))
      .catch(() => {}); // prices stay hidden; the product can still be quoted
    return () => {
      current = false;
    };
  }, [apiUrl, id, country]);

  return useMemo(() => (priced && priced.country === country ? products.map((p) => ({ ...p, priceTiers: priced.tiers.get(p.id) ?? [] })) : products), [products, priced, country]);
}

/** Only same-site paths may be used as "go back to" targets after login. */
export function safeNext(next: string | null): string | null {
  return next && /^\/(?![/\\])[^\s\\]*$/.test(next) ? next : null;
}
