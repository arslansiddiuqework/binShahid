import { Link, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Check, FileCheck2, Minus, Plane, Ship, Container } from "lucide-react";
import { OFFERED_SERVICE_FORM_TYPES, SUPPLY_MODELS } from "@binshahid/shared/enums";
import { CATALOGUE_CATEGORIES } from "@binshahid/shared/schemas";
import type { PublicCategory, ServiceContent } from "@binshahid/shared/schemas";
import { CATEGORY_ICONS } from "~/components/art/product-image";
import { Disclaimer, SectionHeading } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { Field, Select, Textarea } from "~/components/ui/field";
import { cn } from "~/lib/cn";
import { useRootData } from "~/lib/root-data";
import { PATHS } from "~/lib/site";

/**
 * Sections added after the competitor review (docs/reviews/COMPETITOR-REVIEW-2026-11-28.md, A2–A8).
 * Everything here is informational: no prices, no promises; disclaimers are fixed in code.
 */

/** Translation lists: a missing or mistyped key must never break server rendering. */
const asList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** A6: key figures. Admin-entered figures (real, client-approved) replace the built-in neutral facts. */
export function useKeyFigures() {
  const { t } = useTranslation();
  const { config } = useRootData();
  return config.keyFigures.length > 0 ? config.keyFigures : (t("home.facts", { returnObjects: true }) as { value: string; label: string }[]);
}

