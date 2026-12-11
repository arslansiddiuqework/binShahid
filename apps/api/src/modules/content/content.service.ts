import { trusted } from "mongoose";
import { pageSchemaFor, SERVICE_KEYS, serviceContentSchema, type PageKey, type ServiceKey } from "@binshahid/shared/schemas";
import { cacheKey, type Cache } from "../../lib/cache.ts";
import { sanitizeRichText } from "../../lib/sanitize.ts";
import { changedFields, recordAudit } from "../audit/audit.service.ts";
import { PageModel, ServiceContentModel } from "./content.models.ts";

/** Sanitises every `...Html` field (TECH-03). */
function sanitizeHtmlFields<T extends Record<string, unknown>>(content: T): T {
  return Object.fromEntries(Object.entries(content).map(([k, v]) => [k, k.endsWith("Html") && typeof v === "string" ? sanitizeRichText(v) : v])) as T;
}

/** CMS for service pages, About and legal pages (T1.01). Public reads cached; edits audited. */
export function createContentService(cache: Cache) {
  return {
    async publicService(key: ServiceKey) {
      return cache.getOrSet(cacheKey("content", "service", key), 300, async () => {
        const doc = await ServiceContentModel.findOne({ key, published: true }).lean();
        return doc ? (doc.content as Record<string, unknown>) : null;
      });
    },
    async publicPage(key: PageKey) {
      return cache.getOrSet(cacheKey("content", "page", key), 300, async () => {
        const doc = await PageModel.findOne({ key, published: true }).lean();
        return doc ? (doc.content as Record<string, unknown>) : null;
      });
    },

    async adminList() {
      const [services, pages] = await Promise.all([ServiceContentModel.find({ key: trusted({ $in: [...SERVICE_KEYS] }) }).sort({ key: 1 }), PageModel.find().sort({ key: 1 })]);
      return { services: services.map((d) => d.toJSON()), pages: pages.map((d) => d.toJSON()) };
    },

    async updateService(key: ServiceKey, input: unknown, adminId: string) {
      const content = sanitizeHtmlFields(serviceContentSchema.parse(input) as Record<string, unknown>) as ReturnType<typeof serviceContentSchema.parse>;
      const before = await ServiceContentModel.findOne({ key }).lean();
      await ServiceContentModel.updateOne({ key }, { $set: { content, updatedBy: adminId } }, { upsert: true });
      await cache.invalidate(cacheKey("content", "service", key));
      await recordAudit({ actor: adminId, entity: "service", entityId: key, action: "update", diff: changedFields(before?.content as Record<string, unknown>, content) });
      return content;
    },

    async updatePage(key: PageKey, input: unknown, adminId: string) {
      const content = sanitizeHtmlFields(pageSchemaFor(key).parse(input) as Record<string, unknown>);
      const before = await PageModel.findOne({ key }).lean();
      await PageModel.updateOne({ key }, { $set: { content, updatedBy: adminId } }, { upsert: true });
      await cache.invalidate(cacheKey("content", "page", key));
      await recordAudit({ actor: adminId, entity: "page", entityId: key, action: "update", diff: changedFields(before?.content as Record<string, unknown>, content) });
      return content;
    },
  };
}

export type ContentService = ReturnType<typeof createContentService>;
