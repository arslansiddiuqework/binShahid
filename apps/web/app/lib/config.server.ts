import { DEFAULT_FLAGS, type PublicConfig } from "./config";
import { publicSettings } from "./api.server";
import { GA4_ID_PATTERN } from "@binshahid/shared/schemas";

/** Builds the public config from the API's settings, falling back to env vars. Never put secrets here. */
export async function getPublicConfig(): Promise<PublicConfig> {
  const s = await publicSettings();
  return {
    siteUrl: (process.env.WEB_URL ?? "http://localhost:3000").replace(/\/$/, ""),
    indexable: process.env.SITE_INDEXABLE === "true",
    apiUrl: (process.env.PUBLIC_API_URL || process.env.API_URL || "http://localhost:4000").replace(/\/$/, ""),
    whatsappNumber: (s?.site.whatsappNumber || process.env.WHATSAPP_NUMBER || "").replace(/\D/g, ""),
    contactEmail: s?.site.contactEmail || process.env.CONTACT_EMAIL || "[PLACEHOLDER] sales@binshahidnexus.com",
    contactPhone: s?.site.phone || process.env.CONTACT_PHONE || "[PLACEHOLDER] +971 0 000 0000",
    addresses: {
      AE: s?.site.addresses.AE || "[PLACEHOLDER] Company address, United Arab Emirates",
      SA: s?.site.addresses.SA || "[PLACEHOLDER] Company address, Kingdom of Saudi Arabia",
    },
    social: {
      facebook: safeHttps(s?.site.social?.facebook),
      instagram: safeHttps(s?.site.social?.instagram),
      linkedin: safeHttps(s?.site.social?.linkedin),
    },
    ga4Id: GA4_ID_PATTERN.test(s?.site.analytics?.ga4Id ?? "") ? (s?.site.analytics?.ga4Id as string) : "",
    keyFigures: (s?.site.keyFigures ?? []).slice(0, 4).map((f) => ({ value: String(f.value).slice(0, 20), label: String(f.label).slice(0, 60) })),
    flags: s
      ? {
          offersCustomsBrokerage: s.flags.offersCustomsBrokerage,
          offersInsurance: s.flags.offersInsurance,
          offersDoorToDoor: s.flags.offersDoorToDoor,
        }
      : DEFAULT_FLAGS,
    turnstileSiteKey: process.env.TURNSTILE_SITE_KEY ?? "",
    apiDown: s === null,
  };
}

/** Only https URLs reach an href (the API validates too; this guards a stale or edited document). */
function safeHttps(url: string | undefined): string {
  if (!url) return "";
  try {
    return new URL(url).protocol === "https:" ? url : "";
  } catch {
    return "";
  }
}
