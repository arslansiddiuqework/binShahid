import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, BadgeCheck, MessageSquareQuote, Boxes, Coins, Handshake, MapPinned, MessageCircle, PackageCheck, Store } from "lucide-react";
import { COUNTRIES, COUNTRY_CURRENCY, SUPPLY_MODELS } from "@binshahid/shared/enums";
import type { Route } from "./+types/home";
import i18n from "~/i18n";
import { TradeRoutesArt } from "~/components/art/trade-routes";
import { CountryForm, Flag } from "~/components/layout/country-selector";
import { CtaBand, Eyebrow, Section, SectionHeading } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { SERVICES, WHOLESALE_ICON } from "~/content/services";
import { useRootData } from "~/lib/root-data";
import { catalogueApi, storiesApi } from "~/lib/api.server";
import { getCountry } from "~/lib/country.server";
import { CategoryGrid, QuickQuote, useKeyFigures } from "~/components/sections/extras";
import { StoriesDisclaimer, StoryCard } from "~/components/sections/stories";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";
import { whatsappHref } from "~/lib/whatsapp";
import { cn } from "~/lib/cn";

export async function loader({ request }: Route.LoaderArgs) {
  const country = await getCountry(request);
  const [stories, categories] = await Promise.all([storiesApi.list(), country ? catalogueApi.categories(country) : Promise.resolve([])]);
  return { stories: stories.slice(0, 3), categories: categories.filter((c) => (c.count ?? 1) > 0).slice(0, 6) };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({
    title: i18n.t("home.metaTitle"),
    description: i18n.t("home.metaDescription"),
    path: "/",
    site: rootSite(matches),
  });
}

const HERO_CARDS = [
  { key: "wholesale", to: PATHS.wholesale },
  { key: "marketplace", to: PATHS.amazonFba },
  { key: "china", to: `${PATHS.china}#enquiry` },
] as const;
const MODEL_ICONS = { wholesale: Boxes, amazon_fba: PackageCheck, noon_fbn: Store } as const;
const WHY_ICONS = [MapPinned, BadgeCheck, Handshake, MessageCircle];

