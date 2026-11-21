import { COUNTRY_CURRENCY, type Country } from "@binshahid/shared/enums";
import type { Category, Product, PublicProduct } from "./catalogue";

/**
 * [PLACEHOLDER] catalogue used until the products API exists (T2.02).
 * Names, SKUs, MOQs and prices are dummy values — never real rates (OUT-04, C-13).
 */
export const CATEGORIES: Category[] = [
  { slug: "household-kitchen", name: "[PLACEHOLDER] Household & kitchen", icon: "home" },
  { slug: "personal-care", name: "[PLACEHOLDER] Personal care", icon: "sparkles" },
  { slug: "electronics-accessories", name: "[PLACEHOLDER] Electronics accessories", icon: "plug" },
  { slug: "packaging-supplies", name: "[PLACEHOLDER] Packaging & supplies", icon: "box" },
  { slug: "food-beverage", name: "[PLACEHOLDER] Food & beverage", icon: "coffee" },
  { slug: "office-stationery", name: "[PLACEHOLDER] Office & stationery", icon: "pen" },
];

const desc = "[PLACEHOLDER] Product description supplied by BinShahid Trading.";
const specs = (material: string, pack: string) => [
  { key: "Material", value: `[PLACEHOLDER] ${material}` },
  { key: "Carton pack", value: `[PLACEHOLDER] ${pack}` },
  { key: "Origin", value: "[PLACEHOLDER] To be confirmed" },
];

