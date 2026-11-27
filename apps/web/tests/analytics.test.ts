import { beforeEach, describe, expect, it } from "vitest";
import { disableAnalytics, enableAnalytics, isAnalyticsEnabled, pageView, resetAnalyticsForTests, track, type AnalyticsHost } from "../app/lib/analytics";

function fakeHost() {
  const appended: { src: string }[] = [];
  const host: AnalyticsHost & { appended: typeof appended; cookies: string[] } = {
    appended,
    cookies: [],
    document: {
      head: { appendChild: (n: unknown) => appended.push(n as { src: string }) },
      createElement: () => ({ async: false, src: "", dataset: {} }),
      get cookie() {
        return "_ga=GA1.1.1; _ga_ABC123=GS1; bst_consent=all";
      },
      set cookie(v: string) {
        host.cookies.push(v);
      },
      location: { hostname: "www.binshahidnexus.com" },
    },
  };
  return host;
}
const calls = (h: AnalyticsHost) => (h.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>));

describe("consent-aware analytics (T1.16, TECH-02)", () => {
  beforeEach(() => resetAnalyticsForTests());

  it("does nothing without a valid GA4 ID", () => {
    const h = fakeHost();
    expect(enableAnalytics("", h)).toBe(false);
    expect(enableAnalytics("UA-123", h)).toBe(false);
    expect(h.appended).toEqual([]);
    track({ name: "chat_open", params: { location: "widget" } });
    expect(h.dataLayer).toBeUndefined();
  });

  it("loads gtag once with ads signals denied and manual page views", () => {
    const h = fakeHost();
    expect(enableAnalytics("G-ABC123", h)).toBe(true);
    expect(enableAnalytics("G-ABC123", h)).toBe(true);
    expect(h.appended).toHaveLength(1);
    expect(h.appended[0]?.src).toBe("https://www.googletagmanager.com/gtag/js?id=G-ABC123");
    const c = calls(h);
    expect(c[0]).toEqual(["consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }]);
    expect(c[2]).toEqual(["config", "G-ABC123", { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false }]);
    pageView("/3pl", "3PL");
    pageView("/3pl", "3PL");
    track({ name: "generate_lead", params: { form_type: "china", country: "AE" } });
    expect(calls(h).slice(-2)).toEqual([
      ["event", "page_view", { page_path: "/3pl", page_title: "3PL" }],
      ["event", "generate_lead", { form_type: "china", country: "AE" }],
    ]);
  });

  it("stops sending and clears GA cookies when consent is withdrawn", () => {
    const h = fakeHost();
    enableAnalytics("G-ABC123", h);
    disableAnalytics(h);
    expect(isAnalyticsEnabled()).toBe(false);
    const before = calls(h).length;
    track({ name: "chat_open", params: { location: "widget" } });
    expect(calls(h).length).toBe(before);
    expect(calls(h).at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
    expect(h.cookies).toEqual(expect.arrayContaining(["_ga=; Max-Age=0; Path=/", "_ga_ABC123=; Max-Age=0; Path=/; Domain=.binshahidnexus.com"]));
    expect(h.cookies.some((c) => c.startsWith("bst_consent"))).toBe(false);
  });
});
