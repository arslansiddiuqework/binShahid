import { GA4_ID_PATTERN } from "@binshahid/shared/schemas";

/**
 * Consent-aware Google Analytics 4 (TECH-02, SEC-05). Nothing loads, and no cookie is set, until the
 * visitor accepts analytics cookies ("all") and a GA4 ID is configured in admin settings.
 * Events never carry personal data: no names, emails, phone numbers, references or free text.
 */

type Gtag = (...args: unknown[]) => void;
export interface AnalyticsHost {
  dataLayer?: unknown[];
  gtag?: Gtag;
  document: {
    head: { appendChild(node: unknown): unknown };
    createElement(tag: "script"): { async: boolean; src: string; dataset: Record<string, string> };
    cookie: string;
    location?: { hostname: string };
  };
}

let state: { id: string; host: AnalyticsHost; enabled: boolean; lastPage?: string } | null = null;

const defaultHost = (): AnalyticsHost | null => (typeof window === "undefined" ? null : (window as unknown as AnalyticsHost));

/** Load GA4 once, after consent. Ads signals stay denied; only analytics storage is granted. */
export function enableAnalytics(id: string, host: AnalyticsHost | null = defaultHost()): boolean {
  if (!host || !GA4_ID_PATTERN.test(id)) return false;
  if (state?.id === id) {
    if (!state.enabled) {
      state.enabled = true;
      host.gtag?.("consent", "update", { analytics_storage: "granted" });
    }
    return true;
  }
  host.dataLayer = host.dataLayer ?? [];
  // gtag expects the `arguments` object itself, not an array.
  host.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    host.dataLayer?.push(arguments);
  };
  host.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  host.gtag("js", new Date());
  // Page views are sent on route changes (pageView) so client-side navigation is counted once.
  host.gtag("config", id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = host.document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  script.dataset.analytics = "ga4";
  host.document.head.appendChild(script);
  state = { id, host, enabled: true };
  return true;
}

/** Consent withdrawn: stop sending, tell gtag, and remove GA cookies. */
export function disableAnalytics(host: AnalyticsHost | null = state?.host ?? defaultHost()): void {
  // Nothing to undo if analytics never started on this page (consent is checked on every load).
  if (!host || !state) return;
  if (state) {
    state.enabled = false;
    state.lastPage = undefined;
  }
  host.gtag?.("consent", "update", { analytics_storage: "denied" });
  const domain = host.document.location?.hostname;
  for (const name of host.document.cookie.split(";").map((c) => c.split("=")[0]?.trim() ?? "")) {
    if (name === "_ga" || name.startsWith("_ga_")) {
      host.document.cookie = `${name}=; Max-Age=0; Path=/`;
      if (domain) host.document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.${domain.replace(/^www\./, "")}`;
    }
  }
}

export function isAnalyticsEnabled(): boolean {
  return Boolean(state?.enabled);
}

export function pageView(path: string, title: string): void {
  // Skip a repeat of the same page (React re-running effects, consent toggled on the same page).
  if (!state?.enabled || state.lastPage === path) return;
  state.lastPage = path;
  state.host.gtag?.("event", "page_view", { page_path: path, page_title: title });
}

/** Allowed events and their (non-personal) parameters. */
export type AnalyticsEvent =
  | { name: "generate_lead"; params: { form_type: string; country?: string; supply_model?: string; line_count?: number } }
  | { name: "rfq_add_product"; params: { sku: string; country: string } }
  | { name: "contact_whatsapp"; params: { location: string } }
  | { name: "chat_open"; params: { location: string } }
  | { name: "chat_message"; params: { message_count: number } };

export function track(event: AnalyticsEvent): void {
  if (!state?.enabled) return;
  state.host.gtag?.("event", event.name, event.params);
}

/** For tests only. */
export function resetAnalyticsForTests(): void {
  state = null;
}