export const PRODUCTS: Product[] = [
  {
    id: "p-001",
    slug: "steel-water-bottle-750",
    sku: "PH-HK-001",
    name: "[PLACEHOLDER] Stainless steel water bottle 750 ml",
    categorySlug: "household-kitchen",
    description: desc,
    specifications: specs("Stainless steel", "24 units"),
    fbaEligible: true,
    fbnEligible: true,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "in_stock", moq: 48, showPrice: true, priceTiers: [{ minQty: 48, unitPriceMinor: 1000 }, { minQty: 240, unitPriceMinor: 900 }, { minQty: 960, unitPriceMinor: 800 }] },
      { country: "SA", available: true, stockStatus: "limited", moq: 96, showPrice: true, priceTiers: [{ minQty: 96, unitPriceMinor: 1000 }, { minQty: 480, unitPriceMinor: 900 }] },
    ],
  },
  {
    id: "p-002",
    slug: "glass-storage-jar-set",
    sku: "PH-HK-002",
    name: "[PLACEHOLDER] Glass storage jar set of 3",
    categorySlug: "household-kitchen",
    description: desc,
    specifications: specs("Glass, bamboo lid", "12 sets"),
    fbaEligible: true,
    fbnEligible: false,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "on_request", moq: 24, showPrice: false, priceTiers: [] },
    ],
  },
  {
    id: "p-003",
    slug: "non-stick-pan-28",
    sku: "PH-HK-003",
    name: "[PLACEHOLDER] Non-stick frying pan 28 cm",
    categorySlug: "household-kitchen",
    description: desc,
    specifications: specs("Aluminium", "10 units"),
    fbaEligible: false,
    fbnEligible: true,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "in_stock", moq: 30, showPrice: true, priceTiers: [{ minQty: 30, unitPriceMinor: 1000 }, { minQty: 150, unitPriceMinor: 900 }] },
      { country: "SA", available: true, stockStatus: "in_stock", moq: 30, showPrice: true, priceTiers: [{ minQty: 30, unitPriceMinor: 1000 }, { minQty: 150, unitPriceMinor: 900 }] },
    ],
  },
  {
    id: "p-004",
    slug: "hand-cream-75",
    sku: "PH-PC-001",
    name: "[PLACEHOLDER] Hand cream 75 ml",
    categorySlug: "personal-care",
    description: desc,
    specifications: specs("Cosmetic formulation", "48 units"),
    fbaEligible: true,
    fbnEligible: true,
    countryOffers: [
      { country: "SA", available: true, stockStatus: "in_stock", moq: 120, showPrice: true, priceTiers: [{ minQty: 120, unitPriceMinor: 1000 }, { minQty: 600, unitPriceMinor: 900 }] },
    ],
  },
  {
    id: "p-005",
    slug: "bamboo-toothbrush-pack",
    sku: "PH-PC-002",
    name: "[PLACEHOLDER] Bamboo toothbrush pack of 4",
    categorySlug: "personal-care",
    description: desc,
    specifications: specs("Bamboo", "72 packs"),
    fbaEligible: true,
    fbnEligible: true,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "limited", moq: 144, showPrice: false, priceTiers: [] },
      { country: "SA", available: true, stockStatus: "on_request", moq: 144, showPrice: false, priceTiers: [] },
    ],
  },
  {
    id: "p-006",
    slug: "usb-c-cable-1m",
    sku: "PH-EA-001",
    name: "[PLACEHOLDER] USB-C charging cable 1 m",
    categorySlug: "electronics-accessories",
    description: desc,
    specifications: specs("Braided nylon", "100 units"),
    fbaEligible: true,
    fbnEligible: true,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "in_stock", moq: 200, showPrice: true, priceTiers: [{ minQty: 200, unitPriceMinor: 1000 }, { minQty: 1000, unitPriceMinor: 900 }, { minQty: 5000, unitPriceMinor: 800 }] },
      { country: "SA", available: true, stockStatus: "in_stock", moq: 200, showPrice: true, priceTiers: [{ minQty: 200, unitPriceMinor: 1000 }, { minQty: 1000, unitPriceMinor: 900 }] },
    ],
  },
  {
    id: "p-007",
    slug: "phone-stand-aluminium",
    sku: "PH-EA-002",
    name: "[PLACEHOLDER] Aluminium phone stand",
    categorySlug: "electronics-accessories",
    description: desc,
    specifications: specs("Aluminium alloy", "50 units"),
    fbaEligible: true,
    fbnEligible: false,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "in_stock", moq: 100, showPrice: true, priceTiers: [{ minQty: 100, unitPriceMinor: 1000 }, { minQty: 500, unitPriceMinor: 900 }] },
    ],
  },
  {
    id: "p-008",
    slug: "kraft-shipping-box",
    sku: "PH-PS-001",
    name: "[PLACEHOLDER] Kraft shipping box, medium",
    categorySlug: "packaging-supplies",
    description: desc,
    specifications: specs("Corrugated kraft", "250 units"),
    fbaEligible: false,
    fbnEligible: false,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "in_stock", moq: 500, showPrice: true, priceTiers: [{ minQty: 500, unitPriceMinor: 1000 }, { minQty: 2500, unitPriceMinor: 900 }] },
      { country: "SA", available: true, stockStatus: "in_stock", moq: 500, showPrice: true, priceTiers: [{ minQty: 500, unitPriceMinor: 1000 }, { minQty: 2500, unitPriceMinor: 900 }] },
    ],
  },
  {
    id: "p-009",
    slug: "poly-mailer-bags",
    sku: "PH-PS-002",
    name: "[PLACEHOLDER] Poly mailer bags, pack of 100",
    categorySlug: "packaging-supplies",
    description: desc,
    specifications: specs("Recycled polyethylene", "20 packs"),
    fbaEligible: false,
    fbnEligible: false,
    countryOffers: [
      { country: "SA", available: true, stockStatus: "limited", moq: 40, showPrice: false, priceTiers: [] },
    ],
  },
  {
    id: "p-010",
    slug: "arabic-coffee-blend",
    sku: "PH-FB-001",
    name: "[PLACEHOLDER] Arabic coffee blend 500 g",
    categorySlug: "food-beverage",
    description: desc,
    specifications: specs("Ground coffee", "24 packs"),
    fbaEligible: false,
    fbnEligible: true,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "on_request", moq: 96, showPrice: false, priceTiers: [] },
      { country: "SA", available: true, stockStatus: "in_stock", moq: 96, showPrice: true, priceTiers: [{ minQty: 96, unitPriceMinor: 1000 }, { minQty: 480, unitPriceMinor: 900 }] },
    ],
  },
  {
    id: "p-011",
    slug: "a5-notebook-pack",
    sku: "PH-OS-001",
    name: "[PLACEHOLDER] A5 notebook pack of 5",
    categorySlug: "office-stationery",
    description: desc,
    specifications: specs("Recycled paper", "40 packs"),
    fbaEligible: true,
    fbnEligible: true,
    countryOffers: [
      { country: "AE", available: true, stockStatus: "in_stock", moq: 80, showPrice: true, priceTiers: [{ minQty: 80, unitPriceMinor: 1000 }, { minQty: 400, unitPriceMinor: 900 }] },
      { country: "SA", available: true, stockStatus: "in_stock", moq: 80, showPrice: true, priceTiers: [{ minQty: 80, unitPriceMinor: 1000 }, { minQty: 400, unitPriceMinor: 900 }] },
    ],
  },
  {
    id: "p-012",
    slug: "gel-pen-box",
    sku: "PH-OS-002",
    name: "[PLACEHOLDER] Gel pen box of 12",
    categorySlug: "office-stationery",
    description: desc,
    specifications: specs("Plastic, gel ink", "60 boxes"),
    fbaEligible: true,
    fbnEligible: true,
    countryOffers: [
      { country: "AE", available: false, stockStatus: "out_of_stock", moq: 60, showPrice: false, priceTiers: [] },
      { country: "SA", available: true, stockStatus: "in_stock", moq: 60, showPrice: true, priceTiers: [{ minQty: 60, unitPriceMinor: 1000 }, { minQty: 300, unitPriceMinor: 900 }] },
    ],
  },
];

