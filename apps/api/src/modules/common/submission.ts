import { Schema } from "mongoose";
import { RFQ_STATUSES, COUNTRIES } from "@binshahid/shared/enums";

/** Sub-schemas shared by RFQs and service requests. */
export const contactSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    company: { type: String, required: true, maxlength: 160 },
    country: { type: String, enum: COUNTRIES, required: true },
    email: { type: String, required: true, lowercase: true, maxlength: 200 },
    phone: { type: String, required: true, maxlength: 30 },
    whatsapp: { type: String, maxlength: 30 },
  },
  { _id: false },
);

export const attachmentSchema = new Schema(
  { storageKey: { type: String, required: true }, filename: String, contentType: String, size: Number },
  { _id: false },
);

export const statusHistorySchema = new Schema(
  {
    status: { type: String, enum: RFQ_STATUSES, required: true },
    at: { type: Date, required: true, default: () => new Date() },
    by: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { _id: false },
);
