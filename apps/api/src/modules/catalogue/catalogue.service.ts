import { COUNTRY_CURRENCY, type Country, type Marketplace } from "@binshahid/shared/enums";
import { CATALOGUE_CATEGORIES } from "@binshahid/shared/schemas";
import type { CatalogueQuery, CategoryIcon, PublicCategory, PublicProduct } from "@binshahid/shared/schemas";
import { trusted } from "mongoose";
import { cacheKey, type Cache } from "../../lib/cache.ts";
import { CategoryModel, ProductModel } from "./catalogue.models.ts";

const TTL = 120;

interface LeanCategory {
  _id: unknown;
  slug: string;
  name: string;
  icon: CategoryIcon;
}

interface LeanProduct {
  _id: unknown;
  slug: string;
  sku: string;
  name: string;
  category: LeanCategory | null;
  description: string;
  specifications: { key: string; value: string }[];
  images: { url?: string; alt: string }[];
  fbaEligible: boolean;
  fbnEligible: boolean;
  countryOffers: { country: Country; available: boolean; stockStatus: PublicProduct["stockStatus"]; moq: number; showPrice: boolean; priceTiers: { minQty: number; unitPriceMinor: number }[] }[];
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Who is asking. CAT-02 / AI-11 (updated scope, 27 Nov 2026): prices only for registered, logged-in
 * customers. Every public route is `visitor` until customer login ships (T2.14).
 */
export type PriceViewer = "visitor" | "customer";

/** Turns a product into its public view for one market. Returns null when it isn't offered there. */
export function toPublicProduct(p: LeanProduct, country: Country, viewer: PriceViewer = "visitor"): PublicProduct | null {
  const offer = p.countryOffers.find((o) => o.country === country);
  if (!offer?.available || !p.category) return null;
  return {
    id: String(p._id),
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    category: { slug: p.category.slug, name: p.category.name, icon: p.category.icon },
    description: p.description,
    specifications: p.specifications.map(({ key, value }) => ({ key, value })),
    images: p.images.filter((i) => i.url).map((i) => ({ url: i.url as string, alt: i.alt })),
    fbaEligible: p.fbaEligible,
    fbnEligible: p.fbnEligible,
    country,
    currency: COUNTRY_CURRENCY[country],
    stockStatus: offer.stockStatus,
    moq: offer.moq,
    priceTiers: viewer === "customer" && offer.showPrice ? [...offer.priceTiers].sort((a, b) => a.minQty - b.minQty).map(({ minQty, unitPriceMinor }) => ({ minQty, unitPriceMinor })) : [],
  };
}

/** Public catalogue (CAT-01, CAT-02, CAT-10): published products available in the market only. */
export function createCatalogueService(cache: Cache) {
  async function loadAll(country: Country, viewer: PriceViewer = "visitor"): Promise<PublicProduct[]> {
    return cache.getOrSet(cacheKey("catalogue", country, viewer, "all"), TTL, async () => {
      // `trusted()` marks operators built by the server; user input stays sanitised (sanitizeFilter).
      const docs = (await ProductModel.find({ published: true, countryOffers: trusted({ $elemMatch: { country, available: true } }) })
        .populate("category", "slug name icon")
        .sort({ name: 1 })
        .lean()) as unknown as LeanProduct[];
      return docs.map((d) => toPublicProduct(d, country, viewer)).filter((p): p is PublicProduct => p !== null);
    });
  }

  return {
    /** Adds the standard categories if missing; never overwrites an existing one. */
    async ensureCategories(): Promise<void> {
      await CategoryModel.init();
      for (const [order, c] of CATALOGUE_CATEGORIES.entries()) {
        await CategoryModel.updateOne({ slug: c.slug }, { $setOnInsert: { ...c, order, published: true } }, { upsert: true });
      }
    },

    async list({ country, category, q }: CatalogueQuery, viewer: PriceViewer = "visitor"): Promise<PublicProduct[]> {
      const needle = q ? new RegExp(escapeRegex(q), "i") : null;
      return (await loadAll(country, viewer)).filter((p) => (!category || p.category.slug === category) && (!needle || needle.test(p.name) || needle.test(p.sku)));
    },

    /** Every published category, including ones with no products in this market yet (count 0). */
    async categories(country: Country): Promise<PublicCategory[]> {
      const products = await loadAll(country);
      const cats = (await CategoryModel.find({ published: true }).sort({ order: 1, name: 1 }).lean()) as unknown as LeanCategory[];
      return cats
        .map((c) => ({ slug: c.slug, name: c.name, icon: c.icon, count: products.filter((p) => p.category.slug === c.slug).length }));
    },

    async get(slug: string, country: Country, viewer: PriceViewer = "visitor"): Promise<{ product: PublicProduct | null; exists: boolean; name?: string }> {
      const doc = (await ProductModel.findOne({ slug, published: true }).populate("category", "slug name icon").lean()) as unknown as LeanProduct | null;
      if (!doc) return { product: null, exists: false };
      return { product: toPublicProduct(doc, country, viewer), exists: true, name: doc.name };
    },

    async eligible(marketplace: Marketplace, country: Country): Promise<PublicProduct[]> {
      return (await loadAll(country)).filter((p) => (marketplace === "amazon" ? p.fbaEligible : p.fbnEligible));
    },

    /** Raw lookup for server-side RFQ checks — never derived from client input except ids. */
    async findForRfq(ids: string[]) {
      const docs = (await ProductModel.find({ _id: trusted({ $in: ids }), published: true }).populate("category", "slug name icon").lean()) as unknown as LeanProduct[];
      return new Map(docs.map((d) => [String(d._id), d] as const));
    },

    async slugs(): Promise<string[]> {
      return (await ProductModel.find({ published: true }, { slug: 1 }).lean()).map((d) => d.slug);
    },

    /** Admin view: every product, including unpublished ones and admin-only fields. */
    async adminList() {
      const items = await ProductModel.find().populate("category", "name slug").sort({ name: 1 }).limit(500);
      return items.map((p) => p.toJSON());
    },

    invalidate: () => cache.invalidate(cacheKey("catalogue")),
  };
}

export type CatalogueService = ReturnType<typeof createCatalogueService>;
export type { LeanProduct };
