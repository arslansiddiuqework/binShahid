import mongoose, { trusted } from "mongoose";
import { connectMongo } from "../config/db.ts";
import { parseEnv } from "../config/env.ts";
import { createLogger } from "../config/logger.ts";
import { noCache } from "../lib/cache.ts";
import { defaultSettings } from "../modules/settings/settings.defaults.ts";
import { SettingsModel } from "../modules/settings/settings.model.ts";
import { createSettingsService } from "../modules/settings/settings.service.ts";
import { CategoryModel, ProductModel } from "../modules/catalogue/catalogue.models.ts";
import { PLACEHOLDER_CATEGORIES, PLACEHOLDER_PRODUCTS } from "./catalogue.placeholder.ts";
import { PLACEHOLDER_SITE } from "./placeholders.ts";
import { FaqModel } from "../modules/faqs/faq.model.ts";
import { SEED_FAQS } from "./faqs.seed.ts";
import { PageModel, ServiceContentModel } from "../modules/content/content.models.ts";
import { SEED_PAGES, SEED_SERVICES } from "./content.seed.ts";
import type { PageKey, ServiceKey } from "@binshahid/shared/schemas";
import { StoryModel } from "../modules/stories/story.model.ts";

/**
 * Local/staging seed (T0.09). Writes settings defaults and [PLACEHOLDER] company details.
 * Refuses to run in production. Catalogue, FAQ and rate-card placeholders are added by their
 * tasks (T2.02, T1.04, T4.01). Safe to re-run: it never overwrites real (non-placeholder) values.
 */
async function main() {
  const env = parseEnv();
  if (env.NODE_ENV === "production") throw new Error("Seeding placeholder data is not allowed in production");
  const logger = createLogger("error");
  await connectMongo(env.MONGO_URI, logger);
  await SettingsModel.init();

  const settings = createSettingsService(noCache, defaultSettings(env));
  const created = await settings.ensureDefaults();
  console.log(created.length ? `Settings defaults written: ${created.join(", ")}` : "Settings already present");

  const site = await settings.get("site-settings");
  if (!site.phone && !site.addresses.AE && !site.addresses.SA) {
    await SettingsModel.updateOne({ key: "site-settings" }, { $set: { value: { ...site, ...PLACEHOLDER_SITE } } });
    console.log("Site settings: [PLACEHOLDER] company details added");
  } else {
    console.log("Site settings already filled in — left unchanged");
  }

  // [PLACEHOLDER] catalogue: inserted only if missing (matched by slug / SKU), never overwritten.
  await Promise.all([CategoryModel.init(), ProductModel.init()]);
  const categoryIds = new Map<string, unknown>();
  for (const [order, c] of PLACEHOLDER_CATEGORIES.entries()) {
    const doc = await CategoryModel.findOneAndUpdate({ slug: c.slug }, { $setOnInsert: { ...c, order, published: true } }, { upsert: true, returnDocument: "after" });
    categoryIds.set(c.slug, doc._id);
  }
  let inserted = 0;
  for (const p of PLACEHOLDER_PRODUCTS) {
    const { id: _id, categorySlug, ...rest } = p;
    const res = await ProductModel.updateOne(
      { sku: p.sku },
      { $setOnInsert: { ...rest, category: categoryIds.get(categorySlug), published: true, images: [] } },
      { upsert: true },
    );
    inserted += res.upsertedCount;
  }
  console.log(`Catalogue: ${inserted} [PLACEHOLDER] products added (${PLACEHOLDER_PRODUCTS.length - inserted} already present)`);

  // Starter FAQs (only if the library is empty), published for local review — the client approves them.
  await FaqModel.init();
  if ((await FaqModel.estimatedDocumentCount()) === 0) {
    await FaqModel.insertMany(SEED_FAQS.map((f) => ({ ...f, countries: ["AE", "SA"], status: "published" })));
    console.log(`FAQs: ${SEED_FAQS.length} starter FAQs added (review them in the admin)`);
  } else {
    console.log("FAQs already present — left unchanged");
  }

  // Success stories (T1.27): [PLACEHOLDER] drafts only — real stories need the client's written consent (Q-17).
  await StoryModel.init();
  if ((await StoryModel.estimatedDocumentCount()) === 0) {
    await StoryModel.insertMany([
      { title: "[PLACEHOLDER] Wholesale supply for a UAE retailer", slug: "placeholder-uae-retailer", clientName: "[PLACEHOLDER] Client name", showClientName: false, country: "AE", service: "wholesale", summary: "[PLACEHOLDER] Short summary of the client's situation and what we supplied. Add a video or screenshots and record written consent before publishing.", status: "draft", order: 1 },
      { title: "[PLACEHOLDER] Amazon FBA preparation for a KSA seller", slug: "placeholder-ksa-fba-seller", clientName: "[PLACEHOLDER] Client name", showClientName: false, country: "SA", service: "fba_fbn", summary: "[PLACEHOLDER] Short summary of the preparation work. Results shown must come from the client and be shared with their written consent.", status: "draft", order: 2 },
    ]);
    console.log("Success stories: 2 [PLACEHOLDER] drafts added");
  }

  // CMS content: inserted only where missing, never overwriting edits.
  await Promise.all([ServiceContentModel.init(), PageModel.init()]);
  let content = 0;
  for (const [key, c] of Object.entries(SEED_SERVICES) as [ServiceKey, unknown][]) content += (await ServiceContentModel.updateOne({ key }, { $setOnInsert: { key, content: c, published: true } }, { upsert: true })).upsertedCount;
  for (const [key, c] of Object.entries(SEED_PAGES) as [PageKey, unknown][]) content += (await PageModel.updateOne({ key }, { $setOnInsert: { key, content: c, published: true } }, { upsert: true })).upsertedCount;
  console.log(`Content: ${content} pages/services added`);
  // Updated scope (27 Nov 2026): VA packages are Basic / Standard / Premium. Replace only the old format.
  const va = await ServiceContentModel.updateOne(
    { key: "va", "content.packages.model": trusted({ $exists: true }) },
    { $set: { "content.packages": SEED_SERVICES.va.packages } },
  );
  if (va.modifiedCount) console.log("Content: VA packages moved to Basic / Standard / Premium");
}

main()
  .catch((err: unknown) => {
    console.error(`seed failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
