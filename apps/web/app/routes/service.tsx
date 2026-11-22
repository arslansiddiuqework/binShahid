import { data } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowDown, Check, CircleDollarSign, Clock, Mail, MessageCircle, Sparkles } from "lucide-react";
import type { Country } from "@binshahid/shared/enums";
import { THREEPL_SERVICES, VA_PRICING_MODELS, VA_SERVICES } from "@binshahid/shared/enums";
import type { Route } from "./+types/service";
import i18n from "~/i18n";
import {
  ChinaForm,
  FbaFbnForm,
  PrivateLabelForm,
  ThreePlForm,
  VaForm,
  type EligibleProduct,
} from "~/components/forms/enquiry-forms";
import { FormCard } from "~/components/forms/form-kit";
import { CtaBand, Disclaimer, FaqSection, FeatureCard, PageHero, ProcessSteps, Section, SectionHeading } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { serviceByPath, type ServiceDef } from "~/content/services";
import { catalogueApi, cmsContent, faqsFor } from "~/lib/api.server";
import type { ServiceContent } from "@binshahid/shared/schemas";
import { getCountry } from "~/lib/country.server";
import { cn } from "~/lib/cn";
import { useRootData } from "~/lib/root-data";
import { pageMeta, rootSiteUrl } from "~/lib/seo";
import { whatsappHref } from "~/lib/whatsapp";

export async function loader({ request }: Route.LoaderArgs) {
  const { pathname } = new URL(request.url);
  const service = serviceByPath(pathname.replace(/\/$/, "") || "/");
  if (!service) throw data("Not found", { status: 404 });
  let eligible: Record<Country, EligibleProduct[]> | null = null;
  if (service.formType === "fba_fbn" && service.marketplace) {
    const [AE, SA] = await Promise.all([catalogueApi.eligible(service.marketplace, "AE"), catalogueApi.eligible(service.marketplace, "SA")]);
    eligible = { AE, SA };
  }
  const [faqs, content] = await Promise.all([faqsFor(service.formType, await getCountry(request)), cmsContent<ServiceContent>("services", service.key)]);
  return { key: service.key, path: service.path, eligible, faqs, content };
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  if (!loaderData) return [{ title: i18n.t("notFound.metaTitle") }];
  return pageMeta({
    title: loaderData.content?.metaTitle ?? i18n.t(`services.${loaderData.key}.metaTitle`),
    description: loaderData.content?.metaDescription ?? i18n.t(`services.${loaderData.key}.metaDescription`),
    path: loaderData.path,
    siteUrl: rootSiteUrl(matches),
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Service",
        name: i18n.t(`services.${loaderData.key}.cardTitle`),
        description: loaderData.content?.metaDescription ?? i18n.t(`services.${loaderData.key}.metaDescription`),
        provider: { "@type": "Organization", name: "BinShahid Trading" },
        areaServed: ["United Arab Emirates", "Saudi Arabia"],
      },
    ],
  });
}

type Item = { title: string; body: string };
type Faq = { q: string; a: string };

