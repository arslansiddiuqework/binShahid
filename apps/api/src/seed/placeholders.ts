import type { SettingsValue } from "@binshahid/shared/schemas";

/**
 * [PLACEHOLDER] values for local/staging only (C-13, OUT-04). Real company details come from the
 * client (Q-05, Q-12) and must replace these before launch (T5.01).
 */
export const PLACEHOLDER_SITE: Partial<SettingsValue<"site-settings">> = {
  phone: "[PLACEHOLDER] +971 0 000 0000",
  addresses: {
    AE: "[PLACEHOLDER] Company address, United Arab Emirates",
    SA: "[PLACEHOLDER] Company address, Kingdom of Saudi Arabia",
  },
  defaultSeo: { title: "BinShahid Trading", description: "[PLACEHOLDER] B2B trading partner for the UAE and KSA" },
};