export function KeyFiguresBand({ className, compact, onNavy }: { className?: string; compact?: boolean; onNavy?: boolean }) {
  const { t } = useTranslation();
  const figures = useKeyFigures();
  return (
    <dl aria-label={t("home.factsLabel")} className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>
      {figures.map((f) => (
        <div
          key={f.label}
          className={cn(
            "flex flex-col gap-1 rounded-card",
            onNavy ? "border border-white/10 bg-white/[0.06] p-5 [&_dd]:text-white [&_dt]:text-ink-200" : compact ? "bg-ink-900 p-4 [&_dd]:text-white [&_dt]:text-ink-200" : "border border-sand-200 bg-white p-5 shadow-card",
          )}
        >
          <dt className="order-2 text-sm text-muted-foreground">{f.label}</dt>
          <dd className="order-1 font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A5: what's included / not included. CMS lists win; a missing list uses the default wording. */
export function IncludedList({ serviceKey, content }: { serviceKey: string; content?: Pick<ServiceContent, "included" | "notIncluded"> | null }) {
  const { t, i18n } = useTranslation();
  const k = `services.${serviceKey}`;
  const fallback = (key: string) => (i18n.exists(`${k}.${key}`) ? asList(t(`${k}.${key}`, { returnObjects: true })) : []);
  const included = content?.included ?? fallback("included");
  const notIncluded = content?.notIncluded ?? fallback("notIncluded");
  if (included.length === 0 && notIncluded.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className={cn("grid gap-5", included.length > 0 && notIncluded.length > 0 && "md:grid-cols-2")}>
        {included.length > 0 && (
          <div className="rounded-card border border-sand-200 bg-white p-6 shadow-card sm:p-7">
            <h3 className="text-lg font-bold">{t("services.includedTitle")}</h3>
            <ul className="mt-4 flex flex-col gap-3">
              {included.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-body">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                    <Check className="size-3.5" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
        {notIncluded.length > 0 && (
          <div className="rounded-card border border-sand-200 bg-sand-50 p-6 sm:p-7">
            <h3 className="text-lg font-bold">{t("services.notIncludedTitle")}</h3>
            <ul className="mt-4 flex flex-col gap-3">
              {notIncluded.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-body">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-sand-200 text-ink-700">
                    <Minus className="size-3.5" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{t("services.includedNote")}</p>
    </div>
  );
}

const MODE_ICONS = { sea_fcl: Container, sea_lcl: Ship, air: Plane } as const;
type Mode = keyof typeof MODE_ICONS;

/** A4: China shipping-mode guide. Transit times are admin-entered and always labelled indicative (CHN-01, CHN-04). */
export function ShippingModes({ transit }: { transit?: ServiceContent["shippingTransit"] }) {
  const { t } = useTranslation();
  const modes = Object.keys(MODE_ICONS) as Mode[];
  return (
    <div>
      <SectionHeading eyebrow={t("services.china.shipping.eyebrow")} title={t("services.china.shipping.title")} body={t("services.china.shipping.body")} />
      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {modes.map((m) => {
          const Icon = MODE_ICONS[m];
          const time = transit?.[m]?.trim();
          return (
            <li key={m} className="flex flex-col gap-3 rounded-card border border-sand-200 bg-white p-6 shadow-card">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-ink-900 text-saffron-400">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold">{t(`services.china.shipping.modes.${m}.title`)}</h3>
              <p className="text-sm text-muted-foreground">{t(`services.china.shipping.modes.${m}.bestFor`)}</p>
              <p className="mt-auto flex flex-wrap items-baseline justify-between gap-2 border-t border-sand-200 pt-3 text-sm">
                <span className="text-muted-foreground">{t("services.china.shipping.transit")}</span>
                <span className="font-semibold text-ink-900">{time || t("services.china.shipping.transitQuoted")}</span>
              </p>
            </li>
          );
        })}
      </ul>
      <Disclaimer className="mt-6">{t("services.china.shipping.note")}</Disclaimer>
    </div>
  );
}

/** A8: product compliance guide — information only, with a fixed disclaimer (CHN-04). */
export function ComplianceGuide() {
  const { t } = useTranslation();
  const k = "services.china.compliance";
  const groups = ["ksa", "uae", "docs"] as const;
  return (
    <div>
      <SectionHeading eyebrow={t(`${k}.eyebrow`)} title={t(`${k}.title`)} body={t(`${k}.body`)} />
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {groups.map((g) => (
          <div key={g} className="flex flex-col gap-4 rounded-card border border-sand-200 bg-white p-6 shadow-card">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-700 ring-1 ring-saffron-200">
              <FileCheck2 className="size-5" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-bold">{t(`${k}.${g}.title`)}</h3>
            <ul className="flex flex-col gap-2.5">
              {asList(t(`${k}.${g}.items`, { returnObjects: true })).map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-body">
                  <Check className="mt-0.5 size-4 shrink-0 text-teal-600" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <Disclaimer className="md:max-w-3xl">{t(`${k}.disclaimer`)}</Disclaimer>
        <Button asChild variant="outline" className="shrink-0">
          <a href="#enquiry">{t(`${k}.cta`)}</a>
        </Button>
      </div>
    </div>
  );
}

/** A3: the three supply models side by side (CAT-06). A table on wide screens, stacked cards on phones. */
export function SupplyModelCompare() {
  const { t } = useTranslation();
  const k = "catalogue.compare";
  const rows = ["bestFor", "weHandle", "youHandle", "goesTo"] as const;
  return (
    <div>
      <SectionHeading eyebrow={t(`${k}.eyebrow`)} title={t(`${k}.title`)} body={t(`${k}.body`)} />
      {/* Wide screens: real table */}
      <div className="mt-10 hidden overflow-hidden rounded-card border border-sand-200 bg-white shadow-card md:block">
        <table className="w-full text-start text-sm">
          <caption className="sr-only">{t(`${k}.caption`)}</caption>
          <thead className="bg-ink-900 text-white">
            <tr>
              <td className="p-4" />
              {SUPPLY_MODELS.map((m) => (
                <th key={m} scope="col" className="p-4 text-start font-display text-base font-bold">
                  {t(`rfq.supplyModels.${m}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-200">
            {rows.map((r) => (
              <tr key={r} className="align-top">
                <th scope="row" className="w-44 bg-sand-50 p-4 text-start font-semibold text-ink-900">
                  {t(`${k}.rows.${r}`)}
                </th>
                {SUPPLY_MODELS.map((m) => (
                  <td key={m} className="p-4 text-body">
                    {t(`${k}.models.${m}.${r}`)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Phones: one card per model */}
      <div className="mt-8 grid gap-4 md:hidden">
        {SUPPLY_MODELS.map((m) => (
          <div key={m} className="rounded-card border border-sand-200 bg-white p-5 shadow-card">
            <h3 className="text-lg font-bold">{t(`rfq.supplyModels.${m}`)}</h3>
            <dl className="mt-3 flex flex-col gap-3">
              {rows.map((r) => (
                <div key={r}>
                  <dt className="text-xs font-semibold text-muted-foreground">{t(`${k}.rows.${r}`)}</dt>
                  <dd className="text-sm text-body">{t(`${k}.models.${m}.${r}`)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <Disclaimer className="mt-6">{t(`${k}.note`)}</Disclaimer>
    </div>
  );
}

/** Service options for the quick quote: every enquiry type except 3PL, which is "coming soon" (PAGE-09). */
export const QUICK_QUOTE_SERVICES = OFFERED_SERVICE_FORM_TYPES.filter((s) => s !== "3pl");

/**
 * A2: quick quote. A plain GET form to the Contact page, which pre-fills the general enquiry
 * (works before hydration too). Contact details, consent and the spam check stay on that form.
 */
export function QuickQuote() {
  const { t } = useTranslation();
  const k = "home.quickQuote";
  return (
    <form method="get" action={`${PATHS.contact}#enquiry`} aria-labelledby="qq-title" className="flex flex-col gap-4 rounded-card border border-sand-200 bg-white p-6 shadow-card sm:p-7">
      <div>
        <h2 id="qq-title" className="text-[1.375rem] font-extrabold leading-tight lg:text-[1.5rem]">
          {t(`${k}.title`)}
        </h2>
        <p className="mt-1.5 text-sm text-body">{t(`${k}.body`)}</p>
      </div>
      <Field id="qq-service" label={t(`${k}.service`)}>
        <Select id="qq-service" name="service" defaultValue="general">
          {QUICK_QUOTE_SERVICES.map((sv) => (
            <option key={sv} value={sv}>
              {t(`forms.options.service.${sv}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="qq-need" label={t(`${k}.need`)}>
        <Textarea id="qq-need" name="need" rows={3} required maxLength={1500} placeholder={t(`${k}.needPlaceholder`)} />
      </Field>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">{t(`${k}.note`)}</p>
        <Button type="submit" className="shrink-0">
          {t(`${k}.submit`)}
        </Button>
      </div>
    </form>
  );
}

const CATEGORY_PHOTOS: readonly string[] = CATALOGUE_CATEGORIES.map((c) => c.slug);

/**
 * A7: category photo tiles linking into the catalogue (CAT-01). `count` shows only once a market is chosen.
 * Photos live in /public/categories/<slug>.jpg; a category without one shows its icon.
 */
export function CategoryGrid({ categories, active, className }: { categories: readonly PublicCategory[]; active?: string | null; className?: string }) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-6 lg:grid-cols-5 lg:gap-4", className)}>
      {categories.map((c, i) => {
        const Icon = CATEGORY_ICONS[c.icon] ?? CATEGORY_ICONS.box;
        const next = new URLSearchParams(active === undefined ? undefined : params);
        next.set("category", c.slug);
        return (
          // Five tiles: 1 wide + 2×2 on phones, 2 + 3 on tablets, one row on desktop.
          <li key={c.slug} className={cn(i === 0 && "col-span-2", i < 2 ? "sm:col-span-3" : "sm:col-span-2", "lg:col-span-1")}>
            <Link
              to={`${PATHS.wholesale}?${next}`}
              aria-current={active === c.slug ? "page" : undefined}
              className={cn(
                "group relative flex h-full min-h-36 flex-col justify-end overflow-hidden rounded-card bg-ink-900 text-white shadow-card transition hover:shadow-lift sm:min-h-44 lg:aspect-[4/5] lg:min-h-0",
                active === c.slug && "outline-3 outline-offset-2 outline-teal-700",
              )}
            >
              {CATEGORY_PHOTOS.includes(c.slug) ? (
                <img src={`/categories/${c.slug}.jpg`} alt="" width={1200} height={900} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" />
              ) : (
                <Icon className="absolute start-4 top-4 size-8 text-teal-300" aria-hidden="true" />
              )}
              <span className="relative bg-gradient-to-t from-ink-950 via-ink-950/75 to-transparent px-4 pb-4 pt-10">
                <span className="block font-bold leading-snug">{c.name}</span>
                {typeof c.count === "number" && c.count > 0 && <span className="text-xs text-white">{t("home.categories.products", { count: c.count })}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
