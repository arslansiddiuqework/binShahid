import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Clapperboard } from "lucide-react";
import type { Route } from "./+types/stories";
import i18n from "~/i18n";
import { CtaBand, PageHero, Section } from "~/components/sections/sections";
import { StoriesDisclaimer, StoryCard } from "~/components/sections/stories";
import { Button } from "~/components/ui/button";
import { storiesApi } from "~/lib/api.server";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export async function loader() {
  return { stories: await storiesApi.list() };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("stories.metaTitle"), description: i18n.t("stories.metaDescription"), path: PATHS.stories, site: rootSite(matches), image: "stories", breadcrumbs: [{ name: i18n.t("stories.navLabel") }] });
}

/** Client Success Stories (STORY-01, STORY-05): published stories only, with the results disclaimer. */
export default function Stories({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { stories } = loaderData;
  return (
    <>
      <PageHero crumbs={[{ label: t("nav.home"), to: "/" }, { label: t("stories.navLabel") }]} eyebrow={t("stories.eyebrow")} title={t("stories.title")} intro={t("stories.intro")} />
      <Section>
        <StoriesDisclaimer className="mb-8" />
        {stories.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {stories.map((s) => (
              <StoryCard key={s.slug} story={s} />
            ))}
          </div>
        ) : (
          <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-[2rem] border border-sand-200 bg-white p-10 text-center shadow-card">
            <span className="flex size-16 items-center justify-center rounded-full bg-saffron-50 text-saffron-700">
              <Clapperboard className="size-8" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-bold">{t("stories.emptyTitle")}</h2>
            <p className="text-muted-foreground">{t("stories.emptyBody")}</p>
            <Button asChild>
              <Link to={PATHS.contact}>{t("nav.contact")}</Link>
            </Button>
          </div>
        )}
      </Section>
      <CtaBand />
    </>
  );
}
