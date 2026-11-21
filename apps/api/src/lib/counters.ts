import { Schema, model, type ClientSession } from "mongoose";

/** `counters` collection — atomic sequential numbers (docs/03-DATA-MODEL.md, CLAUDE.md money rules). */
const counterSchema = new Schema({ key: { type: String, required: true }, value: { type: Number, required: true, default: 0 } }, { collection: "counters", versionKey: false });
counterSchema.index({ key: 1 }, { unique: true });
export const CounterModel = model("Counter", counterSchema);

/** Next value for `key` via `$inc` + upsert. Pass a session to use it inside a transaction. */
export async function nextSequence(key: string, session?: ClientSession): Promise<number> {
  const doc = await CounterModel.findOneAndUpdate({ key }, { $inc: { value: 1 } }, { upsert: true, returnDocument: "after", ...(session ? { session } : {}) });
  return doc.value;
}

/** e.g. reference("RFQ", "AE") → RFQ-AE-2026-000123 (one sequence per prefix, country and year). */
export async function nextReference(prefix: string, country: string, session?: ClientSession, now = new Date()): Promise<string> {
  const year = now.getUTCFullYear();
  const n = await nextSequence(`${prefix}-${country}-${year}`, session);
  return `${prefix}-${country}-${year}-${String(n).padStart(6, "0")}`;
}
