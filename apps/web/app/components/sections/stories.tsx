import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, Images, MapPin, Play } from "lucide-react";
import { videoEmbedUrl, type PublicStory, type StoryVideo } from "@binshahid/shared/schemas";
import { Badge } from "~/components/ui/badge";
import { useRootData } from "~/lib/root-data";
import { PATHS } from "~/lib/site";
import { Disclaimer } from "./sections";

/** STORY-05: shown wherever stories appear. */
export function StoriesDisclaimer({ className }: { className?: string }) {
  const { t } = useTranslation();
  return <Disclaimer className={className}>{t("disclaimer.stories")}</Disclaimer>;
}

/**
 * Plays inline (STORY-01). The provider's iframe loads only after the visitor presses play, so no
 * third-party requests are made until then (privacy + page speed).
 */
export function StoryVideoPlayer({ video, title }: { video: StoryVideo; title: string }) {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink-950">
        <iframe
          src={`${videoEmbedUrl(video)}&autoplay=1`}
          title={t("stories.videoTitle", { title })}
          className="absolute inset-0 size-full"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
        />
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-ink-800 to-ink-950 text-white"
      aria-label={t("stories.play", { title })}
    >
      <span className="pattern-stars absolute inset-0 opacity-40" aria-hidden="true" />
      <span className="relative flex size-16 items-center justify-center rounded-full bg-saffron-500 text-ink-900 shadow-lg transition group-hover:scale-110">
        <Play className="ms-1 size-7" aria-hidden="true" />
      </span>
      <span className="absolute bottom-3 start-4 text-xs text-ink-200">{t(`stories.provider.${video.provider}`)}</span>
    </button>
  );
}

export function StoryScreenshots({ story }: { story: PublicStory }) {
  const { config } = useRootData();
  if (!story.screenshots.length) return null;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {story.screenshots.map((s) => (
        <li key={s.path}>
          <figure className="overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-card">
            <a href={`${config.apiUrl}${s.path}`} target="_blank" rel="noopener noreferrer">
              <img src={`${config.apiUrl}${s.path}`} alt={s.alt} loading="lazy" decoding="async" className="aspect-[4/3] w-full bg-sand-100 object-contain" />
            </a>
            {s.caption && <figcaption className="px-4 py-2.5 text-sm text-muted-foreground">{s.caption}</figcaption>}
          </figure>
        </li>
      ))}
    </ul>
  );
}

export function StoryMeta({ story }: { story: PublicStory }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone="navy">{t(`stories.services.${story.service}`)}</Badge>
      {story.country && (
        <Badge tone="neutral">
          <MapPin className="size-3" aria-hidden="true" /> {t(`country.${story.country}`)}
        </Badge>
      )}
    </div>
  );
}

export function StoryCard({ story }: { story: PublicStory }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  const cover = story.screenshots[0];
  return (
    <article className="flex flex-col overflow-hidden rounded-card border border-sand-200 bg-white shadow-card">
      {story.video ? (
        <StoryVideoPlayer video={story.video} title={story.title} />
      ) : cover ? (
        <img src={`${config.apiUrl}${cover.path}`} alt={cover.alt} loading="lazy" decoding="async" className="aspect-video w-full bg-sand-100 object-cover" />
      ) : null}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <StoryMeta story={story} />
        <h3 className="text-lg font-bold leading-snug">
          <Link to={`${PATHS.stories}/${story.slug}`} className="hover:text-saffron-700">
            {story.title}
          </Link>
        </h3>
        {story.clientName && <p className="text-sm font-semibold text-ink-700">{story.clientName}</p>}
        <p className="text-sm leading-relaxed text-muted-foreground">{story.summary}</p>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-sand-200 pt-3 text-sm">
          {story.screenshots.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Images className="size-4" aria-hidden="true" /> {t("stories.screenshotCount", { count: story.screenshots.length })}
            </span>
          ) : (
            <span />
          )}
          <Link to={`${PATHS.stories}/${story.slug}`} className="inline-flex items-center gap-1 font-semibold text-saffron-700 hover:underline" aria-label={t("stories.readAria", { title: story.title })}>
            {t("stories.read")} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
