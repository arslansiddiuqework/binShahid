import type { Schema } from "mongoose";

/** Standard JSON for API responses: `id` instead of `_id`, no `__v`. Add `hidden` for secrets. */
export function applyJson(schema: Schema, hidden: string[] = []): void {
  schema.set("toJSON", {
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      for (const field of hidden) delete ret[field];
      return ret;
    },
  });
}
