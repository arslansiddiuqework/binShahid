import { DEFAULT_FLAGS, type PublicConfig } from "./config";

function flag(name: string, fallback: boolean): boolean {
  const value = process.env[name];
  if (value === undefined || value === "") return fallback;
  return value === "true";
}

/** Builds the public config from env vars. Never put secrets here — it is sent to the browser. */
export function getPublicConfig(): PublicConfig {
  return {
    siteUrl: (process.env.WEB_URL ?? "http://localhost:3000").replace(/\/$/, ""),
    whatsappNumber: (process.env.WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),
    contactEmail: process.env.CONTACT_EMAIL || "[PLACEHOLDER] sales@binshahidtrading.com",
    contactPhone: process.env.CONTACT_PHONE || "[PLACEHOLDER] +971 0 000 0000",
    addresses: {
      AE: "[PLACEHOLDER] Company address, United Arab Emirates",
      SA: "[PLACEHOLDER] Company address, Kingdom of Saudi Arabia",
    },
    flags: {
      offersCustomsBrokerage: flag("FLAG_OFFERS_CUSTOMS_BROKERAGE", DEFAULT_FLAGS.offersCustomsBrokerage),
      offersInsurance: flag("FLAG_OFFERS_INSURANCE", DEFAULT_FLAGS.offersInsurance),
      offersDoorToDoor: flag("FLAG_OFFERS_DOOR_TO_DOOR", DEFAULT_FLAGS.offersDoorToDoor),
      showPricesPublic: flag("FLAG_SHOW_PRICES_PUBLIC", DEFAULT_FLAGS.showPricesPublic),
    },
    previewMode: true,
  };
}
