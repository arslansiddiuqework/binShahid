import { useEffect, useMemo, useState } from "react";
import { data, Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, CheckCircle2, ClipboardPlus, Minus, Plus } from "lucide-react";
import { formatMoney, multiplyMinor, tierForQty } from "@binshahid/shared/money";
import { moqError } from "@binshahid/shared/schemas";
import type { Route } from "./+types/product";
import i18n from "~/i18n";
import { ProductImage } from "~/components/art/product-image";
import { CountryGate, PriceGate, StockBadge } from "~/components/sections/catalogue-bits";
import { Breadcrumbs, Disclaimer, Section } from "~/components/sections/sections";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { useBasket } from "~/lib/basket";
import { track } from "~/lib/analytics";
import { usePricedProducts } from "~/lib/customer";
import { catalogueApi } from "~/lib/api.server";
import { getCountry } from "~/lib/country.server";
import { cn } from "~/lib/cn";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export async function loader({ request, params }: Route.LoaderArgs) {
  const country = await getCountry(request);
  // Without a market we still need to know the product exists (and its name) for the gate page.
  const result = await catalogueApi.product(params.slug, country ?? "AE");
  if (!result.exists) throw data("Not found", { status: 404 });
  const name = result.product?.name ?? result.name ?? params.slug;
  if (!country) return { country: null, product: null, name, slug: params.slug };
  return { country, product: result.product, name, slug: params.slug };
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  if (!loaderData) return [{ title: i18n.t("notFound.metaTitle") }];
  const product = loaderData.product;
  return pageMeta({
    title: `${loaderData.name} | BinShahid Nexus`,
    description: product ? clip(`${product.name}. ${product.description}`, 160) : i18n.t("catalogue.metaDescription"),
    path: `${PATHS.wholesale}/${loaderData.slug}`,
    site: rootSite(matches),
    image: "wholesale",
    breadcrumbs: [{ name: i18n.t("nav.wholesale"), path: PATHS.wholesale }, { name: loaderData.name }],
    jsonLd: product
      ? [{ "@context": "https://schema.org", "@type": "Product", name: product.name, sku: product.sku, category: product.category.name, description: product.description }]
      : [],
  });
}

