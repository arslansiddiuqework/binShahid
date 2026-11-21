import type { Country, Currency, StockStatus } from "@binshahid/shared/enums";
import type { PriceTier } from "@binshahid/shared/money";

export type CategoryIcon = "home" | "sparkles" | "plug" | "box" | "coffee" | "pen";

export interface Category {
  slug: string;
  name: string;
  icon: CategoryIcon;
}

export interface CountryOffer {
  country: Country;
  available: boolean;
  stockStatus: StockStatus;
  moq: number;
  showPrice: boolean;
  priceTiers: PriceTier[];
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  categorySlug: string;
  description: string;
  specifications: { key: string; value: string }[];
  fbaEligible: boolean;
  fbnEligible: boolean;
  countryOffers: CountryOffer[];
}

/** What the public site sees for one product in one country (admin-only fields removed). */
export interface PublicProduct {
  id: string;
  slug: string;
  sku: string;
  name: string;
  category: Category;
  description: string;
  specifications: { key: string; value: string }[];
  fbaEligible: boolean;
  fbnEligible: boolean;
  country: Country;
  currency: Currency;
  stockStatus: StockStatus;
  moq: number;
  /** Empty when prices are hidden for this product/country. */
  priceTiers: PriceTier[];
}
