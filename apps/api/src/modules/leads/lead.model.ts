import { Schema, model } from "mongoose";
import { COUNTRIES, LEAD_SOURCES, LEAD_STATUSES, SERVICE_FORM_TYPES } from "@binshahid/shared/enums";
import { applyJson } from "../../lib/serialize.ts";

/** `leads` (docs/03-DATA-MODEL.md, AI-07/AI-08). */
const leadSchema = new Schema(
  {
    source: { type: String, enum: LEAD_SOURCES, required: true },
    name: { type: String, required: true, maxlength: 120 },
    company: { type: String, maxlength: 160 },
    country: { type: String, enum: COUNTRIES, required: true },
    email: { type: String, required: true, lowercase: true, maxlength: 200 },
    whatsapp: { type: String, maxlength: 30 },
    service: { type: String, enum: SERVICE_FORM_TYPES, required: true },
    quantity: { type: String, maxlength: 120 },
    details: { type: String, required: true, maxlength: 2000 },
    chatSession: { type: Schema.Types.ObjectId, ref: "ChatSession" },
    status: { type: String, enum: LEAD_STATUSES, default: "new" },
    assignedTo: { type: Schema.Types.ObjectId, ref: "Admin" },
    consentAt: { type: Date, required: true },
  },
  { collection: "leads", timestamps: true, strict: true },
);
leadSchema.index({ status: 1, createdAt: -1 });
applyJson(leadSchema);

export const LeadModel = model("Lead", leadSchema);