export default function Home({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { config, country } = useRootData();
  const facts = useKeyFigures();
  const how = t("home.how", { returnObjects: true }) as { title: string; body: string }[];
  const why = t("home.why", { returnObjects: true }) as { title: string; body: string }[];
  const wa = whatsappHref(config.whatsappNumber);
  const waProps = config.whatsappNumber ? { target: "_blank", rel: "noopener noreferrer" } : {};

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-900 text-white">
        <div className="pattern-stars absolute inset-0" aria-hidden="true" />
        <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative grid items-center gap-12 pb-16 pt-14 sm:pb-24 sm:pt-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex animate-rise flex-col gap-6">
            <Eyebrow tone="light">{t("home.heroEyebrow")}</Eyebrow>
            <h1 className="text-[2.125rem] font-extrabold leading-[1.15] tracking-tight text-white lg:text-[3.25rem]">{t("home.heroTitle")}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-ink-200">{t("home.heroBody")}</p>
            {/* Brand guide: one primary action (gold) + secondary with light-teal border on navy. */}
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to={PATHS.contact}>{t("home.heroPrimary")}</Link>
              </Button>
              <Button asChild size="lg" variant="ghostLight">
                <a href={wa} {...waProps}>
                  <MessageCircle aria-hidden="true" /> {t("home.heroWhatsapp")}
                </a>
              </Button>
            </div>
          </div>
          <div className="animate-fade-up [animation-delay:150ms]">
            <TradeRoutesArt />
          </div>
        </div>
        {/* Facts strip */}
        <div className="relative border-t border-white/10 bg-ink-950/50 backdrop-blur">
          <dl className="container-page grid grid-cols-2 divide-white/10 py-6 lg:grid-cols-4 lg:divide-x rtl:lg:divide-x-reverse">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col gap-1 px-2 py-3 lg:px-8">
                <dt className="order-2 text-xs text-ink-300 sm:text-sm">{f.label}</dt>
                <dd className="order-1 font-display text-2xl font-extrabold text-saffron-400 sm:text-3xl">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Main services (brand guide homepage reference) */}
      <section aria-labelledby="hero-cards" className="bg-sand-50 py-10 sm:py-12">
        <div className="container-page">
          <h2 id="hero-cards" className="sr-only">
            {t("home.heroCards.label")}
          </h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {HERO_CARDS.map((c) => (
              <li key={c.key} className="flex flex-col gap-3 rounded-card bg-white p-6 shadow-card sm:p-7">
                <h3 className="text-lg font-bold">{t(`home.heroCards.${c.key}.title`)}</h3>
                <p className="text-sm leading-relaxed text-body">{t(`home.heroCards.${c.key}.body`)}</p>
                <Link to={c.to} className="mt-auto inline-flex w-fit items-center gap-1 font-bold text-teal-700 hover:underline">
                  {t(`home.heroCards.${c.key}.cta`)}
                  {/* Visible text follows the brand guide; the hidden part gives the link a descriptive name. */}
                  <span className="sr-only"> – {t(`home.heroCards.${c.key}.title`)}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Supply models */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:items-end">
          <SectionHeading eyebrow={t("home.modelsEyebrow")} title={t("home.modelsTitle")} body={t("home.modelsBody")} />
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {SUPPLY_MODELS.map((m, i) => {
            const Icon = MODEL_ICONS[m];
            return (
              <div
                key={m}
                className={cn(
                  "group relative overflow-hidden rounded-card border p-7 shadow-card transition hover:-translate-y-1 hover:shadow-lift",
                  i === 0 ? "border-ink-800 bg-ink-900 text-white" : "border-sand-200 bg-white",
                )}
              >
                {i === 0 && <div className="pattern-stars absolute inset-0 opacity-70" aria-hidden="true" />}
                <div className="relative flex flex-col gap-4">
                  <span className={cn("flex size-12 items-center justify-center rounded-2xl", i === 0 ? "bg-saffron-500 text-ink-900" : "bg-saffron-50 text-saffron-700 ring-1 ring-saffron-200")}>
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className={cn("text-xl font-bold", i === 0 && "text-white")}>{t(`home.models.${m}.title`)}</h3>
                  <p className={cn("text-sm leading-relaxed", i === 0 ? "text-ink-200" : "text-muted-foreground")}>{t(`home.models.${m}.body`)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Services grid */}
      <Section tone="white">
        <SectionHeading align="center" eyebrow={t("home.servicesEyebrow")} title={t("home.servicesTitle")} body={t("home.servicesBody")} />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ServiceTile to={PATHS.wholesale} icon={<WHOLESALE_ICON aria-hidden="true" />} title={t("services.wholesale.cardTitle")} body={t("services.wholesale.cardBody")} featured />
          {SERVICES.map((s) => (
            <ServiceTile key={s.key} to={s.path} icon={<s.icon aria-hidden="true" />} title={t(`services.${s.key}.cardTitle`)} body={t(`services.${s.key}.cardBody`)} comingSoon={s.comingSoon} />
          ))}
          <ServiceTile to={PATHS.contact} icon={<MessageSquareQuote aria-hidden="true" />} title={t("nav.contact")} body={t("home.quoteTileBody")} />
        </div>
      </Section>

      {/* Categories (A7): only once a market is chosen; otherwise the country chooser below covers it */}
      {loaderData.categories.length > 0 && (
        <Section>
          <CategoryGrid categories={loaderData.categories} />
        </Section>
      )}

      {/* Quick quote (A2) */}
      <Section tone="white">
        <QuickQuote />
      </Section>

      {/* Country selector CTA */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <SectionHeading eyebrow={t("home.countryEyebrow")} title={t("home.countryTitle")} body={t("home.countryBody")} />
          <div className="grid gap-4 sm:grid-cols-2">
            {COUNTRIES.map((c) => (
              <CountryForm
                key={c}
                country={c}
                className={cn(
                  "group relative flex flex-col items-start gap-4 overflow-hidden rounded-card border bg-white p-6 text-start shadow-card transition hover:-translate-y-1 hover:border-saffron-400 hover:shadow-lift",
                  country === c ? "border-saffron-500 ring-4 ring-saffron-200" : "border-sand-200",
                )}
              >
                <Flag country={c} className="h-7 w-10 rounded-md" />
                <div>
                  <p className="font-display text-xl font-extrabold text-ink-900">{t(`country.${c}_long`)}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Coins className="size-4" aria-hidden="true" /> {t("country.pickHint", { currency: COUNTRY_CURRENCY[c] })}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-saffron-700">
                  {t("country.pick", { country: t(`country.${c}`) })}
                  <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                </span>
              </CountryForm>
            ))}
          </div>
        </div>
        {country && (
          <div className="mt-6 flex justify-end">
            <Button asChild variant="navy">
              <Link to={PATHS.wholesale}>
                {t("common.browseCatalogue")} <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        )}
      </Section>

      {/* How it works */}
      <Section tone="navy">
        <SectionHeading tone="light" align="center" eyebrow={t("home.howEyebrow")} title={t("home.howTitle")} />
        <ol className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {how.map((step, i) => (
            <li key={step.title} className="relative flex flex-col gap-3 rounded-card border border-white/10 bg-white/5 p-6 backdrop-blur">
              <span className="font-display text-5xl font-extrabold text-saffron-500/90">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-lg font-bold text-white">{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-200">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Why */}
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-6">
            <SectionHeading eyebrow={t("home.whyEyebrow")} title={t("home.whyTitle")} />
            <p className="rounded-2xl border border-saffron-200 bg-saffron-50 p-4 text-sm text-ink-800">{t("disclaimer.indicativePrice")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {why.map((w, i) => {
              const Icon = WHY_ICONS[i] ?? BadgeCheck;
              return (
                <div key={w.title} className="flex gap-4 rounded-card border border-sand-200 bg-white p-5 shadow-card">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-saffron-400">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-bold">{w.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{w.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      {/* Client success stories (STORY-01): only when at least one is published */}
      {loaderData.stories.length > 0 && (
        <Section tone="white">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow={t("stories.eyebrow")} title={t("stories.homeTitle")} body={t("stories.homeBody")} />
            <Link to={PATHS.stories} className="inline-flex items-center gap-1 text-sm font-semibold text-saffron-700 hover:underline">
              {t("stories.viewAll")} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loaderData.stories.map((s) => (
              <StoryCard key={s.slug} story={s} />
            ))}
          </div>
          <StoriesDisclaimer className="mt-8" />
        </Section>
      )}

      <CtaBand />
    </>
  );
}

function ServiceTile({ to, icon, title, body, featured, comingSoon }: { to: string; icon: React.ReactNode; title: string; body: string; featured?: boolean; comingSoon?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link
      to={to}
      prefetch="intent"
      className={cn(
        "group relative flex flex-col gap-4 overflow-hidden rounded-card border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift",
        featured ? "border-saffron-400 bg-gradient-to-br from-saffron-50 to-white" : "border-sand-200 bg-sand-50 hover:border-ink-200 hover:bg-white",
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-ink-900 text-saffron-400 transition group-hover:scale-105 [&_svg]:size-6">{icon}</span>
      <div className="flex flex-1 flex-col gap-1.5">
        <h3 className="flex flex-wrap items-center gap-2 text-base font-bold">
          {title}
          {comingSoon && <span className="rounded-full bg-saffron-100 px-2 py-0.5 text-[11px] font-semibold text-saffron-800">{t("common.comingSoon")}</span>}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
      <span className="inline-flex items-center gap-1 text-sm font-semibold text-saffron-700">
        {t("common.learnMore")}
        <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
      </span>
    </Link>
  );
}
