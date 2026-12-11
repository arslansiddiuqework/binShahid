import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { ChevronDown, ClipboardList, CircleUserRound, Menu, MessageCircle } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Sheet } from "~/components/ui/sheet";
import { cn } from "~/lib/cn";
import { useBasket } from "~/lib/basket";
import { useCustomer } from "~/lib/customer";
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
      className="relative inline-flex size-11 items-center justify-center rounded-full border border-sand-300 bg-white text-ink-900 transition hover:border-teal-700"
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

/** "Log in" or the customer's account (CUST-03). */
function AccountLink() {
  const { t } = useTranslation();
  const { customer } = useCustomer();
  const label = customer ? t("account.page.link") : t("account.login.cta");
  return (
    <Link to={customer ? PATHS.account : PATHS.login} aria-label={label} title={label} className="hidden min-h-11 min-w-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-sand-300 bg-white text-sm font-semibold text-ink-900 transition hover:border-teal-700 sm:inline-flex sm:px-3.5 lg:px-0 xl:px-3.5">
      <CircleUserRound className="size-[18px]" aria-hidden="true" /> <span className="lg:hidden xl:inline">{label}</span>
    </Link>
  );
}

export function SiteHeader() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const { customer } = useCustomer();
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
        "sticky top-0 z-40 border-b bg-white transition-shadow",
        scrolled ? "border-sand-200 shadow-[0_6px_24px_-16px_rgb(11_37_69/0.35)]" : "border-sand-200/60",
      )}
    >
      {/* One line on desktop (brand guide): logo · main navigation (services grouped) · market, basket, WhatsApp, quote. */}
      <div className="container-page flex h-[72px] items-center gap-2 sm:gap-3 xl:gap-4">
        <Logo />
        <nav aria-label={t("nav.main")} className="hidden lg:block xl:ms-4">
          <ul className="flex items-center gap-0.5">
            {NAV_ITEMS.filter((i) => !SERVICE_MENU_KEYS.includes(i.key) && i.key !== "contact").map((item) => (
              <li key={item.key}>
                <DesktopLink to={item.to} label={t(`nav.${item.key}`)} />
              </li>
            ))}
            <li>
              <ServicesMenu />
            </li>
            {NAV_ITEMS.filter((i) => i.key === "contact").map((item) => (
              <li key={item.key}>
                <DesktopLink to={item.to} label={t(`nav.${item.key}`)} />
              </li>
            ))}
          </ul>
        </nav>
        <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
          <CountrySelector />
          <BasketLink />
          <AccountLink />
          <a
            href={wa}
            {...(waExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="hidden size-11 items-center justify-center rounded-full border-2 border-teal-700 text-teal-700 transition hover:bg-teal-50 md:inline-flex lg:hidden 2xl:inline-flex"
            aria-label={t("header.whatsapp")}
            title={t("header.whatsapp")}
          >
            <MessageCircle className="size-[18px]" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="inline-flex size-11 items-center justify-center rounded-lg bg-ink-900 text-white lg:hidden"
            aria-label={t("nav.openMenu")}
            aria-expanded={menuOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen} title={t("nav.main")} closeLabel={t("nav.closeMenu")}>
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 pb-6 pt-3">
          <div className="sm:hidden">
            <CountrySelector />
          </div>
          <nav aria-label={t("nav.main")}>
            <ul className="flex flex-col">
              {NAV_ITEMS.filter((i) => !SERVICE_MENU_KEYS.includes(i.key) && i.key !== "contact").map((item) => (
                <MobileItem key={item.key} to={item.to} label={t(`nav.${item.key}`)} />
              ))}
              <li className="mt-3 px-3 pb-1 text-sm font-semibold text-muted-foreground">
                {t("nav.services")}
              </li>
              {NAV_ITEMS.filter((i) => SERVICE_MENU_KEYS.includes(i.key)).map((item) => (
                <MobileItem key={item.key} to={item.to} label={t(`nav.${item.key}`)} soon={COMING_SOON_KEYS.includes(item.key)} />
              ))}
              <li className="mt-3" />
              {NAV_ITEMS.filter((i) => i.key === "contact").map((item) => (
                <MobileItem key={item.key} to={item.to} label={t(`nav.${item.key}`)} />
              ))}
            </ul>
          </nav>
          <div className="mt-auto flex flex-col gap-2">
            <Button asChild variant="outline">
              <Link to={customer ? PATHS.account : PATHS.login}>
                <CircleUserRound aria-hidden="true" /> {customer ? t("account.page.link") : t("account.login.orSignup")}
              </Link>
            </Button>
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

function MobileItem({ to, label, soon }: { to: string; label: string; soon?: boolean }) {
  const { t } = useTranslation();
  return (
    <li className="flex items-center gap-2">
      <NavLink
        to={to}
        end={to === "/"}
        className={({ isActive }) =>
          cn(
            "flex min-h-11 flex-1 items-center rounded-lg px-3 py-2.5 text-[15px] font-medium text-ink-900 transition hover:bg-sand-100",
            isActive && "bg-teal-50 text-teal-700",
          )
        }
      >
        {label}
      </NavLink>
      {soon && <ComingSoonBadge label={t("common.comingSoon")} />}
    </li>
  );
}

/** Service pages grouped under "Services" on desktop (brand guide); the 3PL page is "Coming Soon" in Phase 1 (PAGE-09). */
const SERVICE_MENU_KEYS: readonly string[] = ["china", "threePl", "va"];
const COMING_SOON_KEYS: readonly string[] = ["threePl"];

function ComingSoonBadge({ label }: { label: string }) {
  // Outside the link so the link name stays exactly the PAGE-06 label.
  return <span className="shrink-0 rounded-full bg-saffron-100 px-2 py-0.5 text-[11px] font-semibold text-saffron-700">{label}</span>;
}

function DesktopLink({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      prefetch="intent"
      className={({ isActive }) =>
        cn(
          "relative flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 text-[14px] font-medium xl:px-3 xl:text-[15px] text-ink-900 transition hover:text-teal-700",
          isActive && "text-teal-700",
        )
      }
    >
      {label}
    </NavLink>
  );
}

/** Disclosure menu: click or Enter/Space toggles, Escape and outside clicks close, focus stays inside while open. */
function ServicesMenu() {
  const { t } = useTranslation();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const active = NAV_ITEMS.some((i) => SERVICE_MENU_KEYS.includes(i.key) && location.pathname.startsWith(i.to));

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn("flex min-h-11 items-center gap-1 rounded-lg px-2 text-[14px] font-medium text-ink-900 xl:px-3 xl:text-[15px] transition hover:text-teal-700", (open || active) && "text-teal-700")}
      >
        {t("nav.services")}
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      <ul id={id} hidden={!open} className="absolute start-0 top-full z-50 mt-2 w-80 rounded-card border border-sand-200 bg-white p-2 shadow-lift">
        {NAV_ITEMS.filter((i) => SERVICE_MENU_KEYS.includes(i.key)).map((item) => (
          <li key={item.key} className="flex items-center gap-2">
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cn("flex min-h-11 flex-1 items-center rounded-lg px-3 text-[15px] font-medium text-ink-900 transition hover:bg-sand-100", isActive && "bg-teal-50 text-teal-700")
              }
            >
              {t(`nav.${item.key}`)}
            </NavLink>
            {COMING_SOON_KEYS.includes(item.key) && <ComingSoonBadge label={t("common.comingSoon")} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
