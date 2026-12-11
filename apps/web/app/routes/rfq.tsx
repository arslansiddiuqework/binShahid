import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, ClipboardList, Trash2 } from "lucide-react";
import { formatMoney } from "@binshahid/shared/money";
import type { Route } from "./+types/rfq";
import i18n from "~/i18n";
import { ProductImage } from "~/components/art/product-image";
import { CatalogueUnavailable, CountryGate } from "~/components/sections/catalogue-bits";
import { Disclaimer, PageHero, Section } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { useBasket } from "~/lib/basket";
import { resolveLines, type ResolvedLine } from "~/lib/rfq-lines";
import { cn } from "~/lib/cn";
import { loadRfqData } from "~/lib/rfq.server";
import { pageMeta, rootSite } from "~/lib/seo";
import { usePricedProducts } from "~/lib/customer";
import { PATHS } from "~/lib/site";

export function loader({ request }: Route.LoaderArgs) {
  return loadRfqData(request);
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("rfq.metaTitle"), path: PATHS.rfq, site: rootSite(matches), noindex: true });
}

export default function RfqBasket({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { country } = loaderData;
  const products = usePricedProducts(loaderData.products, country);
  const basket = useBasket();
  const navigate = useNavigate();
  const resolved = resolveLines(basket.lines, products);
  const hasErrors = resolved.some((r) => r.error);
  const currency = products[0]?.currency;
  const subtotal = resolved.reduce((sum, r) => sum + (r.totalMinor ?? 0), 0);
  const unpriced = resolved.some((r) => r.product && r.unitPriceMinor === null);
  // Visitors never get prices (CAT-02); the total appears only when at least one line is priced.
  const priced = resolved.some((r) => r.unitPriceMinor !== null);

  return (
    <>
      <PageHero crumbs={[{ label: t("nav.home"), to: "/" }, { label: t("nav.wholesale"), to: PATHS.wholesale }, { label: t("rfq.title") }]} eyebrow={t("rfq.eyebrow")} title={t("rfq.title")} intro={t("rfq.intro")} />
      <Section className="!pt-10">
        {!country ? (
          <CountryGate />
        ) : loaderData.unavailable ? (
          <CatalogueUnavailable />
        ) : !basket.ready ? (
          <div className="h-64 animate-pulse rounded-card bg-white" />
        ) : basket.lines.length === 0 ? (
          <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-card border border-sand-200 bg-white p-10 text-center shadow-card">
            <span className="flex size-16 items-center justify-center rounded-full bg-saffron-50 text-saffron-700">
              <ClipboardList className="size-8" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-bold">{t("rfq.empty")}</h2>
            <p className="text-muted-foreground">{t("rfq.emptyBody")}</p>
            <Button asChild>
              <Link to={PATHS.wholesale}>{t("common.browseCatalogue")}</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr]">
            <ul className="flex flex-col gap-3">
              {resolved.map((r) => (
                <BasketRow key={r.line.productId} r={r} country={country} />
              ))}
            </ul>
            <aside className="flex flex-col gap-4 lg:sticky lg:top-40 lg:self-start">
              <div className="rounded-card border border-sand-200 bg-white p-6 shadow-card">
                <h2 className="text-lg font-bold">{t("rfq.summary")}</h2>
                <dl className="mt-4 flex flex-col gap-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">{t("rfq.product")}</dt>
                    <dd className="font-semibold">{t("rfq.lines", { count: basket.lines.length })}</dd>
                  </div>
                  {priced && (
                    <div className="flex items-baseline justify-between border-t border-sand-200 pt-3">
                      <dt className="text-muted-foreground">{t("rfq.subtotal")}</dt>
                      <dd className="font-display text-2xl font-extrabold text-ink-900">{currency ? formatMoney(subtotal, currency) : "—"}</dd>
                    </div>
                  )}
                </dl>
                {priced ? unpriced && <p className="mt-2 text-xs text-muted-foreground">{t("rfq.subtotalNote")}</p> : <p className="mt-3 border-t border-sand-200 pt-3 text-xs text-muted-foreground">{t("rfq.pricesInQuotation")}</p>}
                {hasErrors && (
                  <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {t("rfq.fixErrors")}
                  </p>
                )}
                <Button size="lg" className="mt-5 w-full" disabled={hasErrors} onClick={() => navigate(PATHS.rfqSubmit)}>
                  {t("rfq.continue")} <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
                </Button>
                <Button asChild variant="ghost" className="mt-2 w-full">
                  <Link to={PATHS.wholesale}>{t("rfq.keepBrowsing")}</Link>
                </Button>
              </div>
              <Disclaimer>{t("disclaimer.indicativePrice")}</Disclaimer>
            </aside>
          </div>
        )}
      </Section>
    </>
  );
}