export default function ProductPage({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { product, country, name } = loaderData;
  const crumbs = [{ label: t("nav.home"), to: "/" }, { label: t("nav.wholesale"), to: PATHS.wholesale }, { label: name }];

  if (!country) {
    return (
      <Section>
        <div className="mb-8">
          <Breadcrumbs items={crumbs} tone="dark" />
        </div>
        <CountryGate />
      </Section>
    );
  }
  if (!product) {
    return (
      <Section>
        <Breadcrumbs items={crumbs} tone="dark" />
        <div className="mx-auto mt-10 max-w-xl rounded-card border border-sand-200 bg-white p-10 text-center shadow-card">
          <h1 className="text-2xl font-bold">{name}</h1>
          <p className="mt-3 text-muted-foreground">{t("rfq.unavailable", { country: t(`country.${country}`) })}</p>
          <Button asChild variant="navy" className="mt-6">
            <Link to={PATHS.wholesale}>{t("product.back")}</Link>
          </Button>
        </div>
      </Section>
    );
  }
  return <PricedProduct product={product} crumbs={crumbs} />;
}

/** Adds the signed-in customer's indicative prices (CAT-02). */
function PricedProduct({ product, crumbs }: { product: NonNullable<Route.ComponentProps["loaderData"]["product"]>; crumbs: { label: string; to?: string }[] }) {
  const list = useMemo(() => [product], [product]);
  const [priced] = usePricedProducts(list, product.country);
  return <ProductDetail product={priced ?? product} crumbs={crumbs} />;
}

function ProductDetail({ product, crumbs }: { product: NonNullable<Route.ComponentProps["loaderData"]["product"]>; crumbs: { label: string; to?: string }[] }) {
  const { t } = useTranslation();
  const basket = useBasket();
  const existing = basket.lines.find((l) => l.productId === product.id);
  const [qty, setQty] = useState<number>(existing?.qty ?? product.moq);
  const [touched, setTouched] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (existing) setQty(existing.qty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basket.ready]);

  const error = moqError(qty, product.moq);
  const tier = tierForQty(product.priceTiers, qty);
  const estimate = tier && !error ? multiplyMinor(tier.unitPriceMinor, qty) : null;

  const add = () => {
    setTouched(true);
    if (error) return;
    basket.upsert({ productId: product.id, slug: product.slug, sku: product.sku, qty });
    track({ name: "rfq_add_product", params: { sku: product.sku, country: product.country } });
    setAdded(true);
  };

  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={crumbs} tone="dark" />
      </div>
      <Section className="!pt-6">
        {/* Layout from the client's product page sample (visitor view; price tiers show for logged-in customers). */}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
          <Gallery product={product} />

          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <StockBadge status={product.stockStatus} country={product.country} solid />
              <Badge tone="neutral" className="bg-white text-ink-900">
                {t("product.skuChip", { sku: product.sku })}
              </Badge>
              {product.fbaEligible && <Badge tone="navy">{t("catalogue.fba")}</Badge>}
              {product.fbnEligible && <Badge tone="saffron">{t("catalogue.fbn")}</Badge>}
            </div>
            <h1 className="text-[2rem] font-extrabold leading-[1.15] lg:text-[2.25rem]">{product.name}</h1>
            <p className="text-body">{product.description}</p>

            <div className="flex flex-col gap-5 rounded-card bg-white p-6 shadow-card sm:p-7">
              {product.priceTiers.length > 0 ? (
                <div>
                  <h2 className="sr-only">{t("product.tiersTitle")}</h2>
                  <ul className="grid gap-3 sm:grid-cols-3">
                    {product.priceTiers.map((tr, i) => {
                      const next = product.priceTiers[i + 1];
                      const range = next ? t("product.tierRange", { from: tr.minQty.toLocaleString("en-US"), to: (next.minQty - 1).toLocaleString("en-US") }) : t("product.tierFrom", { qty: tr.minQty.toLocaleString("en-US") });
                      return (
                        <li key={tr.minQty} className={cn("rounded-lg border px-3 py-2.5 text-center", tier?.minQty === tr.minQty ? "border-teal-700 bg-teal-50" : "border-sand-300")}>
                          <span className="block text-xs text-muted-foreground">{range}</span>
                          <span className="block font-bold text-ink-900">{formatMoney(tr.unitPriceMinor, product.currency)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : (
                <PriceGate productName={product.name} moq={product.moq} />
              )}

              {/* Quantity + RFQ basket (CAT-03, CAT-04) */}
              <div className="flex flex-col gap-3 border-t border-sand-200 pt-5">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <label htmlFor="qty" className="font-semibold text-ink-900">
                    {t("product.quantity")}
                  </label>
                  <span className="text-muted-foreground">({t("product.moqLine", { moq: product.moq.toLocaleString("en-US") })})</span>
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center rounded-lg border border-input-border bg-white">
                    <button type="button" className="flex size-11 items-center justify-center text-ink-900 hover:bg-sand-100" onClick={() => setQty((q) => Math.max(1, q - product.moq))} aria-label={t("product.decrease")}>
                      <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <input
                      id="qty"
                      type="number"
                      inputMode="numeric"
                      min={product.moq}
                      step={1}
                      value={Number.isNaN(qty) ? "" : qty}
                      onChange={(e) => {
                        setAdded(false);
                        setQty(Number.parseInt(e.target.value, 10));
                      }}
                      onBlur={() => setTouched(true)}
                      aria-invalid={touched && error ? true : undefined}
                      aria-describedby="qty-msg"
                      className="h-11 w-24 border-x border-input-border text-center text-base font-semibold text-ink-900 focus:outline-2 focus:outline-teal-700"
                    />
                    <button type="button" className="flex size-11 items-center justify-center text-ink-900 hover:bg-sand-100" onClick={() => setQty((q) => (Number.isNaN(q) ? product.moq : q + product.moq))} aria-label={t("product.increase")}>
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <Button size="lg" variant={product.priceTiers.length > 0 ? "primary" : "navy"} onClick={add} className="flex-1">
                    <ClipboardPlus aria-hidden="true" /> {existing ? t("product.updateBasket") : t("product.addToBasket")}
                  </Button>
                </div>
                <p id="qty-msg" className={cn("text-xs", touched && error ? "font-medium text-red-600" : "text-muted-foreground")} role={touched && error ? "alert" : undefined}>
                  {touched && error ? t(error, { moq: product.moq }) : tier ? t("product.unitPriceAtQty", { price: formatMoney(tier.unitPriceMinor, product.currency) }) : t("product.moqUnits", { moq: product.moq })}
                </p>
                {estimate !== null && (
                  <p className="flex items-baseline justify-between border-t border-sand-200 pt-3 text-sm">
                    <span className="text-muted-foreground">{t("product.estimate")}</span>
                    <span className="text-xl font-extrabold text-ink-900">{formatMoney(estimate, product.currency)}</span>
                  </p>
                )}
                {added && (
                  <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-teal-50 px-3.5 py-2.5 text-sm text-teal-700">
                    <span className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="size-4" aria-hidden="true" /> {t("product.added")}
                    </span>
                    <Link to={PATHS.rfq} className="font-semibold underline underline-offset-2 hover:no-underline">
                      {t("product.viewBasket")}
                    </Link>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">{t("disclaimer.indicativePrice")}</p>
              </div>
            </div>
            {(product.fbaEligible || product.fbnEligible) && <Disclaimer>{t("disclaimer.marketplace")}</Disclaimer>}
          </div>
        </div>

        {/* Specifications, full width (sample) */}
        {product.specifications.length > 0 && (
          <div className="mt-8 rounded-card bg-white p-6 shadow-card sm:p-7">
            <h2 className="text-xl font-bold">{t("product.specifications")}</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
              {product.specifications.map((sp) => (
                <div key={sp.key} className="text-sm">
                  <dt className="inline font-bold text-ink-900">{sp.key}: </dt>
                  <dd className="inline text-body">{sp.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <Link to={PATHS.wholesale} className="mt-8 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /> {t("product.back")}
        </Link>
      </Section>
    </>
  );
}

const VIEWS = ["front", "side", "pack", "carton"] as const;

/** Main photo + Front / Side / Pack / Carton thumbnails. Placeholders until product photos are uploaded. */
function Gallery({ product }: { product: NonNullable<Route.ComponentProps["loaderData"]["product"]> }) {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);
  const images = product.images.slice(0, 4);
  const current = images[active];
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-card bg-white shadow-card">
        {current ? (
          <img src={current.url} alt={current.alt} className="aspect-square w-full object-contain" />
        ) : (
          <div className="relative">
            <ProductImage large icon={product.category.icon} alt={t("product.imageAlt", { name: product.name })} className="aspect-square" />
            <p className="absolute inset-x-0 bottom-4 text-center text-sm text-muted-foreground">{t("product.photoPending")}</p>
          </div>
        )}
      </div>
      <ul className="grid grid-cols-4 gap-3">
        {VIEWS.map((v, i) => {
          const img = images[i];
          const selected = img ? active === i : i === 0;
          const inner = img ? <img src={img.url} alt="" className="aspect-square w-full rounded-md object-cover" /> : <span className="text-sm text-ink-900">{t(`product.views.${v}`)}</span>;
          return (
            <li key={v}>
              {img ? (
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={selected}
                  aria-label={t("product.showView", { view: t(`product.views.${v}`) })}
                  className={cn("flex aspect-[4/3] w-full items-center justify-center rounded-card border-2 bg-white p-1", selected ? "border-teal-700" : "border-transparent hover:border-sand-300")}
                >
                  {inner}
                </button>
              ) : (
                <div className={cn("flex aspect-[4/3] w-full items-center justify-center rounded-card border-2 bg-white", selected ? "border-teal-700" : "border-transparent")}>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Trim to a meta-description length at a word boundary. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length)}…`;
}
