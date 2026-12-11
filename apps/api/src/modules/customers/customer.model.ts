import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";
import { COUNTRIES } from "@binshahid/shared/enums";
import { CUSTOMER_STATUSES, type PortalCustomer } from "@binshahid/shared/schemas";
import { applyJson } from "../../lib/serialize.ts";

/** `customers` (docs/03-DATA-MODEL.md, CUST-03). Passwords are argon2id; one-time tokens are stored as SHA-256 hashes. */
const customerSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 200 },
    phone: { type: String, required: true, maxlength: 25 },
    country: { type: String, enum: COUNTRIES, required: true },
    address: { type: String, required: true, maxlength: 300 },
    status: { type: String, enum: CUSTOMER_STATUSES, default: "active" },
    emailVerifiedAt: { type: Date },
    termsAcceptedAt: { type: Date, required: true },
    lastLoginAt: { type: Date },
    /** Missing for customers who only use Google. */
    passwordHash: { type: String, select: false },
    googleSub: { type: String, select: false },
    /** Raised to sign the customer out everywhere (password reset, account linking). */
    sessionVersion: { type: Number, default: 0 },
    verifyTokenHash: { type: String, select: false },
    verifyExpiresAt: { type: Date, select: false },
    resetTokenHash: { type: String, select: false },
    resetExpiresAt: { type: Date, select: false },
  },
  { collection: "customers", timestamps: true, strict: true },
);

customerSchema.index({ email: 1 }, { unique: true });
customerSchema.index({ googleSub: 1 }, { unique: true, sparse: true });
customerSchema.index({ verifyTokenHash: 1 }, { sparse: true });
customerSchema.index({ resetTokenHash: 1 }, { sparse: true });
customerSchema.index({ status: 1, createdAt: -1 });

applyJson(customerSchema, ["passwordHash", "googleSub", "sessionVersion", "verifyTokenHash", "verifyExpiresAt", "resetTokenHash", "resetExpiresAt"]);

export type Customer = InferSchemaType<typeof customerSchema>;
export type CustomerDoc = HydratedDocument<Customer>;
export const CustomerModel = model("Customer", customerSchema);

/** The customer's own view of their account: an explicit list, so new fields never leak. */
export function toPortalCustomer(c: CustomerDoc): PortalCustomer {
  return { id: String(c._id), firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone, country: c.country, address: c.address };
}
