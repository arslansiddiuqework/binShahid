import { Schema, model } from "mongoose";
import { COUNTRIES } from "@binshahid/shared/enums";
import { FAQ_CATEGORIES, FAQ_STATUSES } from "@binshahid/shared/schemas";
import { applyJson } from "../../lib/serialize.ts";

/** `faqs` (docs/03-DATA-MODEL.md, AI-02): approved answers; only `published` ones are public. */
const faqSchema = new Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 3000 },
    category: { type: String, enum: FAQ_CATEGORIES, required: true },
    countries: { type: [{ type: String, enum: COUNTRIES }], default: [...COUNTRIES] },
    status: { type: String, enum: FAQ_STATUSES, default: "draft" },
    order: { type: Number, default: 0 },
    lastReviewedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { collection: "faqs", timestamps: true, strict: true },
);
faqSchema.index({ status: 1, category: 1 });
faqSchema.index({ question: "text", answer: "text" });
applyJson(faqSchema);

export const FaqModel = model("Faq", faqSchema);
