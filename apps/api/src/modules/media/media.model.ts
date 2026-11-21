import { Schema, model } from "mongoose";
import { MEDIA_TYPES } from "@binshahid/shared/schemas";
import { applyJson } from "../../lib/serialize.ts";

/** `media` collection (docs/03-DATA-MODEL.md). Files live in object storage; alt text is required. */
const mediaSchema = new Schema(
  {
    storageKey: { type: String, required: true },
    filename: { type: String, required: true, maxlength: 200 },
    contentType: { type: String, required: true, enum: Object.keys(MEDIA_TYPES) },
    size: { type: Number, required: true, min: 1 },
    alt: { type: String, required: true, trim: true, maxlength: 250 },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "Admin", required: true },
  },
  { collection: "media", timestamps: true, strict: true },
);
mediaSchema.index({ storageKey: 1 }, { unique: true });
mediaSchema.index({ createdAt: -1 });
applyJson(mediaSchema);

export const MediaModel = model("Media", mediaSchema);
