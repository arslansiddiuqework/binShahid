import { useEffect, useState } from "react";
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
  return <ProductDetail product={product} crumbs={crumbs} />;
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
      <div className="border-b border-sand-200 bg-white">
        <div className="container-page py-4">
          <Breadcrumbs items={crumbs} tone="dark" />
        </div>
      </div>
      <Section className="!pt-10">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div className="flex flex-col gap-4">
            <ProductImage large icon={product.category.icon} alt={t("product.imageAlt", { name: product.name })} className="aspect-square rounded-[2rem] border border-sand-200" />
            <div className="grid grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <ProductImage key={i} icon={product.category.icon} alt="" className={cn("aspect-square rounded-2xl border", i === 0 ? "border-saffron-500 ring-2 ring-saffron-200" : "border-sand-200 opacity-70")} />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{product.category.name}</Badge>
              <StockBadge status={product.stockStatus} />
              {product.fbaEligible && <Badge tone="navy">{t("catalogue.fba")}</Badge>}
              {product.fbnEligible && <Badge tone="saffron">{t("catalogue.fbn")}</Badge>}
            </div>
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{product.name}</h1>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Spec label={t("product.sku")} value={<span className="font-mono">{product.sku}</span>} />
              <Spec label={t("product.moq")} value={t("product.moqUnits", { moq: product.moq })} />
              <Spec label={t("product.availability")} value={t(`catalogue.stock.${product.stockStatus}`)} />
            </dl>

            {/* Price tiers for logged-in customers (CAT-05); visitors get Quote / WhatsApp / assistant (CAT-02) */}
            <div className="overflow-hidden rounded-card border border-sand-200 bg-white shadow-card">
              <div className="flex items-center justify-between bg-ink-900 px-5 py-3">
                <h2 className="text-sm font-bold text-white">{t(product.priceTiers.length > 0 ? "product.tiersTitle" : "priceGate.heading")}</h2>
                <span className="text-xs text-ink-200">{product.currency}</span>
              </div>
              {product.priceTiers.length > 0 ? (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-sand-200 text-xs text-muted-foreground">
                      <th scope="col" className="px-5 py-2.5 text-start font-medium">{t("product.tierQty")}</th>
                      <th scope="col" className="px-5 py-2.5 text-end font-medium">{t("product.tierPrice")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {product.priceTiers.map((tr) => (
                      <tr key={tr.minQty} className={cn("border-b border-sand-100 last:border-0", tier?.minQty === tr.minQty && "bg-saffron-50")}>
                        <td className="px-5 py-3 font-medium text-ink-900">{t("product.tierFrom", { qty: tr.minQty.toLocaleString("en-US") })}</td>
                        <td className="px-5 py-3 text-end font-display font-bold text-ink-900">{formatMoney(tr.unitPriceMinor, product.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <PriceGate productName={product.name} />
              )}
            </div>

            {/* Quantity + basket (CAT-03, CAT-04) */}
            <div className="flex flex-col gap-4 rounded-card border border-sand-200 bg-sand-100/60 p-5">
              <label htmlFor="qty" className="text-sm font-semibold text-ink-900">
                {t("product.quantity")}
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-xl border border-sand-300 bg-white">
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
                    className="h-11 w-24 border-x border-sand-300 text-center text-[15px] font-semibold text-ink-900 focus:outline-none"
                  />
                  <button type="button" className="flex size-11 items-center justify-center text-ink-900 hover:bg-sand-100" onClick={() => setQty((q) => (Number.isNaN(q) ? product.moq : q + product.moq))} aria-label={t("product.increase")}>
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <Button size="lg" onClick={add} className="flex-1 sm:flex-none">
                  <ClipboardPlus aria-hidden="true" /> {existing ? t("product.updateBasket") : t("product.addToBasket")}
                </Button>
              </div>
              <p id="qty-msg" className={cn("text-xs", touched && error ? "font-medium text-red-600" : "text-muted-foreground")} role={touched && error ? "alert" : undefined}>
                {touched && error ? t(error, { moq: product.moq }) : tier ? t("product.unitPriceAtQty", { price: formatMoney(tier.unitPriceMinor, product.currency) }) : t("product.moqUnits", { moq: product.moq })}
              </p>
              {estimate !== null && (
                <p className="flex items-baseline justify-between border-t border-sand-300 pt-3 text-sm">
                  <span className="text-muted-foreground">{t("product.estimate")}</span>
                  <span className="font-display text-xl font-extrabold text-ink-900">{formatMoney(estimate, product.currency)}</span>
                </p>
              )}
              {added && (
                <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-teal-50 px-3.5 py-2.5 text-sm text-teal-700">
                  <span className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="size-4" aria-hidden="true" /> {t("product.added")}
                  </span>
                  <Link to={PATHS.rfq} className="font-semibold underline underline-offset-2 hover:no-underline">
                    {t("product.viewBasket")}
                  </Link>
                </div>
              )}
            </div>
            <Disclaimer>{t("disclaimer.indicativePrice")}</Disclaimer>
            {(product.fbaEligible || product.fbnEligible) && <Disclaimer>{t("disclaimer.marketplace")}</Disclaimer>}

            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">{t("product.description")}</h2>
              <p className="text-body">{product.description}</p>
              <h2 className="mt-2 text-lg font-bold">{t("product.specifications")}</h2>
              <dl className="divide-y divide-sand-200 rounded-card border border-sand-200 bg-white">
                {product.specifications.map((s) => (
                  <div key={s.key} className="grid grid-cols-[9rem_1fr] gap-3 px-4 py-3 text-sm">
                    <dt className="text-muted-foreground">{s.key}</dt>
                    <dd className="text-ink-900">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <Link to={PATHS.wholesale} className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-saffron-700 hover:underline">
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /> {t("product.back")}
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}

function Spec({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-sand-200 bg-white px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

/** Trim to a meta-description length at a word boundary. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length)}…`;
}
