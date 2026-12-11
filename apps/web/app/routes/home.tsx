import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { BadgeCheck, Boxes, CheckCircle2, Handshake, MapPinned, MessageCircle, PackageCheck, Ship, Store } from "lucide-react";
import { COUNTRIES, COUNTRY_CURRENCY, SUPPLY_MODELS } from "@binshahid/shared/enums";
import { CATALOGUE_CATEGORIES } from "@binshahid/shared/schemas";
import type { Route } from "./+types/home";
import i18n from "~/i18n";
import { TradeRoutesArt } from "~/components/art/trade-routes";
import { CountryForm, Flag } from "~/components/layout/country-selector";
import { Disclaimer, Eyebrow, Section, SectionHeading } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { SERVICES, WHOLESALE_ICON } from "~/content/services";
import { useRootData } from "~/lib/root-data";
import { catalogueApi, storiesApi } from "~/lib/api.server";
import { getCountry } from "~/lib/country.server";
import { CategoryGrid, KeyFiguresBand, QuickQuote } from "~/components/sections/extras";
import { StoriesDisclaimer, StoryCard } from "~/components/sections/stories";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";
import { whatsappHref } from "~/lib/whatsapp";
import { cn } from "~/lib/cn";

export async function loader({ request }: Route.LoaderArgs) {
  const country = await getCountry(request);
  // Home must render even if the API is briefly unreachable: stories and categories fall back to empty.
  const [stories, categories] = await Promise.all([storiesApi.list().catch(() => []), country ? catalogueApi.categories(country).catch(() => []) : Promise.resolve([])]);
  return { stories: stories.slice(0, 3), categories: categories.length ? categories : CATALOGUE_CATEGORIES };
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
  { key: "wholesale", to: PATHS.wholesale, icon: Boxes },
  { key: "china", to: `${PATHS.china}#enquiry`, icon: Ship },
] as const;
const MODEL_ICONS = { wholesale: Boxes, amazon_fba: PackageCheck, noon_fbn: Store } as const;
const WHY_ICONS = [MapPinned, BadgeCheck, Handshake, MessageCircle];

