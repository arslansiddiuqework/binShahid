import { Schema, model } from "mongoose";
import { COUNTRIES } from "@binshahid/shared/enums";
import { STORY_SERVICES, STORY_STATUSES, VIDEO_PROVIDERS } from "@binshahid/shared/schemas";
import { applyJson } from "../../lib/serialize.ts";

/** `success-stories` (STORY-01..05): only `published` stories with recorded consent are public. */
const storySchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, trim: true, maxlength: 120 },
    clientName: { type: String, required: true, trim: true, maxlength: 120 },
    showClientName: { type: Boolean, default: false },
    country: { type: String, enum: COUNTRIES },
    service: { type: String, enum: STORY_SERVICES, required: true },
    summary: { type: String, required: true, trim: true, maxlength: 400 },
    body: { type: String, default: "", maxlength: 3000 },
    video: {
      type: new Schema({ provider: { type: String, enum: VIDEO_PROVIDERS, required: true }, videoId: { type: String, required: true, maxlength: 20 } }, { _id: false }),
      default: undefined,
    },
    screenshots: {
      type: [new Schema({ media: { type: Schema.Types.ObjectId, ref: "Media", required: true }, alt: { type: String, required: true, maxlength: 250 }, caption: { type: String, default: "", maxlength: 200 } }, { _id: false })],
      default: [],
    },
    consent: {
      confirmed: { type: Boolean, default: false },
      date: { type: Date },
      reference: { type: String, default: "", maxlength: 200 },
    },
    status: { type: String, enum: STORY_STATUSES, default: "draft" },
    order: { type: Number, default: 0 },
    updatedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { collection: "success-stories", timestamps: true, strict: true },
);
storySchema.index({ slug: 1 }, { unique: true });
storySchema.index({ status: 1, order: 1 });
// Defence in depth for STORY-04: the database also refuses a published story without consent.
storySchema.pre("validate", function () {
  if (this.status === "published" && !(this.consent?.confirmed && this.consent.date && this.consent.reference)) {
    this.invalidate("status", "A story needs recorded written consent before it can be published.");
  }
});
applyJson(storySchema);

export const StoryModel = model("SuccessStory", storySchema);
