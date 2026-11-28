import { SETTINGS_KEYS, SETTINGS_SCHEMAS, type SettingsKey, type SettingsValue } from "@binshahid/shared/schemas";
import { cacheKey, type Cache } from "../../lib/cache.ts";
import { SettingsModel } from "./settings.model.ts";
import { changedFields, recordAudit } from "../audit/audit.service.ts";

const TTL_SECONDS = 300;
const key = (k: SettingsKey) => cacheKey("settings", k);

/** Settings with Redis caching; every write validates and clears the cache (T0.04, TECH-03). */
export function createSettingsService(cache: Cache, defaults: { [K in SettingsKey]: SettingsValue<K> }) {
  /**
   * Stored value with fields added after it was saved filled from the defaults (one level deep), and
   * removed fields stripped by the schema. Falls back to the stored value if it no longer validates.
   */
  function withDefaults<K extends SettingsKey>(k: K, stored: unknown): SettingsValue<K> {
    if (!isPlainObject(stored)) return defaults[k];
    const base = defaults[k] as Record<string, unknown>;
    const merged: Record<string, unknown> = { ...base };
    for (const [field, value] of Object.entries(stored)) {
      merged[field] = isPlainObject(value) && isPlainObject(base[field]) ? { ...base[field], ...value } : value;
    }
    const parsed = SETTINGS_SCHEMAS[k].safeParse(merged);
    return (parsed.success ? parsed.data : stored) as SettingsValue<K>;
  }

  return {
    /** Inserts any missing keys with their defaults (never overwrites existing values). */
    async ensureDefaults(): Promise<SettingsKey[]> {
      const created: SettingsKey[] = [];
      for (const k of SETTINGS_KEYS) {
        const res = await SettingsModel.updateOne({ key: k }, { $setOnInsert: { key: k, value: defaults[k] } }, { upsert: true });
        if (res.upsertedCount) created.push(k);
      }
      return created;
    },

    async get<K extends SettingsKey>(k: K): Promise<SettingsValue<K>> {
      return cache.getOrSet(key(k), TTL_SECONDS, async () => {
        const doc = await SettingsModel.findOne({ key: k }).lean();
        return withDefaults(k, doc?.value);
      });
    },

    async getAll(): Promise<{ [K in SettingsKey]: SettingsValue<K> }> {
      const entries = await Promise.all(SETTINGS_KEYS.map(async (k) => [k, await this.get(k)] as const));
      return Object.fromEntries(entries) as { [K in SettingsKey]: SettingsValue<K> };
    },

    async set<K extends SettingsKey>(k: K, value: unknown, actorId: string): Promise<SettingsValue<K>> {
      const parsed = SETTINGS_SCHEMAS[k].parse(value) as SettingsValue<K>;
      const before = await SettingsModel.findOne({ key: k }).lean();
      await SettingsModel.updateOne({ key: k }, { $set: { value: parsed, updatedBy: actorId } }, { upsert: true });
      await recordAudit({ actor: actorId, entity: "settings", entityId: k, action: "update", diff: changedFields(before?.value as Record<string, unknown>, parsed as Record<string, unknown>) });
      await cache.invalidate(key(k));
      return parsed;
    },

    /** Safe subset for the public website — no notification recipients or AI internals. */
    async getPublic() {
      const [site, countries, flags] = await Promise.all([this.get("site-settings"), this.get("country-settings"), this.get("feature-flags")]);
      return {
        site: { companyName: site.companyName, contactEmail: site.contactEmail, phone: site.phone, whatsappNumber: site.whatsappNumber, addresses: site.addresses, social: site.social, analytics: { ga4Id: site.analytics.ga4Id }, keyFigures: site.keyFigures },
        countries: countries.countries.filter((c) => c.enabled).map(({ code, label, currency }) => ({ code, label, currency })),
        flags: {
          customerPortal: flags.customerPortal,
          offersCustomsBrokerage: flags.offersCustomsBrokerage,
          offersInsurance: flags.offersInsurance,
          offersDoorToDoor: flags.offersDoorToDoor,
          arabicEnabled: flags.arabicEnabled,
        },
      };
    },
  };
}

export type SettingsService = ReturnType<typeof createSettingsService>;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
