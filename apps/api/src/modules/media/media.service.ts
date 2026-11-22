import { randomUUID } from "node:crypto";
import { MEDIA_TYPES, type MediaType } from "@binshahid/shared/schemas";
import type { StorageProvider } from "../../adapters/storage/types.ts";
import { badRequest, notFound } from "../../lib/errors.ts";
import { MediaModel } from "./media.model.ts";
import { matchesDeclaredType } from "./file-signature.ts";
import { recordAudit } from "../audit/audit.service.ts";

export interface UploadInput {
  buffer: Buffer;
  originalName: string;
  declaredType: string;
  alt: string;
  adminId: string;
}

/** Media library (T0.04): validates the real file type, stores in S3/RustFS, records metadata. */
export function createMediaService(storage: StorageProvider) {
  return {
    async upload({ buffer, originalName, declaredType, alt, adminId }: UploadInput) {
      if (!(declaredType in MEDIA_TYPES) || !matchesDeclaredType(buffer, declaredType)) {
        throw badRequest("File type not allowed. Use JPG, PNG, WEBP, PDF or XLSX.");
      }
      const now = new Date();
      const ext = MEDIA_TYPES[declaredType as MediaType];
      const storageKey = `media/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${ext}`;
      await storage.put(storageKey, buffer, declaredType);
      const safeName = originalName.replace(/[^\w.\- ]+/g, "_").slice(0, 200) || `file.${ext}`;
      const doc = await MediaModel.create({ storageKey, filename: safeName, contentType: declaredType, size: buffer.length, alt, uploadedBy: adminId });
      await recordAudit({ actor: adminId, entity: "media", entityId: String(doc._id), action: "create", diff: { filename: safeName, contentType: declaredType } });
      return doc.toJSON();
    },

    async list(limit = 50) {
      return (await MediaModel.find().sort({ createdAt: -1 }).limit(limit)).map((m) => m.toJSON());
    },

    async signedUrl(id: string) {
      const doc = await MediaModel.findById(id);
      if (!doc) throw notFound("Media not found");
      return storage.getSignedUrl(doc.storageKey, 300);
    },

    async remove(id: string, adminId?: string) {
      const doc = await MediaModel.findById(id);
      if (!doc) throw notFound("Media not found");
      await storage.delete(doc.storageKey);
      await doc.deleteOne();
      await recordAudit({ actor: adminId, entity: "media", entityId: id, action: "delete", diff: { filename: doc.filename } });
    },
  };
}

export type MediaService = ReturnType<typeof createMediaService>;
