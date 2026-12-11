import { useEffect, useState } from "react";
import { isRouteErrorResponse, Link, Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import type { Route } from "./+types/root";
import i18n, { DEFAULT_LANG, DIRECTION } from "./i18n";
import "./app.css";
import { SiteFooter } from "~/components/layout/site-footer";
import { SiteHeader } from "~/components/layout/site-header";
import { ChatWidget } from "~/components/widgets/chat-widget";
import { CONSENT_COOKIE, CookieBanner } from "~/components/widgets/cookie-banner";
import { Button } from "~/components/ui/button";
import { BasketProvider } from "~/lib/basket";
import { CustomerProvider } from "~/lib/customer";
import { getPublicConfig } from "~/lib/config.server";
import { getCountry } from "~/lib/country.server";
import type { RootData } from "~/lib/root-data";
import { PATHS } from "~/lib/site";
import { disableAnalytics, enableAnalytics, pageView, track } from "~/lib/analytics";

export const links: Route.LinksFunction = () => [
  // Client icon files (brand guide): SVG for modern browsers, PNG fallback, Apple touch icon.
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "icon", href: "/favicon-32.png", type: "image/png", sizes: "32x32" },
  { rel: "apple-touch-icon", href: "/favicon-180.png", sizes: "180x180" },
];

function readConsent(cookieHeader: string | null): RootData["cookieConsent"] {
  const match = cookieHeader?.match(new RegExp(`(?:^|;\\s*)${CONSENT_COOKIE}=(all|essential)`));
  return (match?.[1] as "all" | "essential" | undefined) ?? null;
}

export async function loader({ request }: Route.LoaderArgs): Promise<RootData> {
  return {
    country: await getCountry(request),
    config: await getPublicConfig(),
    cookieConsent: readConsent(request.headers.get("Cookie")),
  };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const lang = i18n.language || DEFAULT_LANG;
  return (
    <html lang={lang} dir={DIRECTION[lang] ?? "ltr"}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0b2545" />
        <Meta />
        <Links />
      </head>
      <body className="min-h-screen">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const [consent, setConsent] = useState(loaderData.cookieConsent);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => setShowBanner(consent === null), [consent]);

  // TECH-02: GA4 loads only after "Accept all"; withdrawing consent stops it and clears its cookies.
  const location = useLocation();
  const ga4Id = loaderData.config.ga4Id;
  useEffect(() => {
    if (consent === "all" && ga4Id) enableAnalytics(ga4Id);
    else disableAnalytics();
  }, [consent, ga4Id]);
  useEffect(() => {
    if (consent === "all") pageView(location.pathname, document.title);
  }, [consent, location.pathname]);

  // WhatsApp clicks from anywhere on the site (header, footer, pages, chat).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='https://wa.me/']");
      if (a) track({ name: "contact_whatsapp", params: { location: window.location.pathname } });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <CustomerProvider>
    <BasketProvider country={loaderData.country}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-ink-900 focus:px-4 focus:py-2 focus:text-white"
      >
        {t("nav.skip")}
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Outlet />
      </main>
      <SiteFooter onCookieSettings={() => setShowBanner(true)} />
      <ChatWidget />
      {showBanner && (
        <CookieBanner
          onDone={(value) => {
            setConsent(value);
            setShowBanner(false);
          }}
        />
      )}
    </BasketProvider>
    </CustomerProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { t } = useTranslation();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  // 503: the API is briefly unreachable (lib/api.server.ts) — say so plainly, no "something went wrong".
  const unavailable = isRouteErrorResponse(error) && error.status === 503;
  let stack: string | undefined;
  if (import.meta.env.DEV && error instanceof Error) stack = error.stack;

  return (
    <main className="relative flex min-h-screen items-center overflow-hidden bg-ink-900 text-white">
      <title>{notFound ? t("notFound.metaTitle") : unavailable ? t("error.unavailableTitle") : t("error.title")}</title>
      <div className="pattern-stars absolute inset-0" aria-hidden="true" />
      <div className="container-page relative flex flex-col items-start gap-5 py-24">
        <p className="font-display text-7xl font-extrabold text-saffron-500">{notFound ? "404" : unavailable ? "503" : "500"}</p>
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">{notFound ? t("notFound.title") : unavailable ? t("error.unavailableTitle") : t("error.title")}</h1>
        <p className="max-w-lg text-ink-200">{notFound ? t("notFound.body") : unavailable ? t("error.unavailableBody") : t("error.body")}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/">{t("common.backHome")}</Link>
          </Button>
          <Button asChild variant="ghostLight">
            <Link to={PATHS.contact}>{t("nav.contact")}</Link>
          </Button>
        </div>
        {stack && (
          <pre className="mt-6 w-full overflow-x-auto rounded-xl bg-black/40 p-4 text-xs">
            <code>{stack}</code>
          </pre>
        )}
      </div>
    </main>
  );
}
