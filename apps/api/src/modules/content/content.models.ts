import { Schema, model } from "mongoose";
import { PAGE_KEYS, SERVICE_KEYS } from "@binshahid/shared/schemas";
import { applyJson } from "../../lib/serialize.ts";

/** `services` (PAGE-03, T1.01): one document per service page; `content` validated by serviceContentSchema. */
const serviceSchema = new Schema(
  {
    key: { type: String, enum: SERVICE_KEYS, required: true },
    content: { type: Schema.Types.Mixed, required: true },
    published: { type: Boolean, default: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { collection: "services", timestamps: true, strict: true, minimize: false },
);
serviceSchema.index({ key: 1 }, { unique: true });
applyJson(serviceSchema);

/** `pages` (PAGE-01, PAGE-07): About and legal pages. */
const pageSchema = new Schema(
  {
    key: { type: String, enum: PAGE_KEYS, required: true },
    content: { type: Schema.Types.Mixed, required: true },
    published: { type: Boolean, default: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { collection: "pages", timestamps: true, strict: true, minimize: false },
);
pageSchema.index({ key: 1 }, { unique: true });
applyJson(pageSchema);

export const ServiceContentModel = model("ServiceContent", serviceSchema);
export const PageModel = model("Page", pageSchema);
