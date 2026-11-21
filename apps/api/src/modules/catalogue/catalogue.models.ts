import { Schema, model, type InferSchemaType } from "mongoose";
import { COUNTRIES, STOCK_STATUSES } from "@binshahid/shared/enums";
import { CATEGORY_ICONS } from "@binshahid/shared/schemas";
import { applyJson } from "../../lib/serialize.ts";

/** `product-categories` (docs/03-DATA-MODEL.md). */
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    icon: { type: String, enum: CATEGORY_ICONS, default: "box" },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { collection: "product-categories", timestamps: true, strict: true },
);
categorySchema.index({ slug: 1 }, { unique: true });
applyJson(categorySchema);

const tierSchema = new Schema({ minQty: { type: Number, required: true, min: 1 }, unitPriceMinor: { type: Number, required: true, min: 0, validate: Number.isSafeInteger } }, { _id: false });

const offerSchema = new Schema(
  {
    country: { type: String, enum: COUNTRIES, required: true },
    available: { type: Boolean, default: false },
    stockStatus: { type: String, enum: STOCK_STATUSES, default: "on_request" },
    /** Admin-only (Q-13: public sees status only). */
    stockQty: { type: Number, min: 0 },
    moq: { type: Number, required: true, min: 1 },
    showPrice: { type: Boolean, default: false },
    priceTiers: { type: [tierSchema], default: [] },
  },
  { _id: false },
);

/** `products` with per-country offers (CAT-08, CTRY-04). Money in minor units only. */
const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    sku: { type: String, required: true, uppercase: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: "ProductCategory", required: true },
    images: [{ media: { type: Schema.Types.ObjectId, ref: "Media" }, url: String, alt: { type: String, required: true } }],
    description: { type: String, default: "", maxlength: 5000 },
    specifications: [{ _id: false, key: String, value: String }],
    fbaEligible: { type: Boolean, default: false },
    fbnEligible: { type: Boolean, default: false },
    published: { type: Boolean, default: false },
    countryOffers: { type: [offerSchema], default: [] },
  },
  { collection: "products", timestamps: true, strict: true },
);
productSchema.index({ sku: 1 }, { unique: true });
productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ published: 1, "countryOffers.country": 1, "countryOffers.available": 1 });
productSchema.index({ name: "text", sku: "text" });
applyJson(productSchema);

export type Product = InferSchemaType<typeof productSchema>;
export const CategoryModel = model("ProductCategory", categorySchema);
export const ProductModel = model("Product", productSchema);