export default function Home({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { config, country } = useRootData();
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
        <div className="container-page relative grid items-center gap-10 pb-28 pt-12 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:pb-36">
          <div className="flex animate-rise flex-col gap-5">
            <Eyebrow tone="light">{t("home.heroEyebrow")}</Eyebrow>
            <h1 className="text-[2.125rem] font-extrabold leading-[1.15] tracking-tight text-white lg:text-[3.25rem]">{t("home.heroTitle")}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-ink-200">{t("home.heroBody")}</p>
            {/* Brand guide: one primary action (gold) + secondary with light-teal border on navy. */}
            <div className="mt-1 flex flex-wrap gap-3">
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
          <div className="hidden animate-fade-up [animation-delay:150ms] sm:block">
            <TradeRoutesArt />
          </div>
        </div>
      </section>

      {/* Main services (brand guide homepage reference), lifted onto the hero edge */}
      <section aria-labelledby="hero-cards" className="relative z-10 -mt-20 lg:-mt-24">
        <div className="container-page">
          <h2 id="hero-cards" className="sr-only">
            {t("home.heroCards.label")}
          </h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {HERO_CARDS.map((c) => {
              const Icon = c.icon;
              return (
                <li key={c.key} className="flex flex-col gap-3 rounded-card border border-sand-200 bg-white p-6 shadow-lift sm:p-7">
                  <span className="flex size-11 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold">{t(`home.heroCards.${c.key}.title`)}</h3>
                  <p className="text-sm leading-relaxed text-body">{t(`home.heroCards.${c.key}.body`)}</p>
                  <Link to={c.to} className="mt-auto inline-flex w-fit items-center gap-1 font-bold text-teal-700 hover:underline">
                    {t(`home.heroCards.${c.key}.cta`)}
                    {/* Visible text follows the brand guide; the hidden part gives the link a descriptive name. */}
                    <span className="sr-only"> – {t(`home.heroCards.${c.key}.title`)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* All services: one compact grid (replaces the separate supply-model cards and service tiles) */}
      <Section className="!pt-14 lg:!pt-20">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading title={t("home.servicesTitle")} body={t("home.servicesBody")} />
          <Button asChild variant="outline" className="w-fit shrink-0">
            <Link to={PATHS.contact}>{t("nav.contact")}</Link>
          </Button>
        </div>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ServiceTile to={PATHS.wholesale} icon={<WHOLESALE_ICON aria-hidden="true" />} title={t("services.wholesale.cardTitle")} body={t("services.wholesale.cardBody")} />
          {SERVICES.map((sv) => (
            <ServiceTile key={sv.key} to={sv.path} icon={<sv.icon aria-hidden="true" />} title={t(`services.${sv.key}.cardTitle`)} body={t(`services.${sv.key}.cardBody`)} comingSoon={sv.comingSoon} />
          ))}
        </ul>
      </Section>

      {/* Product categories with photos (CAT-01) */}
      <Section tone="white">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <SectionHeading title={t("home.categories.title")} body={t("home.categories.body")} />
          <Button asChild variant="outline" className="w-fit shrink-0">
            <Link to={PATHS.wholesale}>{t("home.categories.viewAll")}</Link>
          </Button>
        </div>
        <CategoryGrid categories={loaderData.categories} className="mt-8" />
      </Section>

      {/* Catalogue: market, supply models and categories in one band */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
          <div className="flex flex-col gap-6">
            <SectionHeading eyebrow={t("home.countryEyebrow")} title={t("home.countryTitle")} body={t("home.countryBody")} />
            <div className="grid gap-3 sm:grid-cols-2">
              {COUNTRIES.map((c) => (
                <CountryForm
                  key={c}
                  country={c}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-card border-2 bg-white px-4 py-3 text-start transition hover:border-teal-700",
                    country === c ? "border-teal-700 bg-teal-50" : "border-sand-200",
                  )}
                >
                  <Flag country={c} className="h-6 w-9 rounded" />
                  <span className="flex flex-col">
                    <span className="font-bold text-ink-900">{t(`country.${c}_long`)}</span>
                    <span className="text-sm text-muted-foreground">{t("country.pickHint", { currency: COUNTRY_CURRENCY[c] })}</span>
                  </span>
                  {country === c && <CheckCircle2 className="ms-auto size-5 text-teal-700" aria-label={t("country.selected")} />}
                </CountryForm>
              ))}
            </div>
            <div className="rounded-card border border-sand-200 bg-white p-5">
              <h3 className="text-base font-bold">{t("home.modelsTitle")}</h3>
              <ul className="mt-3 flex flex-col gap-3">
                {SUPPLY_MODELS.map((m) => {
                  const Icon = MODEL_ICONS[m];
                  return (
                    <li key={m} className="flex gap-3">
                      <Icon className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
                      <span className="text-sm text-body">
                        <span className="font-semibold text-ink-900">{t(`home.models.${m}.title`)}</span> — {t(`home.models.${m}.body`)}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">{t("home.modelsBody")}</p>
            </div>
          </div>
          <div className="flex flex-col gap-5">
            <KeyFiguresBand className="grid-cols-2 lg:grid-cols-2" compact />
            <Button asChild variant="navy" size="lg" className="w-full sm:w-fit">
              <Link to={PATHS.wholesale}>{t("common.browseCatalogue")}</Link>
            </Button>
          </div>
        </div>
      </Section>

      {/* How it works — a real sequence, so the steps are numbered */}
      <Section tone="navy">
        <SectionHeading tone="light" title={t("home.howTitle")} />
        <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {how.map((step, i) => (
            <li key={step.title} className="relative flex flex-col gap-2 border-t-2 border-teal-300/40 pt-5">
              <span className="flex size-9 items-center justify-center rounded-full bg-saffron-500 text-sm font-extrabold text-ink-900">{i + 1}</span>
              <h3 className="mt-1 text-lg font-bold text-white">{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-200">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Why us + quick quote side by side */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
          <div className="flex flex-col gap-6">
            <SectionHeading title={t("home.whyTitle")} />
            <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-1">
              {why.map((w, i) => {
                const Icon = WHY_ICONS[i] ?? BadgeCheck;
                return (
                  <li key={w.title} className="flex gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-teal-300">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold">{w.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-body">{w.body}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Disclaimer>{t("disclaimer.indicativePrice")}</Disclaimer>
          </div>
          <QuickQuote />
        </div>
      </Section>

      {/* Client success stories (STORY-01): only when at least one is published */}
      {loaderData.stories.length > 0 && (
        <Section tone="white">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow={t("stories.eyebrow")} title={t("stories.homeTitle")} body={t("stories.homeBody")} />
            <Link to={PATHS.stories} className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
              {t("stories.viewAll")}
            </Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loaderData.stories.map((st) => (
              <StoryCard key={st.slug} story={st} />
            ))}
          </div>
          <StoriesDisclaimer className="mt-6" />
        </Section>
      )}
    </>
  );
}

function ServiceTile({ to, icon, title, body, comingSoon }: { to: string; icon: React.ReactNode; title: string; body: string; comingSoon?: boolean }) {
  const { t } = useTranslation();
  return (
    <li>
      <Link to={to} prefetch="intent" className="group flex h-full gap-3 rounded-card border border-sand-200 bg-white p-4 transition hover:border-teal-700 hover:shadow-card">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-teal-300 [&_svg]:size-5">{icon}</span>
        <span className="flex flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 font-bold text-ink-900 group-hover:text-teal-700">
            {title}
            {comingSoon && <span className="rounded-full bg-saffron-100 px-2 py-0.5 text-[11px] font-semibold text-saffron-700">{t("common.comingSoon")}</span>}
          </span>
          <span className="text-sm leading-snug text-muted-foreground">{body}</span>
        </span>
      </Link>
    </li>
  );
}
