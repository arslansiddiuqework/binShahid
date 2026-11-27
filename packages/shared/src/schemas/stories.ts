import { z } from "zod";
import { COUNTRIES, type Country } from "../enums.ts";
import { slugSchema } from "./catalogue.ts";
import { msg, requiredText } from "./common.ts";

/**
 * Client Success Stories (STORY-01..05, updated scope §1). Published only with the client's written
 * consent; videos are YouTube/Vimeo embeds at launch (Q-18); screenshots come from the media library.
 */
export const STORY_SERVICES = ["wholesale", "fba_fbn", "china", "3pl", "va", "private_label_amazon", "private_label_noon"] as const;
export type StoryService = (typeof STORY_SERVICES)[number];
export const STORY_STATUSES = ["draft", "published"] as const;
export type StoryStatus = (typeof STORY_STATUSES)[number];
export const VIDEO_PROVIDERS = ["youtube", "vimeo"] as const;
export type VideoProvider = (typeof VIDEO_PROVIDERS)[number];
export const MAX_STORY_SCREENSHOTS = 8;

export interface StoryVideo {
  provider: VideoProvider;
  videoId: string;
}

/**
 * Accepts the usual YouTube/Vimeo share and watch URLs and returns the provider + id, or null.
 * Only these two hosts are allowed so the site never embeds arbitrary iframes (STORY-03).
 */
export function parseVideoUrl(input: string): StoryVideo | null {
  // Host must follow "https://" directly (no user-info, no look-alike domains), then path/query/fragment.
  const m = /^https:\/\/(?:www\.|m\.)?(youtu\.be|youtube\.com|youtube-nocookie\.com|vimeo\.com|player\.vimeo\.com)(\/[^?#\s]*)?(\?[^#\s]*)?(#\S*)?$/i.exec(input.trim());
  if (!m) return null;
  const host = (m[1] as string).toLowerCase();
  const path = m[2] ?? "/";
  const query = m[3] ?? "";
  const yt = /^[\w-]{11}$/;
  if (host === "youtu.be") {
    const id = path.slice(1);
    return yt.test(id) ? { provider: "youtube", videoId: id } : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const id = /[?&]v=([\w-]{11})(?:&|$)/.exec(query)?.[1] ?? /^\/(?:embed|shorts|live)\/([\w-]{11})(?:\/|$)/.exec(path)?.[1] ?? "";
    return yt.test(id) ? { provider: "youtube", videoId: id } : null;
  }
  const id = /^\/(?:video\/)?(\d{6,12})(?:\/|$)/.exec(path)?.[1];
  return id ? { provider: "vimeo", videoId: id } : null;
}

/** Privacy-enhanced embed URL (no tracking cookies until play where the provider supports it). */
export function videoEmbedUrl(v: StoryVideo): string {
  return v.provider === "youtube" ? `https://www.youtube-nocookie.com/embed/${v.videoId}?rel=0` : `https://player.vimeo.com/video/${v.videoId}?dnt=1`;
}

const objectId = z.string().regex(/^[a-f\d]{24}$/i, { error: msg.invalidChoice });
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "validation.date" });

export const storyScreenshotSchema = z.object({
  mediaId: objectId,
  alt: requiredText(250),
  caption: z.string().trim().max(200, { error: msg.tooLong }),
});

export const storyInputSchema = z
  .object({
    title: z.string().trim().min(5, { error: msg.required }).max(120, { error: msg.tooLong }),
    slug: slugSchema,
    clientName: requiredText(120),
    /** STORY-04: the client's name can be hidden on the website. */
    showClientName: z.boolean(),
    country: z.enum(COUNTRIES).or(z.literal("")),
    service: z.enum(STORY_SERVICES, { error: msg.invalidChoice }),
    summary: z.string().trim().min(20, { error: msg.required }).max(400, { error: msg.tooLong }),
    body: z.string().trim().max(3000, { error: msg.tooLong }),
    videoUrl: z
      .string()
      .trim()
      .max(300, { error: msg.tooLong })
      .refine((v) => v === "" || parseVideoUrl(v) !== null, { error: "validation.videoUrl" }),
    screenshots: z.array(storyScreenshotSchema).max(MAX_STORY_SCREENSHOTS, { error: msg.tooLong }),
    consent: z.object({
      confirmed: z.boolean(),
      date: isoDate.or(z.literal("")),
      reference: z.string().trim().max(200, { error: msg.tooLong }),
    }),
    status: z.enum(STORY_STATUSES),
    order: z.number().int().min(0).max(999),
  })
  .superRefine((s, ctx) => {
    if (s.videoUrl === "" && s.screenshots.length === 0) ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "validation.storyMedia" });
    // STORY-04: no written consent on record → can't be published.
    if (s.status === "published" && !(s.consent.confirmed && s.consent.date && s.consent.reference)) {
      ctx.addIssue({ code: "custom", path: ["consent", "confirmed"], message: "validation.storyConsent" });
    }
  });
export type StoryInput = z.infer<typeof storyInputSchema>;

export interface PublicStory {
  slug: string;
  title: string;
  /** Null when the client asked for their name to be hidden. */
  clientName: string | null;
  country: Country | null;
  service: StoryService;
  summary: string;
  body: string;
  video: StoryVideo | null;
  /** `path` is relative to the API origin: `/v1/public/success-stories/<slug>/screenshots/<n>`. */
  screenshots: { path: string; alt: string; caption: string }[];
}