function toPublic(product: Product, country: Country, showPricesPublic: boolean): PublicProduct | null {
  const offer = product.countryOffers.find((o) => o.country === country);
  const category = CATEGORIES.find((c) => c.slug === product.categorySlug);
  if (!offer || !offer.available || !category) return null;
  return {
    id: product.id,
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    category,
    description: product.description,
    specifications: product.specifications,
    fbaEligible: product.fbaEligible,
    fbnEligible: product.fbnEligible,
    country,
    currency: COUNTRY_CURRENCY[country],
    stockStatus: offer.stockStatus,
    moq: offer.moq,
    priceTiers: showPricesPublic && offer.showPrice ? [...offer.priceTiers].sort((a, b) => a.minQty - b.minQty) : [],
  };
}

export interface CatalogueQuery {
  country: Country;
  category?: string | null;
  q?: string | null;
  showPricesPublic: boolean;
}

/** Only products available in the selected country are returned (CAT-01). */
export function listProducts({ country, category, q, showPricesPublic }: CatalogueQuery): PublicProduct[] {
  const needle = q?.trim().toLowerCase() ?? "";
  return PRODUCTS.filter((p) => !category || p.categorySlug === category)
    .filter((p) => !needle || p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle))
    .map((p) => toPublic(p, country, showPricesPublic))
    .filter((p): p is PublicProduct => p !== null);
}

export function getProduct(slug: string, country: Country, showPricesPublic: boolean): PublicProduct | null {
  const product = PRODUCTS.find((p) => p.slug === slug);
  return product ? toPublic(product, country, showPricesPublic) : null;
}

/** Products a marketplace request may list (MKT-01). */
export function listEligibleProducts(marketplace: "amazon" | "noon", country: Country): PublicProduct[] {
  return listProducts({ country, showPricesPublic: false }).filter((p) =>
    marketplace === "amazon" ? p.fbaEligible : p.fbnEligible,
  );
}

export function countryCount(country: Country): number {
  return listProducts({ country, showPricesPublic: false }).length;
}
