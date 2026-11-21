import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";
import { ADMIN_ROLES } from "@binshahid/shared/enums";
import { applyJson } from "../../lib/serialize.ts";

/** `admins` collection (docs/03-DATA-MODEL.md). passwordHash = argon2id; TOTP secret encrypted. */
const adminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 200 },
    passwordHash: { type: String, required: true, select: false },
    roles: { type: [{ type: String, enum: ADMIN_ROLES }], required: true, validate: (v: unknown[]) => v.length > 0 },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
    totpEnabled: { type: Boolean, default: false },
    totpSecretEnc: { type: String, select: false },
    totpPendingEnc: { type: String, select: false },
    /** Last accepted TOTP time step — a code can be used only once (replay protection). */
    totpLastStep: { type: Number, select: false },
    lastLoginAt: { type: Date },
  },
  { collection: "admins", timestamps: true, strict: true },
);

adminSchema.index({ email: 1 }, { unique: true });

/** Admin-safe JSON: never includes hashes or secrets. */
applyJson(adminSchema, ["passwordHash", "totpSecretEnc", "totpPendingEnc", "totpLastStep"]);

export type Admin = InferSchemaType<typeof adminSchema>;
export type AdminDoc = HydratedDocument<Admin>;
export const AdminModel = model("Admin", adminSchema);
