import { Form, Link, useNavigation, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { COUNTRY_CURRENCY, SUPPLY_MODELS, type SupplyModel } from "@binshahid/shared/enums";
import { CATALOGUE_CATEGORIES } from "@binshahid/shared/schemas";
import type { Route } from "./+types/catalogue";
import i18n from "~/i18n";
import { Flag } from "~/components/layout/country-selector";
import { CatalogueUnavailable, CountryGate, ProductCard } from "~/components/sections/catalogue-bits";
import { CtaBand, Disclaimer, FaqSection, PageHero, Section } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/field";
import { catalogueApi, faqsFor, isApiUnavailable } from "~/lib/api.server";
import { getCountry } from "~/lib/country.server";
import { cn } from "~/lib/cn";
import { pageMeta, rootSite } from "~/lib/seo";
import { usePricedProducts } from "~/lib/customer";
import { PATHS } from "~/lib/site";
import { CategoryGrid, SupplyModelCompare } from "~/components/sections/extras";

/** Amazon FBA and Noon FBN are supply options of wholesale products (ADR-016): a filter, not separate pages. */
type Marketplace = Exclude<SupplyModel, "wholesale">;
const MARKETPLACE_MODELS = SUPPLY_MODELS.filter((m): m is Marketplace => m !== "wholesale");

export async function loader({ request }: Route.LoaderArgs) {
  const country = await getCountry(request);
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const categoryParam = url.searchParams.get("category");
  const supply = MARKETPLACE_MODELS.find((m) => m === url.searchParams.get("supply")) ?? null;
  const faqsPromise = Promise.all((["wholesale", "moq", "fba_fbn"] as const).map((c) => faqsFor(c, country))).then((r) => r.flat());
  if (!country) return { country: null, products: [], categories: [], category: null, q, supply, faqs: await faqsPromise, total: 0, unavailable: false };
  try {
    // The API validates and allow-lists filters; only known category slugs are kept here.
    const categories = await catalogueApi.categories(country);
    const category = categories.some((c) => c.slug === categoryParam) ? categoryParam : null;
    const all = await catalogueApi.products(country, { category, q });
    const products = supply ? all.filter((p) => (supply === "amazon_fba" ? p.fbaEligible : p.fbnEligible)) : all;
    const total = categories.reduce((sum, c) => sum + (c.count ?? 0), 0);
    return { country, products, categories, category, q, supply, faqs: await faqsPromise, total, unavailable: false };
  } catch (err) {
    // API down: keep the page (hero, how-it-works, contact) and show a notice, not the 503 page.
    if (!isApiUnavailable(err)) throw err;
    return { country, products: [], categories: [], category: null, q, supply, faqs: await faqsPromise, total: 0, unavailable: true };
  }
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  const faqs = loaderData?.faqs ?? [];
  return pageMeta({ title: i18n.t("catalogue.metaTitle"), description: i18n.t("catalogue.metaDescription"), path: PATHS.wholesale, site: rootSite(matches), image: "wholesale", breadcrumbs: [{ name: i18n.t("nav.wholesale") }],
    // FAQ rich results: the same published FAQs that are visible on the page (TECH-01).
    jsonLd: faqs.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) }] : [],
  });
}

