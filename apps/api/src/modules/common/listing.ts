import { parseSort } from "../../lib/pagination.ts";

/** Builds a safe Mongo filter from validated list filters (allow-listed keys only). */
export function listFilter(q: { status?: string; type?: string; supplyModel?: string; country?: string; q?: string }, searchFields: string[]) {
  const filter: Record<string, unknown> = {};
  if (q.status) filter.status = q.status;
  if (q.type) filter.type = q.type;
  if (q.supplyModel) filter.supplyModel = q.supplyModel;
  if (q.country) filter.country = q.country;
  if (q.q) {
    const rx = new RegExp(q.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = searchFields.map((f) => ({ [f]: rx }));
  }
  return filter;
}

export const listSort = (sort: unknown) => parseSort(sort, ["createdAt", "status", "reference"] as const, { createdAt: -1 });
