import { data, Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import type { Route } from "./+types/story";
import i18n from "~/i18n";
import { CtaBand, PageHero, Section } from "~/components/sections/sections";
import { StoriesDisclaimer, StoryMeta, StoryScreenshots, StoryVideoPlayer } from "~/components/sections/stories";
import { storiesApi } from "~/lib/api.server";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export async function loader({ params }: Route.LoaderArgs) {
  const story = await storiesApi.get(params.slug);
  if (!story) throw data("Not found", { status: 404 });
  return { story };
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  if (!loaderData) return [{ title: i18n.t("notFound.metaTitle") }];
  const { story } = loaderData;
  return pageMeta({ title: i18n.t("stories.storyMetaTitle", { title: story.title }), description: story.summary.slice(0, 200), path: `${PATHS.stories}/${story.slug}`, site: rootSite(matches), image: "stories", breadcrumbs: [{ name: i18n.t("stories.navLabel"), path: PATHS.stories }, { name: story.title }] });
}

/** One success story: inline video, screenshots and the results disclaimer (STORY-01, STORY-05). */
export default function Story({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { story } = loaderData;
  const paragraphs = story.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <>
      <PageHero
        crumbs={[{ label: t("nav.home"), to: "/" }, { label: t("stories.navLabel"), to: PATHS.stories }, { label: story.title }]}
        eyebrow={t(`stories.services.${story.service}`)}
        title={story.title}
        intro={story.summary}
      />
      <Section>
        <div className="mx-auto flex max-w-3xl flex-col gap-8">
          <div className="flex flex-col gap-2">
            <StoryMeta story={story} />
            {story.clientName && <p className="text-sm font-semibold text-ink-700">{t("stories.client", { name: story.clientName })}</p>}
          </div>
          {story.video && <StoryVideoPlayer video={story.video} title={story.title} />}
          {paragraphs.length > 0 && (
            <div className="flex flex-col gap-4 text-body">
              {paragraphs.map((p) => (
                <p key={p.slice(0, 40)}>{p}</p>
              ))}
            </div>
          )}
          {story.screenshots.length > 0 && (
            <div className="flex flex-col gap-4">
              <h2 className="text-xl font-bold">{t("stories.screenshotsTitle")}</h2>
              <StoryScreenshots story={story} />
            </div>
          )}
          <StoriesDisclaimer />
          <Link to={PATHS.stories} className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-saffron-700 hover:underline">
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /> {t("stories.back")}
          </Link>
        </div>
      </Section>
      <CtaBand />
    </>
  );
}
