import { randomUUID } from "node:crypto";
import multer from "multer";
import { isAllowedUpload, MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES } from "@binshahid/shared/schemas";
import type { StorageProvider } from "../adapters/storage/types.ts";
import { detectMediaType } from "../modules/media/file-signature.ts";
import { badRequest } from "./errors.ts";

/** Public form uploads (FORM-01): ≤5 files, ≤10 MB each, PDF/JPG/PNG/XLSX checked by their bytes. */
export const publicUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES, files: MAX_UPLOAD_FILES, fields: 5, fieldSize: 200_000 } });

const EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
};

export interface StoredAttachment {
  storageKey: string;
  filename: string;
  contentType: string;
  size: number;
}

export async function storeAttachments(storage: StorageProvider, folder: string, files: Express.Multer.File[] | undefined): Promise<StoredAttachment[]> {
  if (!files?.length) return [];
  const out: StoredAttachment[] = [];
  for (const f of files) {
    const detected = detectMediaType(f.buffer);
    const type = detected === "zip" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : detected;
    if (!type || type === "image/webp" || !isAllowedUpload({ name: f.originalname, size: f.size, type })) {
      throw badRequest("Only PDF, JPG, PNG and XLSX files up to 10 MB are allowed.");
    }
    const now = new Date();
    const storageKey = `${folder}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${EXT[type]}`;
    await storage.put(storageKey, f.buffer, type);
    out.push({ storageKey, filename: f.originalname.replace(/[^\w.\- ]+/g, "_").slice(0, 200), contentType: type, size: f.size });
  }
  return out;
}

/** Forms send JSON in a `data` field when they include files; plain JSON bodies are accepted too. */
export function parseFormBody(body: unknown): unknown {
  if (body && typeof body === "object" && "data" in body && typeof (body as { data: unknown }).data === "string") {
    try {
      return JSON.parse((body as { data: string }).data);
    } catch {
      throw badRequest("Malformed form data");
    }
  }
  return body;
}
