import mongoose from "mongoose";
import { connectMongo } from "../config/db.ts";
import { parseEnv } from "../config/env.ts";
import { createLogger } from "../config/logger.ts";
import { noCache } from "../lib/cache.ts";
import { defaultSettings } from "../modules/settings/settings.defaults.ts";
import { SettingsModel } from "../modules/settings/settings.model.ts";
import { createSettingsService } from "../modules/settings/settings.service.ts";
import { PLACEHOLDER_SITE } from "./placeholders.ts";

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
}

main()
  .catch((err: unknown) => {
    console.error(`seed failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
