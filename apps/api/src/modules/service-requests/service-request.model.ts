import { Schema, model } from "mongoose";
import { COUNTRIES, RFQ_STATUSES, SERVICE_FORM_TYPES } from "@binshahid/shared/enums";
import { applyJson } from "../../lib/serialize.ts";
import { attachmentSchema, contactSchema, statusHistorySchema } from "../common/submission.ts";

/** `service-requests` (docs/03-DATA-MODEL.md, T1.07). `details` is validated by the form's zod schema. */
const serviceRequestSchema = new Schema(
  {
    reference: { type: String, required: true },
    type: { type: String, enum: SERVICE_FORM_TYPES, required: true },
    country: { type: String, enum: COUNTRIES, required: true },
    details: { type: Schema.Types.Mixed, required: true },
    contact: { type: contactSchema, required: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer" },
    attachments: { type: [attachmentSchema], default: [] },
    status: { type: String, enum: RFQ_STATUSES, default: "new" },
    statusHistory: { type: [statusHistorySchema], default: [] },
    assignedTo: { type: Schema.Types.ObjectId, ref: "Admin" },
    consentAt: { type: Date, required: true },
  },
  { collection: "service-requests", timestamps: true, strict: true, minimize: false },
);
serviceRequestSchema.index({ reference: 1 }, { unique: true });
serviceRequestSchema.index({ status: 1, createdAt: -1 });
serviceRequestSchema.index({ customer: 1 });
applyJson(serviceRequestSchema);

export const ServiceRequestModel = model("ServiceRequest", serviceRequestSchema);