export default function ServicePage({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { config } = useRootData();
  const service = serviceByPath(loaderData.path) as ServiceDef;
  const k = `services.${service.key}`;
  // CMS content (T1.01) with en.json fallback; disclaimers always come from code.
  const cms = loaderData.content;
  const process = cms?.processSteps ?? (t(`${k}.process`, { returnObjects: true }) as Item[]);
  const faqs: Faq[] = loaderData.faqs.map((f) => ({ q: f.question, a: f.answer }));
  const highlights = cms?.highlights ?? (i18n.exists(`${k}.highlights`) ? (t(`${k}.highlights`, { returnObjects: true }) as Item[]) : []);
  const wa = whatsappHref(config.whatsappNumber, t(`${k}.cardTitle`));
  const waProps = config.whatsappNumber ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const Icon = service.icon;

  const disclaimers = service.disclaimers.map((d) => (
    <Disclaimer key={d}>{t(`disclaimer.${d}`)}</Disclaimer>
  ));

  return (
    <>
      <PageHero
        crumbs={[{ label: t("nav.home"), to: "/" }, { label: t(`nav.${service.key}`) }]}
        eyebrow={t(`${k}.eyebrow`)}
        title={cms?.title ?? t(`${k}.title`)}
        intro={cms?.intro ?? t(`${k}.intro`)}
        actions={
          <>
            <Button asChild size="lg">
              <a href="#enquiry">
                {t("common.enquireNow")} <ArrowDown aria-hidden="true" />
              </a>
            </Button>
            <Button asChild size="lg" variant="ghostLight">
              <a href={wa} {...waProps}>
                <MessageCircle aria-hidden="true" /> {t("header.whatsapp")}
              </a>
            </Button>
          </>
        }
        aside={
          <div className="relative rounded-[1.75rem] border border-white/10 bg-white/[0.06] p-6 backdrop-blur-md sm:p-8">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-saffron-500 text-ink-900 shadow-lg">
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <ul className="mt-6 flex flex-col gap-3">
              {(highlights.length > 0 ? highlights : process).slice(0, 4).map((h) => (
                <li key={h.title} className="flex items-start gap-3 text-sm text-ink-100">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-saffron-500/20 text-saffron-400">
                    <Check className="size-3.5" aria-hidden="true" />
                  </span>
                  {h.title}
                </li>
              ))}
            </ul>
            {service.disclaimers[0] && (
              <Disclaimer tone="navy" className="mt-6 text-xs">
                {t(`disclaimer.${service.disclaimers[0]}`)}
              </Disclaimer>
            )}
          </div>
        }
      />

      {/* Highlights / services */}
      {service.key === "threePl" ? (
        <ThreePlServices />
      ) : service.key === "va" ? (
        <VaServices packages={cms?.packages} />
      ) : (
        <Section>
          <SectionHeading eyebrow={t(`${k}.eyebrow`)} title={cms?.highlightsTitle ?? t(`${k}.highlightsTitle`)} />
          <div className={cn("mt-10 grid gap-5 sm:grid-cols-2", highlights.length > 4 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
            {highlights.map((h) => (
              <FeatureCard key={h.title} icon={<Sparkles />} title={h.title} body={h.body} />
            ))}
            {service.key === "china" && <ChinaFlagCards />}
          </div>
          {service.key === "china" && <ChinaQuoteLines />}
          <div className="mt-8 grid gap-3 md:grid-cols-2">{disclaimers}</div>
        </Section>
      )}

      <Section tone="white">
        <ProcessSteps title={cms?.processTitle ?? t(`${k}.processTitle`)} steps={process} />
        {(service.key === "threePl" || service.key === "va") && <div className="mt-8 grid gap-3 md:grid-cols-2">{disclaimers}</div>}
      </Section>

      {service.key === "threePl" && <ThreePlPricing />}

      {faqs.length > 0 && (
        <Section>
          <FaqSection items={faqs} idPrefix={service.key} />
        </Section>
      )}

      <Section tone="white" id="enquiry">
        <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr]">
          <FormCard title={t(`${k}.formTitle`)} intro={t(`${k}.formIntro`)}>
            <ServiceForm service={service} eligible={loaderData.eligible} />
          </FormCard>
          <aside className="flex flex-col gap-4 lg:sticky lg:top-40 lg:self-start">
            <div className="relative overflow-hidden rounded-[1.75rem] bg-ink-900 p-6 text-white">
              <div className="pattern-stars absolute inset-0" aria-hidden="true" />
              <div className="relative flex flex-col gap-4">
                <h3 className="text-lg font-bold text-white">{t("common.talkToTeam")}</h3>
                <Button asChild variant="whatsapp">
                  <a href={wa} {...waProps}>
                    <MessageCircle aria-hidden="true" /> {t("header.whatsapp")}
                  </a>
                </Button>
                <p className="flex items-center gap-2 text-sm text-ink-200">
                  <Mail className="size-4 text-saffron-400" aria-hidden="true" /> <span className="break-all">{config.contactEmail}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-3 rounded-[1.75rem] border border-sand-200 bg-sand-50 p-6">
              {(t("enquiry.next", { returnObjects: true }) as string[]).map((s, i) => (
                <p key={s} className="flex gap-3 text-sm text-body">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-saffron-500 text-xs font-bold text-ink-900">{i + 1}</span>
                  {s}
                </p>
              ))}
            </div>
            {disclaimers}
          </aside>
        </div>
      </Section>

      <CtaBand />
    </>
  );
}

function ServiceForm({ service, eligible }: { service: ServiceDef; eligible: Record<Country, EligibleProduct[]> | null }) {
  switch (service.formType) {
    case "fba_fbn":
      return <FbaFbnForm marketplace={service.marketplace ?? "amazon"} productsByCountry={eligible ?? { AE: [], SA: [] }} />;
    case "china":
      return <ChinaForm />;
    case "3pl":
      return <ThreePlForm />;
    case "va":
      return <VaForm />;
    case "private_label_amazon":
      return <PrivateLabelForm marketplace="amazon" />;
    case "private_label_noon":
      return <PrivateLabelForm marketplace="noon" />;
    default:
      return null;
  }
}

/** Customs, insurance and door-to-door appear only when their flags are on (CHN-04, C-06). */
function ChinaFlagCards() {
  const { t } = useTranslation();
  const { flags } = useRootData().config;
  return (
    <>
      {flags.offersCustomsBrokerage && <FeatureCard icon={<Sparkles />} title={t("services.china.customs.title")} body={t("services.china.customs.body")} />}
      {flags.offersInsurance && <FeatureCard icon={<Sparkles />} title={t("services.china.insurance.title")} body={t("services.china.insurance.body")} />}
      {flags.offersDoorToDoor && <FeatureCard icon={<Sparkles />} title={t("services.china.doorToDoor.title")} body={t("services.china.doorToDoor.body")} />}
    </>
  );
}

function ChinaQuoteLines() {
  const { t } = useTranslation();
  const { flags } = useRootData().config;
  const lines = [...(t("services.china.quoteLines", { returnObjects: true }) as string[])];
  if (flags.offersInsurance) lines.splice(3, 0, t("services.china.quoteLineInsurance"));
  if (flags.offersDoorToDoor) lines.push(t("services.china.quoteLineFinalDelivery"));
  return (
    <div className="mt-10 rounded-card border border-sand-200 bg-white p-6 shadow-card sm:p-8">
      <h3 className="text-lg font-bold">{t("services.china.quoteLinesTitle")}</h3>
      <ul className="mt-5 flex flex-wrap gap-2">
        {lines.map((l, i) => (
          <li key={l} className="inline-flex items-center gap-2 rounded-full border border-sand-200 bg-sand-50 px-3.5 py-1.5 text-sm font-medium text-ink-900">
            <span className="flex size-5 items-center justify-center rounded-full bg-ink-900 text-[10px] font-bold text-saffron-400">{i + 1}</span>
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ThreePlServices() {
  const { t } = useTranslation();
  return (
    <Section>
      <SectionHeading eyebrow={t("services.threePl.eyebrow")} title={t("services.threePl.servicesTitle")} />
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {THREEPL_SERVICES.map((s, i) => (
          <li key={s} className="group flex flex-col gap-2 rounded-card border border-sand-200 bg-white p-5 shadow-card transition hover:-translate-y-1 hover:border-saffron-200 hover:shadow-lift">
            <span className="font-display text-sm font-extrabold text-saffron-600">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="text-base font-bold">{t(`services.threePlServices.${s}`)}</h3>
            <p className="text-sm text-muted-foreground">{t(`services.threePlServiceBodies.${s}`)}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ThreePlPricing() {
  const { t } = useTranslation();
  const units = t("services.threePl.units", { returnObjects: true }) as string[];
  return (
    <Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-card border border-sand-200 bg-white p-6 shadow-card sm:p-8">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-700 ring-1 ring-saffron-200">
            <CircleDollarSign className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-2xl font-bold">{t("services.threePl.unitsTitle")}</h2>
          <p className="mt-2 text-muted-foreground">{t("services.threePl.unitsBody")}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {units.map((u) => (
              <li key={u} className="rounded-full bg-ink-50 px-3 py-1.5 text-sm font-medium text-ink-800">
                {u}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative overflow-hidden rounded-card bg-ink-900 p-6 text-white sm:p-8">
          <div className="pattern-stars absolute inset-0" aria-hidden="true" />
          <div className="relative flex h-full flex-col items-start gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-saffron-500 text-ink-900">
              <Clock className="size-6" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-bold text-white">{t("services.threePl.ratesTitle")}</h2>
            <p className="text-ink-200">{t("services.threePl.ratesEmpty")}</p>
            <Button asChild className="mt-auto">
              <a href="#enquiry">{t("services.threePl.ratesCta")}</a>
            </Button>
          </div>
        </div>
      </div>
    </Section>
  );
}

function VaServices({ packages }: { packages?: ServiceContent["packages"] }) {
  const { t } = useTranslation();
  const pkg = (m: (typeof VA_PRICING_MODELS)[number]) => {
    const c = packages?.find((p) => p.model === m);
    return c ?? { title: t(`services.va.packages.${m}.title`), body: t(`services.va.packages.${m}.body`), items: t(`services.va.packages.${m}.items`, { returnObjects: true }) as string[] };
  };
  return (
    <>
      <Section>
        <SectionHeading eyebrow={t("services.va.eyebrow")} title={t("services.va.servicesTitle")} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {VA_SERVICES.map((s) => (
            <FeatureCard key={s} icon={<Sparkles />} title={t(`services.vaServices.${s}`)} body={t(`services.vaServiceBodies.${s}`)} />
          ))}
        </div>
      </Section>
      <Section tone="navy">
        <SectionHeading tone="light" align="center" title={t("services.va.packagesTitle")} body={t("services.va.packagesBody")} />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {VA_PRICING_MODELS.map((m, i) => (
            <div
              key={m}
              className={cn(
                "relative flex flex-col gap-4 rounded-card border p-7",
                i === 0 ? "border-saffron-500 bg-white text-ink-900 shadow-2xl md:-translate-y-3" : "border-white/10 bg-white/5 text-white backdrop-blur",
              )}
            >
              <h3 className={cn("text-xl font-bold", i !== 0 && "text-white")}>{pkg(m).title}</h3>
              <p className={cn("text-sm", i === 0 ? "text-muted-foreground" : "text-ink-200")}>{pkg(m).body}</p>
              <p className={cn("font-display text-2xl font-extrabold", i === 0 ? "text-ink-900" : "text-saffron-400")}>{t("services.va.packagePrice")}</p>
              <ul className="flex flex-col gap-2.5">
                {pkg(m).items.map((item) => (
                  <li key={item} className={cn("flex items-start gap-2 text-sm", i === 0 ? "text-body" : "text-ink-100")}>
                    <Check className={cn("mt-0.5 size-4 shrink-0", i === 0 ? "text-teal-600" : "text-saffron-400")} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button asChild variant={i === 0 ? "primary" : "ghostLight"} className="mt-auto">
                <a href="#enquiry">{t("services.va.packageCta")}</a>
              </Button>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
