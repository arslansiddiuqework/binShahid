import { Schema, model } from "mongoose";
import { applyJson } from "../../lib/serialize.ts";

export const AUDIT_ACTIONS = ["create", "update", "delete", "status_change", "login", "logout", "2fa_enabled", "2fa_disabled"] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** `audit-logs` (ADM-05): who changed what and when. Append-only — no update/delete routes. */
const auditSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "Admin" },
    actorEmail: { type: String },
    entity: { type: String, required: true },
    entityId: { type: String },
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    diff: { type: Schema.Types.Mixed },
    at: { type: Date, required: true, default: () => new Date() },
  },
  { collection: "audit-logs", strict: true, versionKey: false },
);
auditSchema.index({ at: -1 });
auditSchema.index({ entity: 1, entityId: 1, at: -1 });
auditSchema.index({ actor: 1, at: -1 });
for (const op of ["updateOne", "updateMany", "findOneAndUpdate", "deleteOne", "deleteMany", "findOneAndDelete", "replaceOne"] as const) {
  auditSchema.pre(op, () => {
    throw new Error("audit-logs are append-only");
  });
}
applyJson(auditSchema);

export const AuditModel = model("AuditLog", auditSchema);
