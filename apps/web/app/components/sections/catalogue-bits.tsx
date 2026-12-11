import { Link, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, Bot, Coins, LockKeyhole, MessageCircle, MessageSquareQuote } from "lucide-react";
import { COUNTRIES, COUNTRY_CURRENCY, type Country, type StockStatus } from "@binshahid/shared/enums";
import { formatMoney } from "@binshahid/shared/money";
import { ProductImage } from "~/components/art/product-image";
import { CountryForm, Flag } from "~/components/layout/country-selector";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { openChat } from "~/lib/chat-events";
import { useRootData } from "~/lib/root-data";
import { whatsappHref } from "~/lib/whatsapp";
import type { PublicProduct } from "~/lib/catalogue";
import { PATHS } from "~/lib/site";
import { Eyebrow } from "./sections";

const STOCK_TONE: Record<StockStatus, "teal" | "amber" | "muted" | "red"> = {
  in_stock: "teal",
  limited: "amber",
  on_request: "muted",
  out_of_stock: "red",
};

export function StockBadge({ status, country, solid }: { status: StockStatus; country?: Country; solid?: boolean }) {
  const { t } = useTranslation();
  const label = t(`catalogue.stock.${status}`);
  return (
    <Badge tone={solid && status === "in_stock" ? "tealSolid" : STOCK_TONE[status]}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {country ? t("catalogue.stockIn", { status: label, country: t(`country.${country}`) }) : label}
    </Badge>
  );
}

export function ProductCard({ product }: { product: PublicProduct }) {
  const { t } = useTranslation();
  const from = product.priceTiers.at(-1);
  return (
    <Link
      to={`${PATHS.wholesale}/${product.slug}`}
      prefetch="intent"
      className="group flex flex-col overflow-hidden rounded-card border border-sand-200 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:border-saffron-200 hover:shadow-lift"
    >
      <div className="relative">
        <ProductImage icon={product.category.icon} alt={t("product.imageAlt", { name: product.name })} className="aspect-[4/3] transition duration-500 group-hover:scale-[1.03]" />
        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          {product.fbaEligible && <Badge tone="navy">{t("catalogue.fba")}</Badge>}
          {product.fbnEligible && <Badge tone="saffron">{t("catalogue.fbn")}</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-muted-foreground">{product.sku}</span>
          <StockBadge status={product.stockStatus} />
        </div>
        <h3 className="text-[15px] font-bold leading-snug text-ink-900 group-hover:text-saffron-700">{product.name}</h3>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-sand-200 pt-3">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">{t("catalogue.moq", { moq: product.moq })}</span>
            <span className="font-display text-base font-extrabold text-ink-900">
              {from ? t("catalogue.fromPrice", { price: formatMoney(from.unitPriceMinor, product.currency) }) : t("catalogue.pricesForCustomers")}
            </span>
          </div>
          <span className="flex size-9 items-center justify-center rounded-full bg-ink-900 text-saffron-400 transition group-hover:bg-saffron-500 group-hover:text-ink-900">
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/**
 * Shown instead of prices to visitors (CAT-02, updated scope §3): prices are for registered, logged-in
 * customers only, so visitors get Get a Quote, WhatsApp and the assistant.
 */
/** Visitor price box (product page sample): prices are for registered customers; quote, WhatsApp or AI assistant instead (CAT-02). */
export function PriceGate({ productName, moq }: { productName: string; moq?: number }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  const { pathname } = useLocation();
  const wa = whatsappHref(config.whatsappNumber, t("priceGate.whatsappMessage", { product: productName }));
  return (
    <div className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <LockKeyhole className="size-5 shrink-0 text-teal-700" aria-hidden="true" /> {t("priceGate.title")}
      </h2>
      {moq !== undefined && <p className="text-body">{t("product.moqLine", { moq: moq.toLocaleString("en-US") })}</p>}
      <p className="text-sm text-muted-foreground">{t("priceGate.body")}</p>
      <p className="text-sm">
        <Link to={`${PATHS.login}?next=${encodeURIComponent(pathname)}`} className="font-semibold text-teal-700 underline underline-offset-2 hover:no-underline">
          {t("priceGate.login")}
        </Link>{" "}
        {t("account.or")}{" "}
        <Link to={PATHS.signup} className="font-semibold text-teal-700 underline underline-offset-2 hover:no-underline">
          {t("account.signup.cta")}
        </Link>
      </p>
      <div className="mt-1 flex flex-wrap gap-2">
        <Button asChild>
          <a href="#qty">
            <MessageSquareQuote aria-hidden="true" /> {t("priceGate.quote")}
          </a>
        </Button>
        <Button asChild variant="outline">
          <a href={wa} {...(config.whatsappNumber ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            <MessageCircle aria-hidden="true" /> {t("priceGate.whatsapp")}
          </a>
        </Button>
        <Button variant="navy" onClick={openChat}>
          <Bot aria-hidden="true" /> {t("priceGate.assistant")}
        </Button>
      </div>
    </div>
  );
}

/** Market gate shown before browsing (CAT-01). */
export function CountryGate() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-3xl rounded-card border border-sand-200 bg-white p-6 text-center shadow-lift sm:p-10">
      <div className="flex justify-center">
        <Eyebrow>{t("country.gateEyebrow")}</Eyebrow>
      </div>
      <h2 className="mt-3 text-3xl font-extrabold">{t("country.gateTitle")}</h2>
      <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{t("country.gateBody")}</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {COUNTRIES.map((c) => (
          <CountryForm
            key={c}
            country={c}
            className="group flex flex-col items-center gap-3 rounded-card border-2 border-sand-200 bg-sand-50 p-6 transition hover:-translate-y-1 hover:border-saffron-500 hover:bg-saffron-50 hover:shadow-lift disabled:opacity-60"
          >
            <Flag country={c} className="h-9 w-14 rounded-md" />
            <span className="font-display text-lg font-extrabold text-ink-900">{t(`country.${c}_long`)}</span>
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Coins className="size-4" aria-hidden="true" /> {t("country.pickHint", { currency: COUNTRY_CURRENCY[c] })}
            </span>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-white transition group-hover:bg-saffron-500 group-hover:text-ink-900">
              {t("country.pick", { country: t(`country.${c}`) })}
            </span>
          </CountryForm>
        ))}
      </div>
    </div>
  );
}

/** Shown when the catalogue can't be loaded right now (API down); visitors can still enquire. */
export function CatalogueUnavailable() {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex flex-col items-center gap-4 rounded-card border border-sand-200 bg-white p-10 text-center shadow-card">
      <p className="text-lg font-semibold text-ink-900">{t("catalogue.unavailableTitle")}</p>
      <p className="max-w-md text-muted-foreground">{t("catalogue.unavailableBody")}</p>
      <Button asChild>
        <Link to={PATHS.contact}>{t("nav.contact")}</Link>
      </Button>
    </div>
  );
}
