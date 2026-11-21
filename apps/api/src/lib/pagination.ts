import { z } from "zod";

export const MAX_LIMIT = 100;

/** `?page=&limit=` with limit capped at 100 (docs/02-ARCHITECTURE.md §4). */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(20),
});
export type Pagination = z.infer<typeof paginationSchema>;

export function toSkip({ page, limit }: Pagination): { skip: number; limit: number } {
  return { skip: (page - 1) * limit, limit };
}

/**
 * Allow-listed sort: `?sort=-createdAt` → `{ createdAt: -1 }`. Unknown fields fall back to the
 * default, so user input never chooses arbitrary fields or operators.
 */
export function parseSort<F extends string>(
  value: unknown,
  allowed: readonly F[],
  fallback: Partial<Record<F, 1 | -1>>,
): Partial<Record<F, 1 | -1>> {
  if (typeof value !== "string" || value.length === 0) return fallback;
  const desc = value.startsWith("-");
  const field = (desc ? value.slice(1) : value) as F;
  if (!allowed.includes(field)) return fallback;
  return { [field]: desc ? -1 : 1 } as Partial<Record<F, 1 | -1>>;
}

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export function pageOf<T>(items: T[], total: number, p: Pagination): Page<T> {
  return { items, page: p.page, limit: p.limit, total, pages: Math.max(1, Math.ceil(total / p.limit)) };
}
