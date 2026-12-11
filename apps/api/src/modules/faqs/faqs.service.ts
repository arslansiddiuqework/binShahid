import { trusted } from "mongoose";
import { RETIRED_SERVICES, type Country } from "@binshahid/shared/enums";
import type { FaqCategory, FaqInput, PublicFaq } from "@binshahid/shared/schemas";
import { cacheKey, type Cache } from "../../lib/cache.ts";
import { notFound } from "../../lib/errors.ts";
import { changedFields, recordAudit } from "../audit/audit.service.ts";
import { FaqModel } from "./faq.model.ts";

interface LeanFaq {
  _id: unknown;
  question: string;
  answer: string;
  category: FaqCategory;
  countries: Country[];
}

/** FAQ library (T1.04, AI-02). Public reads are cached; every admin change clears the cache and is audited. */
export function createFaqsService(cache: Cache) {
  const toPublic = (f: LeanFaq): PublicFaq => ({ id: String(f._id), question: f.question, answer: f.answer, category: f.category });

  async function publishedAll(): Promise<LeanFaq[]> {
    return cache.getOrSet(cacheKey("faqs", "published"), 300, async () => (await FaqModel.find({ status: "published", category: trusted({ $nin: [...RETIRED_SERVICES] }) }).sort({ category: 1, order: 1, createdAt: 1 }).lean()) as unknown as LeanFaq[]);
  }

  return {
    async listPublic(q: { category?: FaqCategory | undefined; country?: Country | undefined }): Promise<PublicFaq[]> {
      return (await publishedAll()).filter((f) => (!q.category || f.category === q.category) && (!q.country || f.countries.includes(q.country))).map(toPublic);
    },

    /** Simple keyword search over published FAQs — used by the AI tool `search_faqs` (AI-06). */
    async search(query: string, country?: Country, limit = 5): Promise<PublicFaq[]> {
      const words = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
      if (!words.length) return [];
      const scored = (await publishedAll())
        .filter((f) => !country || f.countries.includes(country))
        .map((f) => {
          const text = `${f.question} ${f.answer}`.toLowerCase();
          const q = f.question.toLowerCase();
          return { f, score: words.reduce((s, w) => s + (text.includes(w) ? 1 : 0) + (q.includes(w) ? 1 : 0), 0) };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      return scored.slice(0, limit).map((x) => toPublic(x.f));
    },

    async adminList() {
      return (await FaqModel.find().sort({ category: 1, order: 1, createdAt: 1 })).map((f) => f.toJSON());
    },

    async create(input: FaqInput, adminId: string) {
      const doc = await FaqModel.create({ ...input, lastReviewedAt: new Date(), reviewedBy: adminId });
      await cache.invalidate(cacheKey("faqs"));
      await recordAudit({ actor: adminId, entity: "faq", entityId: String(doc._id), action: "create", diff: { question: input.question, status: input.status } });
      return doc.toJSON();
    },

    async update(id: string, input: FaqInput, adminId: string) {
      const before = await FaqModel.findById(id).lean();
      if (!before) throw notFound("FAQ not found");
      const doc = await FaqModel.findByIdAndUpdate(id, { ...input, lastReviewedAt: new Date(), reviewedBy: adminId }, { returnDocument: "after", runValidators: true });
      await cache.invalidate(cacheKey("faqs"));
      const { question, answer, category, countries, status, order } = before;
      await recordAudit({ actor: adminId, entity: "faq", entityId: id, action: before.status !== input.status ? "status_change" : "update", diff: changedFields({ question, answer, category, countries, status, order }, input as unknown as Record<string, unknown>) });
      return doc!.toJSON();
    },

    async remove(id: string, adminId: string) {
      const doc = await FaqModel.findByIdAndDelete(id);
      if (!doc) throw notFound("FAQ not found");
      await cache.invalidate(cacheKey("faqs"));
      await recordAudit({ actor: adminId, entity: "faq", entityId: id, action: "delete", diff: { question: doc.question } });
    },
  };
}

export type FaqsService = ReturnType<typeof createFaqsService>;
