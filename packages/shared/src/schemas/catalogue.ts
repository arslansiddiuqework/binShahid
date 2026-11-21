import { z } from "zod";
import { COUNTRIES, type Country, type Currency, type StockStatus } from "../enums.ts";
import type { PriceTier } from "../money.ts";

export const CATEGORY_ICONS = ["home", "sparkles", "plug", "box", "coffee", "pen"] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

export const slugSchema = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: "validation.invalidChoice" }).max(120);

/** Public catalogue query (CAT-01, CAT-10): country is required; filters are allow-listed. */
export const catalogueQuerySchema = z.object({
  country: z.enum(COUNTRIES),
  category: slugSchema.optional(),
  q: z.string().trim().max(100).optional(),
});
export type CatalogueQuery = z.infer<typeof catalogueQuerySchema>;

export const countryQuerySchema = z.object({ country: z.enum(COUNTRIES) });

export interface PublicCategory {
  slug: string;
  name: string;
  icon: CategoryIcon;
  count?: number;
}

/** A product as the public site sees it in one market. Admin-only fields (stockQty) never appear. */
export interface PublicProduct {
  id: string;
  slug: string;
  sku: string;
  name: string;
  category: PublicCategory;
  description: string;
  specifications: { key: string; value: string }[];
  images: { url: string; alt: string }[];
  fbaEligible: boolean;
  fbnEligible: boolean;
  country: Country;
  currency: Currency;
  stockStatus: StockStatus;
  moq: number;
  /** Empty when prices are hidden for this product/market (Q-14, CAT-02). */
  priceTiers: PriceTier[];
}
