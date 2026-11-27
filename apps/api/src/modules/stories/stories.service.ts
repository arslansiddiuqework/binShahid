import { parseVideoUrl, type PublicStory, type StoryInput, type StoryService, type StoryVideo } from "@binshahid/shared/schemas";
import type { Country } from "@binshahid/shared/enums";
import { trusted } from "mongoose";
import type { StorageProvider } from "../../adapters/storage/types.ts";
import { cacheKey, type Cache } from "../../lib/cache.ts";
import { badRequest, conflict, notFound } from "../../lib/errors.ts";
import { changedFields, recordAudit } from "../audit/audit.service.ts";
import { MediaModel } from "../media/media.model.ts";
import { StoryModel } from "./story.model.ts";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface LeanStory {
  _id: unknown;
  slug: string;
  title: string;
  clientName: string;
  showClientName: boolean;
  country?: Country;
  service: StoryService;
  summary: string;
  body: string;
  video?: StoryVideo;
  screenshots: { media: unknown; alt: string; caption: string }[];
}

const toPublic = (s: LeanStory): PublicStory => ({
  slug: s.slug,
  title: s.title,
  clientName: s.showClientName ? s.clientName : null,
  country: s.country ?? null,
  service: s.service,
  summary: s.summary,
  body: s.body,
  video: s.video ? { provider: s.video.provider, videoId: s.video.videoId } : null,
  screenshots: s.screenshots.map((sc, i) => ({ path: `/v1/public/success-stories/${s.slug}/screenshots/${i}`, alt: sc.alt, caption: sc.caption })),
});

/** Client Success Stories (T1.27). Public reads cached; admin writes audited and clear the cache. */
export function createStoriesService(cache: Cache, storage: StorageProvider) {
  const published = () =>
    cache.getOrSet(cacheKey("stories", "published"), 300, async () => (await StoryModel.find({ status: "published" }).sort({ order: 1, createdAt: -1 }).lean()) as unknown as LeanStory[]);

  /** Input → stored fields: video URL parsed; screenshots must be images from the media library. */
  async function toDoc(input: StoryInput, adminId: string) {
    const ids = input.screenshots.map((s) => s.mediaId);
    if (ids.length) {
      const media = await MediaModel.find({ _id: trusted({ $in: ids }) }, { contentType: 1 }).lean();
      const images = new Set(media.filter((m) => IMAGE_TYPES.has(m.contentType)).map((m) => String(m._id)));
      if (ids.some((id) => !images.has(id))) throw badRequest("Screenshots must be images from the media library.");
    }
    return {
      title: input.title,
      slug: input.slug,
      clientName: input.clientName,
      showClientName: input.showClientName,
      country: input.country || undefined,
      service: input.service,
      summary: input.summary,
      body: input.body,
      video: input.videoUrl ? (parseVideoUrl(input.videoUrl) ?? undefined) : undefined,
      screenshots: input.screenshots.map((s) => ({ media: s.mediaId, alt: s.alt, caption: s.caption })),
      consent: { confirmed: input.consent.confirmed, date: input.consent.date ? new Date(`${input.consent.date}T00:00:00Z`) : undefined, reference: input.consent.reference },
      status: input.status,
      order: input.order,
      updatedBy: adminId,
    };
  }

  const slugTaken = (err: unknown) => (err as { code?: number }).code === 11000;

  return {
    async listPublic(): Promise<PublicStory[]> {
      return (await published()).map(toPublic);
    },

    async getPublic(slug: string): Promise<PublicStory | null> {
      const s = (await published()).find((x) => x.slug === slug);
      return s ? toPublic(s) : null;
    },

    /** Screenshot bytes for a published story only — the bucket itself stays private. */
    async screenshot(slug: string, index: number): Promise<{ body: Buffer; contentType: string } | null> {
      const s = (await published()).find((x) => x.slug === slug);
      const shot = s?.screenshots[index];
      if (!shot) return null;
      const media = await MediaModel.findById(String(shot.media)).lean();
      if (!media || !IMAGE_TYPES.has(media.contentType)) return null;
      return storage.get(media.storageKey);
    },

    async adminList() {
      return (await StoryModel.find().sort({ order: 1, createdAt: -1 })).map((s) => s.toJSON());
    },

    async create(input: StoryInput, adminId: string) {
      try {
        const doc = await StoryModel.create(await toDoc(input, adminId));
        await cache.invalidate(cacheKey("stories"));
        await recordAudit({ actor: adminId, entity: "success_story", entityId: String(doc._id), action: "create", diff: { title: input.title, status: input.status } });
        return doc.toJSON();
      } catch (err) {
        if (slugTaken(err)) throw conflict("That URL slug is already used by another story.");
        throw err;
      }
    },

    async update(id: string, input: StoryInput, adminId: string) {
      const before = await StoryModel.findById(id).lean();
      if (!before) throw notFound("Story not found");
      try {
        const doc = await StoryModel.findByIdAndUpdate(id, await toDoc(input, adminId), { returnDocument: "after", runValidators: true });
        await cache.invalidate(cacheKey("stories"));
        const { title, slug, status, showClientName } = before;
        await recordAudit({
          actor: adminId,
          entity: "success_story",
          entityId: id,
          action: before.status !== input.status ? "status_change" : "update",
          diff: changedFields({ title, slug, status, showClientName, consentConfirmed: before.consent?.confirmed }, { title: input.title, slug: input.slug, status: input.status, showClientName: input.showClientName, consentConfirmed: input.consent.confirmed }),
        });
        return doc!.toJSON();
      } catch (err) {
        if (slugTaken(err)) throw conflict("That URL slug is already used by another story.");
        throw err;
      }
    },

    async remove(id: string, adminId: string) {
      const doc = await StoryModel.findByIdAndDelete(id);
      if (!doc) throw notFound("Story not found");
      await cache.invalidate(cacheKey("stories"));
      await recordAudit({ actor: adminId, entity: "success_story", entityId: id, action: "delete", diff: { title: doc.title } });
    },
  };
}

export type StoriesService = ReturnType<typeof createStoriesService>;
