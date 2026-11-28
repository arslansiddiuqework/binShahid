import type { SettingsKey, SettingsValue } from "@binshahid/shared/schemas";
import type { Env } from "../../config/env.ts";

/**
 * First-boot values. Written once when a key is missing; afterwards the database wins (ADR-009).
 * Service flags default OFF until the client confirms them (Q-15). VAT defaults per Q-07, disabled.
 */
export function defaultSettings(env: Env): { [K in SettingsKey]: SettingsValue<K> } {
  return {
    "site-settings": {
      companyName: "BinShahid Nexus",
      contactEmail: "",
      phone: "",
      whatsappNumber: "",
      addresses: { AE: "", SA: "" },
      social: { facebook: "", instagram: "", linkedin: "" },
      defaultSeo: { title: "BinShahid Nexus", description: "B2B trading partner for the UAE and KSA" },
      analytics: { ga4Id: "" },
      keyFigures: [],
    },
    "country-settings": {
      countries: [
        { code: "AE", label: "UAE", currency: "AED", vatRateBasisPoints: 500, vatEnabled: false, timezone: "Asia/Dubai", enabled: true },
        { code: "SA", label: "KSA", currency: "SAR", vatRateBasisPoints: 1500, vatEnabled: false, timezone: "Asia/Riyadh", enabled: true },
      ],
    },
    "feature-flags": {
      customerPortal: env.CUSTOMER_PORTAL_ENABLED,
      offersCustomsBrokerage: false,
      offersInsurance: false,
      offersDoorToDoor: false,
      aiPricingAnswers: false,
      whatsappNotifications: false,
      arabicEnabled: false,
    },
    navigation: { footerLinks: [] },
    "notification-settings": {
      recipients: {
        "rfq.new": { emails: [], whatsapp: [] },
        "enquiry.new": { emails: [], whatsapp: [] },
        "lead.new": { emails: [], whatsapp: [] },
        "payment.updated": { emails: [], whatsapp: [] },
      },
    },
    "ai-settings": {
      enabled: false,
      model: "claude-opus-5-5",
      monthlyBudgetUsd: 50,
      maxMessagesPerSession: 30,
      handoffMessage: "Our team will contact you shortly. You can also reach us on WhatsApp.",
      disclaimer: "Our assistant answers from approved information only. For custom quotes, our team will contact you.",
    },
  };
}
