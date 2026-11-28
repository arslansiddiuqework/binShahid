import { useTranslation } from "react-i18next";
import { CheckCircle2, Eye, ShieldCheck, Target, UserRound } from "lucide-react";
import { COUNTRIES, COUNTRY_CURRENCY } from "@binshahid/shared/enums";
import type { Route } from "./+types/about";
import i18n from "~/i18n";
import { Flag } from "~/components/layout/country-selector";
import { CtaBand, Eyebrow, PageHero, Section, SectionHeading } from "~/components/sections/sections";
import { RichText } from "~/components/sections/rich-text";
import { cmsContent } from "~/lib/api.server";
import type { AboutContent } from "@binshahid/shared/schemas";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";
import { KeyFiguresBand } from "~/components/sections/extras";

export async function loader() {
  return { content: await cmsContent<AboutContent>("pages", "about") };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("about.metaTitle"), description: i18n.t("about.metaDescription"), path: PATHS.about, site: rootSite(matches), image: "about", breadcrumbs: [{ name: i18n.t("nav.about") }] });
}

const VALUE_ICONS = [Eye, Target, ShieldCheck];

export default function About({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  // CMS content (T1.01) with en.json fallback.
  const cms = loaderData.content;
  const profile = t("about.profileBody", { returnObjects: true }) as string[];
  const capabilities = cms?.capabilities ?? (t("about.capabilities", { returnObjects: true }) as string[]);
  const values = t("about.values", { returnObjects: true }) as { title: string; body: string }[];

  return (
    <>
      <PageHero crumbs={[{ label: t("nav.home"), to: "/" }, { label: t("nav.about") }]} eyebrow={t("about.eyebrow")} title={cms?.title ?? t("about.title")} intro={cms?.intro ?? t("about.intro")} />

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div className="flex flex-col gap-5">
            <SectionHeading eyebrow={t("about.eyebrow")} title={t("about.profileTitle")} />
            {cms ? (
              <RichText html={cms.profileHtml} className="text-lg" />
            ) : (
              profile.map((p) => (
                <p key={p} className="text-lg leading-relaxed text-body">
                  {p}
                </p>
              ))
            )}
          </div>
          <div className="grid gap-4">
            {values.map((v, i) => {
              const Icon = VALUE_ICONS[i] ?? Eye;
              return (
                <div key={v.title} className="flex gap-4 rounded-card border border-sand-200 bg-white p-5 shadow-card">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-saffron-400">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-bold">{v.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{v.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      {/* Founder (PAGE-01) */}
      <Section tone="white">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] border border-sand-200 bg-sand-50 p-6 sm:p-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div role="img" aria-label={t("about.founderPhotoAlt")} className="relative mx-auto flex aspect-[4/5] w-full max-w-xs items-end justify-center overflow-hidden rounded-[1.5rem] bg-gradient-to-b from-ink-800 to-ink-950">
            <div className="pattern-stars absolute inset-0" aria-hidden="true" />
            <UserRound className="relative mb-10 size-40 text-ink-600" strokeWidth={1} aria-hidden="true" />
            <span className="absolute bottom-4 start-4 rounded-full bg-white/10 px-3 py-1 text-[11px] text-ink-200 backdrop-blur">{t("common.placeholderImage")}</span>
          </div>
          <div className="flex flex-col gap-4">
            <Eyebrow>{t("about.founderEyebrow")}</Eyebrow>
            <h2 className="text-3xl font-extrabold">{cms?.founderName ?? t("about.founderName")}</h2>
            <p className="font-semibold text-saffron-700">{cms?.founderRole ?? t("about.founderRole")}</p>
            {cms ? <RichText html={cms.founderBioHtml} className="text-lg" /> : <p className="text-lg leading-relaxed text-body">{t("about.founderBio")}</p>}
          </div>
        </div>
        {/* A6: key figures (admin-entered, or the built-in neutral facts) */}
        <div className="mt-10">
          <KeyFiguresBand />
        </div>
      </Section>

      {/* Capabilities */}
      <Section>
        <div className="grid gap-12 lg:grid-cols-2">
          <SectionHeading eyebrow={t("about.capabilitiesEyebrow")} title={t("about.capabilitiesTitle")} />
          <ul className="grid gap-3">
            {capabilities.map((c) => (
              <li key={c} className="flex items-start gap-3 rounded-2xl border border-sand-200 bg-white p-4 shadow-card">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-teal-600" aria-hidden="true" />
                <span className="text-body">{c}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* Markets */}
      <Section tone="navy">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <SectionHeading tone="light" title={t("about.marketsTitle")} body={t("about.marketsBody")} />
          <div className="grid gap-4 sm:grid-cols-2">
            {COUNTRIES.map((c) => (
              <div key={c} className="flex flex-col gap-3 rounded-card border border-white/10 bg-white/5 p-6 backdrop-blur">
                <Flag country={c} className="h-7 w-10 rounded-md" />
                <p className="font-display text-lg font-bold text-white">{t(`country.${c}_long`)}</p>
                <p className="text-sm text-ink-200">{COUNTRY_CURRENCY[c]}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
