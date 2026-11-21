import { Schema, model } from "mongoose";
import { SETTINGS_KEYS } from "@binshahid/shared/schemas";

/** `settings` collection: one document per key; value validated by the shared zod schema. */
const settingsSchema = new Schema(
  {
    key: { type: String, required: true, enum: SETTINGS_KEYS },
    value: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { collection: "settings", timestamps: true, strict: true, minimize: false },
);
settingsSchema.index({ key: 1 }, { unique: true });

export const SettingsModel = model("Settings", settingsSchema);
