import { data } from "react-router";
import { useTranslation } from "react-i18next";
import type { Route } from "./+types/legal";
import i18n from "~/i18n";
import { PageHero, Section } from "~/components/sections/sections";
import { Badge } from "~/components/ui/badge";
import { RichText } from "~/components/sections/rich-text";
import { cmsContent } from "~/lib/api.server";
import type { LegalContent } from "@binshahid/shared/schemas";
import { pageMeta, rootSite } from "~/lib/seo";
import { LEGAL_PAGES, PATHS, type LegalPage } from "~/lib/site";

export async function loader({ params }: Route.LoaderArgs) {
  const page = params.page as LegalPage;
  if (!LEGAL_PAGES.includes(page)) throw data("Not found", { status: 404 });
  return { page, content: await cmsContent<LegalContent>("pages", page) };
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  if (!loaderData) return [{ title: i18n.t("notFound.metaTitle") }];
  return pageMeta({ title: `${loaderData.content?.title ?? i18n.t(`legal.pages.${loaderData.page}.title`)} | BinShahid Nexus`, description: i18n.t(`legal.pages.${loaderData.page}.metaDescription`), path: `${PATHS.legal}/${loaderData.page}`, site: rootSite(matches), breadcrumbs: [{ name: loaderData.content?.title ?? i18n.t(`legal.pages.${loaderData.page}.title`) }] });
}

/** Legal pages (PAGE-07) — drafts until the client's adviser supplies the text. */
export default function Legal({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const k = `legal.pages.${loaderData.page}`;
  // CMS content (T1.01) with en.json fallback; "draft" stays until the adviser's text is approved.
  const cms = loaderData.content;
  const title = cms?.title ?? t(`${k}.title`);
  const draft = cms?.draft ?? true;
  const body = t(`${k}.body`, { returnObjects: true }) as string[];
  return (
    <>
      <PageHero crumbs={[{ label: t("nav.home"), to: "/" }, { label: title }]} title={title}>
        {draft && (
          <div className="flex items-center gap-3">
            <Badge tone="saffron">{t("legal.draft")}</Badge>
            <span className="text-sm text-ink-300">{t("legal.updated")}</span>
          </div>
        )}
      </PageHero>
      <Section>
        <article className="mx-auto flex max-w-3xl flex-col gap-5 rounded-[1.75rem] border border-sand-200 bg-white p-6 shadow-card sm:p-10">
          {draft && <p className="rounded-xl bg-saffron-50 px-4 py-3 text-sm text-saffron-700">{t("legal.draftNote")}</p>}
          {cms ? (
            <RichText html={cms.bodyHtml} />
          ) : (
            body.map((p) => (
              <p key={p} className="leading-relaxed text-body">
                {p}
              </p>
            ))
          )}
        </article>
      </Section>
    </>
  );
}
