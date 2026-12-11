import { z } from "zod";
import { COUNTRIES, type Country, type Currency, type StockStatus } from "../enums.ts";
import type { PriceTier } from "../money.ts";

export const CATEGORY_ICONS = ["home", "sparkles", "plug", "box", "coffee", "pen", "sofa", "toy", "kitchen"] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/**
 * The five product categories (owner, 11 Dec 2026). The API adds any that are missing at startup;
 * the website shows them all, with a photo in apps/web/public/categories/<slug>.jpg.
 */
export const CATALOGUE_CATEGORIES = [
  { slug: "home-decoration", name: "Home & Decoration", icon: "sofa" },
  { slug: "toys-kids", name: "Toys & Kids", icon: "toy" },
  { slug: "beauty-personal-care", name: "Beauty & Personal Care", icon: "sparkles" },
  { slug: "electronics-tech", name: "Electronics & Tech", icon: "plug" },
  { slug: "kitchen-appliances", name: "Kitchen & Appliances", icon: "kitchen" },
] as const satisfies readonly { slug: string; name: string; icon: CategoryIcon }[];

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
