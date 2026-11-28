import { z } from "zod";
import { COUNTRIES, type AdminRole } from "../enums.ts";

/**
 * Settings documents (docs/03-DATA-MODEL.md "Settings"). One document per key in the `settings`
 * collection; the collection is the source of truth, env vars only seed first-boot values (ADR-009).
 */
const text = (max = 300) => z.string().trim().max(max);
const phone = z.string().trim().max(30);
/** Google Analytics 4 measurement ID, e.g. G-AB12CD34EF (TECH-02). */
export const GA4_ID_PATTERN = /^G-[A-Z0-9]{4,15}$/;
const socialUrl = z.url({ protocol: /^https$/, error: "validation.url" }).max(300).or(z.literal(""));

export const featureFlagsSchema = z.object({
  customerPortal: z.boolean(),
  offersCustomsBrokerage: z.boolean(),
  offersInsurance: z.boolean(),
  offersDoorToDoor: z.boolean(),
  aiPricingAnswers: z.boolean(),
  whatsappNotifications: z.boolean(),
  arabicEnabled: z.boolean(),
});
export type FeatureFlags = z.infer<typeof featureFlagsSchema>;

export const siteSettingsSchema = z.object({
  companyName: text(120),
  logoMediaId: z.string().max(64).optional(),
  contactEmail: z.email({ error: "validation.email" }).or(z.literal("")),
  phone,
  whatsappNumber: z.string().regex(/^\d{0,15}$/, { error: "validation.phone" }),
  addresses: z.object({ AE: text(300), SA: text(300) }),
  /** SOC-01: shown in header/footer and on the Contact page; an empty link is hidden. */
  social: z.object({ facebook: socialUrl, instagram: socialUrl, linkedin: socialUrl }),
  defaultSeo: z.object({ title: text(70), description: text(160) }),
  analytics: z.object({ ga4Id: z.string().trim().regex(GA4_ID_PATTERN, { error: "validation.ga4Id" }).or(z.literal("")) }),
  /**
   * Key figures band on Home and About (PAGE-01). Real, client-approved numbers only — never invented.
   * Empty = the site shows its built-in neutral facts (markets, supply models, services, currencies).
   */
  keyFigures: z
    .array(z.object({ value: z.string().trim().min(1, { error: "validation.required" }).max(20, { error: "validation.tooLong" }), label: z.string().trim().min(1, { error: "validation.required" }).max(60, { error: "validation.tooLong" }) }))
    .max(4, { error: "validation.tooLong" }),
});
export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export const countrySettingsSchema = z.object({
  countries: z
    .array(
      z.object({
        code: z.enum(COUNTRIES),
        label: z.string().max(10),
        currency: z.enum(["AED", "SAR"]),
        vatRateBasisPoints: z.number().int().min(0).max(10_000),
        vatEnabled: z.boolean(),
        timezone: z.enum(["Asia/Dubai", "Asia/Riyadh"]),
        enabled: z.boolean(),
      }),
    )
    .length(2),
});
export type CountrySettings = z.infer<typeof countrySettingsSchema>;

export const notificationSettingsSchema = z.object({
  recipients: z.object({
    "rfq.new": z.object({ emails: z.array(z.email({ error: "validation.email" })).max(10), whatsapp: z.array(phone).max(5) }),
    "enquiry.new": z.object({ emails: z.array(z.email({ error: "validation.email" })).max(10), whatsapp: z.array(phone).max(5) }),
    "lead.new": z.object({ emails: z.array(z.email({ error: "validation.email" })).max(10), whatsapp: z.array(phone).max(5) }),
    "payment.updated": z.object({ emails: z.array(z.email({ error: "validation.email" })).max(10), whatsapp: z.array(phone).max(5) }),
  }),
});
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;

export const aiSettingsSchema = z.object({
  enabled: z.boolean(),
  model: z.string().max(80),
  monthlyBudgetUsd: z.number().int().min(0).max(100_000),
  maxMessagesPerSession: z.number().int().min(1).max(200),
  handoffMessage: text(500),
  disclaimer: text(500),
});
export type AiSettings = z.infer<typeof aiSettingsSchema>;

export const navigationSettingsSchema = z.object({
  footerLinks: z.array(z.object({ label: text(60), href: z.string().max(200).regex(/^\/[\w\-/]*$/) })).max(20),
});
export type NavigationSettings = z.infer<typeof navigationSettingsSchema>;

export const SETTINGS_SCHEMAS = {
  "site-settings": siteSettingsSchema,
  "country-settings": countrySettingsSchema,
  "feature-flags": featureFlagsSchema,
  navigation: navigationSettingsSchema,
  "notification-settings": notificationSettingsSchema,
  "ai-settings": aiSettingsSchema,
} as const;
export type SettingsKey = keyof typeof SETTINGS_SCHEMAS;
export const SETTINGS_KEYS = Object.keys(SETTINGS_SCHEMAS) as SettingsKey[];

/** Roles allowed to edit each settings key (super_admin can edit all). Used by API and admin UI. */
export const SETTINGS_EDITORS: Record<SettingsKey, AdminRole[]> = {
  "site-settings": ["content_editor"],
  navigation: ["content_editor"],
  "country-settings": [],
  "feature-flags": [],
  "notification-settings": [],
  "ai-settings": [],
};
export type SettingsValue<K extends SettingsKey> = z.infer<(typeof SETTINGS_SCHEMAS)[K]>;

/** Upload rules for admin media (product images and documents). */
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
export const MEDIA_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
} as const;
export type MediaType = keyof typeof MEDIA_TYPES;

export const mediaUploadSchema = z.object({
  /** Alt text is required (CLAUDE.md accessibility rule). */
  alt: z.string().trim().min(1, { error: "validation.required" }).max(250),
});