export default function Catalogue({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { country, categories, category, q, supply, faqs, total, unavailable } = loaderData;
  const products = usePricedProducts(loaderData.products, country);
  const navigation = useNavigation();
  const [params] = useSearchParams();
  const loading = navigation.state === "loading" && navigation.location?.pathname === PATHS.wholesale;
  const how = t("catalogue.how", { returnObjects: true }) as string[];

  const filterHref = (key: "category" | "supply", value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    const s = next.toString();
    return s ? `?${s}` : PATHS.wholesale;
  };

  return (
    <>
      <PageHero crumbs={[{ label: t("nav.home"), to: "/" }, { label: t("nav.wholesale") }]} eyebrow={t("catalogue.eyebrow")} title={t("catalogue.title")} intro={t("catalogue.intro")}>
        {country && (
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-ink-100">
            <Flag country={country} /> {t("country.current", { country: t(`country.${country}`), currency: COUNTRY_CURRENCY[country] })}
          </p>
        )}
        <ol className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {how.map((s, i) => (
            <li key={s} className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/5 p-3 text-xs text-ink-200">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-saffron-500 font-bold text-ink-900">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </PageHero>

      <Section className="!pt-10">
        <CategoryGrid categories={categories.length ? categories : CATALOGUE_CATEGORIES} active={category} className="mb-10 lg:[&_a]:aspect-[4/3]" />
        {!country ? (
          <CountryGate />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-40 lg:self-start">
              <Form method="get" role="search" className="relative">
                {category && <input type="hidden" name="category" value={category} />}
                {supply && <input type="hidden" name="supply" value={supply} />}
                <label htmlFor="catalogue-q" className="sr-only">
                  {t("catalogue.search")}
                </label>
                <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input id="catalogue-q" name="q" type="search" defaultValue={q} placeholder={t("catalogue.search")} className="ps-10" />
              </Form>
              <nav aria-label={t("catalogue.categories")} className="rounded-card border border-sand-200 bg-white p-2 shadow-card">
                <p className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-muted-foreground">
                  <SlidersHorizontal className="size-3.5" aria-hidden="true" /> {t("catalogue.categories")}
                </p>
                <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                  <CategoryLink to={filterHref("category", null)} active={!category} label={t("catalogue.allCategories")} count={total} />
                  {categories.map((c) => (
                    <CategoryLink key={c.slug} to={filterHref("category", c.slug)} active={category === c.slug} label={c.name} count={c.count ?? 0} />
                  ))}
                </ul>
              </nav>
              <Disclaimer className="text-xs">{t("disclaimer.indicativePrice")}</Disclaimer>
            </aside>

            <div className="flex flex-col gap-5">
              <nav aria-label={t("catalogue.supply.label")}>
                <ul className="flex flex-wrap gap-2">
                  {[null, ...MARKETPLACE_MODELS].map((m) => (
                    <li key={m ?? "all"}>
                      <Link
                        to={filterHref("supply", m)}
                        preventScrollReset
                        aria-current={supply === m ? "true" : undefined}
                        className={cn(
                          "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition",
                          supply === m ? "border-ink-900 bg-ink-900 text-white" : "border-sand-300 bg-white text-ink-900 hover:border-teal-700",
                        )}
                      >
                        {t(`catalogue.supply.${m ?? "all"}`)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-muted-foreground" aria-live="polite">
                  {loading ? <Loader2 className="inline size-4 animate-spin" aria-hidden="true" /> : t("catalogue.results", { count: products.length })}
                </p>
                {(q || category || supply) && (
                  <Button asChild variant="outline" size="sm">
                    <Link to={PATHS.wholesale}>
                      <X aria-hidden="true" /> {t("catalogue.clearFilters")}
                    </Link>
                  </Button>
                )}
              </div>
              {unavailable ? (
                <CatalogueUnavailable />
              ) : products.length === 0 ? (
                <div className="rounded-card border border-dashed border-sand-300 bg-white p-10 text-center text-muted-foreground">{t("catalogue.empty")}</div>
              ) : (
                <div className={cn("grid gap-5 sm:grid-cols-2 xl:grid-cols-3", loading && "opacity-60 transition")}>
                  {products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Section>
      {/* A3: supply-model comparison (CAT-06) */}
      <Section tone="white">
        <SupplyModelCompare />
      </Section>
      {faqs.length > 0 && (
        <Section>
          <FaqSection items={faqs.map((f) => ({ q: f.question, a: f.answer }))} idPrefix="wholesale" />
        </Section>
      )}
      <CtaBand />
    </>
  );
}

function CategoryLink({ to, active, label, count }: { to: string; active: boolean; label: string; count: number }) {
  return (
    <li className="shrink-0">
      <Link
        to={to}
        preventScrollReset
        className={cn(
          "flex items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 py-2 text-sm transition lg:whitespace-normal",
          active ? "bg-ink-900 font-semibold text-white" : "text-ink-900 hover:bg-sand-100",
        )}
        aria-current={active ? "page" : undefined}
      >
        <span>{label}</span>
        <span className={cn("rounded-full px-2 text-xs", active ? "bg-saffron-500 text-ink-900" : "bg-sand-100 text-muted-foreground")}>{count}</span>
      </Link>
    </li>
  );
}

