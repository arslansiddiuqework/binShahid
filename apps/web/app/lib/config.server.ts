import { DEFAULT_FLAGS, type PublicConfig } from "./config";
import { publicSettings } from "./api.server";

/** Builds the public config from the API's settings, falling back to env vars. Never put secrets here. */
export async function getPublicConfig(): Promise<PublicConfig> {
  const s = await publicSettings();
  return {
    siteUrl: (process.env.WEB_URL ?? "http://localhost:3000").replace(/\/$/, ""),
    apiUrl: (process.env.PUBLIC_API_URL || process.env.API_URL || "http://localhost:4000").replace(/\/$/, ""),
    whatsappNumber: (s?.site.whatsappNumber || process.env.WHATSAPP_NUMBER || "").replace(/\D/g, ""),
    contactEmail: s?.site.contactEmail || process.env.CONTACT_EMAIL || "[PLACEHOLDER] sales@binshahidtrading.com",
    contactPhone: s?.site.phone || process.env.CONTACT_PHONE || "[PLACEHOLDER] +971 0 000 0000",
    addresses: {
      AE: s?.site.addresses.AE || "[PLACEHOLDER] Company address, United Arab Emirates",
      SA: s?.site.addresses.SA || "[PLACEHOLDER] Company address, Kingdom of Saudi Arabia",
    },
    flags: s
      ? {
          offersCustomsBrokerage: s.flags.offersCustomsBrokerage,
          offersInsurance: s.flags.offersInsurance,
          offersDoorToDoor: s.flags.offersDoorToDoor,
          showPricesPublic: s.flags.showPricesPublic,
        }
      : DEFAULT_FLAGS,
    turnstileSiteKey: process.env.TURNSTILE_SITE_KEY ?? "",
    apiDown: s === null,
  };
}
