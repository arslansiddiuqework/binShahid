import { Schema, model } from "mongoose";
import { COUNTRIES, CURRENCIES, PREP_REQUIREMENTS, RFQ_STATUSES, SUPPLY_MODELS } from "@binshahid/shared/enums";
import { applyJson } from "../../lib/serialize.ts";
import { attachmentSchema, contactSchema, statusHistorySchema } from "../common/submission.ts";

/** `rfqs` (docs/03-DATA-MODEL.md): one supply model per request; line prices are indicative snapshots. */
const lineSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    moqAtRequest: { type: Number, required: true, min: 1 },
    indicativeUnitPriceMinor: { type: Number, validate: (v: unknown) => v == null || Number.isSafeInteger(v) },
  },
  { _id: false },
);

const rfqSchema = new Schema(
  {
    reference: { type: String, required: true },
    country: { type: String, enum: COUNTRIES, required: true },
    currency: { type: String, enum: CURRENCIES, required: true },
    supplyModel: { type: String, enum: SUPPLY_MODELS, required: true },
    lines: { type: [lineSchema], validate: (v: unknown[]) => v.length > 0 },
    prepRequirements: { type: [{ type: String, enum: PREP_REQUIREMENTS }], default: [] },
    contact: { type: contactSchema, required: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer" },
    notes: { type: String, maxlength: 2000 },
    attachments: { type: [attachmentSchema], default: [] },
    status: { type: String, enum: RFQ_STATUSES, default: "new" },
    statusHistory: { type: [statusHistorySchema], default: [] },
    assignedTo: { type: Schema.Types.ObjectId, ref: "Admin" },
    consentAt: { type: Date, required: true },
  },
  { collection: "rfqs", timestamps: true, strict: true },
);
rfqSchema.index({ reference: 1 }, { unique: true });
rfqSchema.index({ status: 1, createdAt: -1 });
rfqSchema.index({ customer: 1 });
applyJson(rfqSchema);

export const RfqModel = model("Rfq", rfqSchema);