function BasketRow({ r, country }: { r: ResolvedLine; country: "AE" | "SA" }) {
  const { t } = useTranslation();
  const basket = useBasket();
  const { product, line } = r;
  const inputId = `qty-${line.productId}`;
  return (
    <li className={cn("flex flex-col gap-4 rounded-card border bg-white p-4 shadow-card sm:flex-row sm:items-center", r.error ? "border-red-200" : "border-sand-200")}>
      {product ? (
        <ProductImage icon={product.category.icon} alt="" className="size-20 shrink-0 rounded-2xl" />
      ) : (
        <div className="size-20 shrink-0 rounded-2xl bg-sand-100" />
      )}
      <div className="flex flex-1 flex-col gap-1">
        {product ? (
          <Link to={`${PATHS.wholesale}/${product.slug}`} className="font-bold text-ink-900 hover:text-saffron-700">
            {product.name}
          </Link>
        ) : (
          <span className="font-bold text-ink-900">{line.sku}</span>
        )}
        <span className="font-mono text-xs text-muted-foreground">{line.sku}</span>
        {product && (
          <span className="text-xs text-muted-foreground">
            {t("catalogue.moq", { moq: product.moq })} ·{" "}
            {r.unitPriceMinor !== null ? t("rfq.perUnit", { price: formatMoney(r.unitPriceMinor, product.currency) }) : t("catalogue.priceOnRequest")}
          </span>
        )}
        {r.error === "unavailable" && <span className="text-xs font-medium text-red-600">{t("rfq.unavailable", { country: t(`country.${country}`) })}</span>}
      </div>
      <div className="flex items-start gap-3 sm:flex-col sm:items-end">
        <div className="flex items-center gap-2">
          <label htmlFor={inputId} className="sr-only">
            {t("rfq.quantity")}
          </label>
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={product?.moq ?? 1}
            value={Number.isNaN(line.qty) ? "" : line.qty}
            disabled={!product}
            onChange={(e) => basket.setQty(line.productId, Number.parseInt(e.target.value, 10))}
            aria-invalid={r.error && r.error !== "unavailable" ? true : undefined}
            aria-describedby={`${inputId}-err`}
            className="h-10 w-24 rounded-xl border border-sand-300 text-center font-semibold text-ink-900 focus:border-saffron-500 focus:outline-none focus:ring-4 focus:ring-saffron-200/60 aria-[invalid=true]:border-red-500"
          />
          <button
            type="button"
            onClick={() => basket.remove(line.productId)}
            className="inline-flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-sand-100 hover:text-red-600"
            aria-label={`${t("common.remove")} ${product?.name ?? line.sku}`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
        {r.error && r.error !== "unavailable" && product && (
          <p id={`${inputId}-err`} role="alert" className="text-xs font-medium text-red-600">
            {t(r.error, { moq: product.moq })}
          </p>
        )}
        {r.totalMinor !== null && product && <p className="font-display text-base font-extrabold text-ink-900">{formatMoney(r.totalMinor, product.currency)}</p>}
      </div>
    </li>
  );
}
