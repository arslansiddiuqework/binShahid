import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { ClipboardList, Menu, MessageCircle } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Sheet } from "~/components/ui/sheet";
import { cn } from "~/lib/cn";
import { useBasket } from "~/lib/basket";
import { NAV_ITEMS, PATHS } from "~/lib/site";
import { useRootData } from "~/lib/root-data";
import { whatsappHref } from "~/lib/whatsapp";
import { CountrySelector } from "./country-selector";
import { Logo } from "./logo";

function BasketLink() {
  const { t } = useTranslation();
  const { count, ready } = useBasket();
  return (
    <Link
      to={PATHS.rfq}
      className="relative inline-flex size-10 items-center justify-center rounded-full border border-sand-300 bg-white text-ink-900 transition hover:border-ink-300"
      aria-label={t("header.basketCount", { count })}
      title={t("header.basket")}
    >
      <ClipboardList className="size-[18px]" aria-hidden="true" />
      {ready && count > 0 && (
        <span className="absolute -end-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-saffron-500 px-1 text-[11px] font-bold text-ink-900 ring-2 ring-white">
          {count}
        </span>
      )}
    </Link>
  );
}

export function SiteHeader() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const wa = whatsappHref(config.whatsappNumber);
  const waExternal = config.whatsappNumber.length > 0;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-white/90 backdrop-blur-xl transition-shadow",
        scrolled ? "border-sand-200 shadow-[0_6px_24px_-16px_rgb(11_31_58/0.35)]" : "border-transparent",
      )}
    >
      <div className="container-page flex h-[72px] items-center gap-3">
        <Logo />
        <div className="ms-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <CountrySelector />
          </div>
          <BasketLink />
          <a
            href={wa}
            {...(waExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="hidden size-10 items-center justify-center rounded-full bg-[#1f9d55] text-white transition hover:bg-[#188a49] md:inline-flex"
            aria-label={t("header.whatsapp")}
            title={t("header.whatsapp")}
          >
            <MessageCircle className="size-[18px]" aria-hidden="true" />
          </a>
          <Button asChild size="md" className="hidden lg:inline-flex">
            <Link to={PATHS.contact}>{t("header.requestQuote")}</Link>
          </Button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="inline-flex size-10 items-center justify-center rounded-full bg-ink-900 text-white xl:hidden"
            aria-label={t("nav.openMenu")}
            aria-expanded={menuOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop navigation: all 11 labels exactly as PAGE-06. */}
      <nav aria-label={t("nav.main")} className="hidden border-t border-sand-200 bg-ink-900 xl:block">
        <ul className="container-page flex items-stretch justify-between">
          {NAV_ITEMS.map((item) => (
            <li key={item.key} className="flex">
              <NavLink
                to={item.to}
                end={item.to === "/"}
                prefetch="intent"
                className={({ isActive }) =>
                  cn(
                    "relative flex max-w-[9.5rem] items-center px-2 py-3 text-center text-[13px] font-medium leading-tight text-ink-200 transition hover:text-white",
                    "after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:origin-center after:scale-x-0 after:rounded-full after:bg-saffron-500 after:transition-transform hover:after:scale-x-100",
                    isActive && "text-white after:scale-x-100",
                  )
                }
              >
                {t(`nav.${item.key}`)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen} title={t("nav.main")} closeLabel={t("nav.closeMenu")}>
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 pb-6 pt-3">
          <div className="sm:hidden">
            <CountrySelector />
          </div>
          <nav aria-label={t("nav.main")}>
            <ul className="flex flex-col">
              {NAV_ITEMS.filter((i) => !i.service).slice(0, 2).map((item) => (
                <MobileItem key={item.key} to={item.to} label={t(`nav.${item.key}`)} />
              ))}
              <li className="mt-3 px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted">
                {t("nav.services")}
              </li>
              {NAV_ITEMS.filter((i) => i.service).map((item) => (
                <MobileItem key={item.key} to={item.to} label={t(`nav.${item.key}`)} />
              ))}
              <li className="mt-3" />
              {NAV_ITEMS.filter((i) => i.key === "contact").map((item) => (
                <MobileItem key={item.key} to={item.to} label={t(`nav.${item.key}`)} />
              ))}
            </ul>
          </nav>
          <div className="mt-auto flex flex-col gap-2">
            <Button asChild variant="whatsapp">
              <a href={wa} {...(waExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                <MessageCircle aria-hidden="true" /> {t("header.whatsapp")}
              </a>
            </Button>
            <Button asChild>
              <Link to={PATHS.contact}>{t("header.requestQuote")}</Link>
            </Button>
          </div>
        </div>
      </Sheet>
    </header>
  );
}

function MobileItem({ to, label }: { to: string; label: string }) {
  return (
    <li>
      <NavLink
        to={to}
        end={to === "/"}
        className={({ isActive }) =>
          cn(
            "flex items-center rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink-900 transition hover:bg-sand-100",
            isActive && "bg-saffron-50 text-saffron-700",
          )
        }
      >
        {label}
      </NavLink>
    </li>
  );
}
