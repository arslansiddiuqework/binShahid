/**
 * Exact enum values from docs/01-PRD.md and docs/03-DATA-MODEL.md.
 * Do not add, rename or remove values without updating the PRD first.
 * Display labels live in i18n files, keyed by these values.
 */

/** Markets served: UAE and KSA only (CTRY-01). */
export const COUNTRIES = ["AE", "SA"] as const;
export type Country = (typeof COUNTRIES)[number];

export const CURRENCIES = ["AED", "SAR"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Default currency per country (CTRY-03). */
export const COUNTRY_CURRENCY: Record<Country, Currency> = {
  AE: "AED",
  SA: "SAR",
};

/** Supply / request models — exactly three (CAT-06, OUT-02). */
export const SUPPLY_MODELS = ["wholesale", "amazon_fba", "noon_fbn"] as const;
export type SupplyModel = (typeof SUPPLY_MODELS)[number];

/** RFQ and service-request statuses (ADM-02). */
export const RFQ_STATUSES = ["new", "under_review", "quotation_sent", "accepted", "closed"] as const;
export type RfqStatus = (typeof RFQ_STATUSES)[number];

/** Payment statuses (PAY-05). */
export const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const STOCK_STATUSES = ["in_stock", "limited", "on_request", "out_of_stock"] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

/** Service enquiry form types (services.formType). */
export const SERVICE_FORM_TYPES = [
  "fba_fbn",
  "china",
  "3pl",
  "va",
  "private_label_amazon",
  "private_label_noon",
  "general",
] as const;
export type ServiceFormType = (typeof SERVICE_FORM_TYPES)[number];

/** Services no longer offered (ADR-016). The values stay valid so existing records still load and display. */
export const RETIRED_SERVICES = ["private_label_amazon", "private_label_noon"] as const;
export type RetiredService = (typeof RETIRED_SERVICES)[number];
export function isOffered<T extends string>(service: T): service is Exclude<T, RetiredService> {
  return !(RETIRED_SERVICES as readonly string[]).includes(service);
}
/** Services a visitor can pick in a form. */
export const OFFERED_SERVICE_FORM_TYPES = SERVICE_FORM_TYPES.filter(isOffered);

export const MARKETPLACES = ["amazon", "noon"] as const;
export type Marketplace = (typeof MARKETPLACES)[number];

/** FBA/FBN preparation requirements (MKT-02). */
export const PREP_REQUIREMENTS = [
  "labelling",
  "fnsku_barcode",
  "polybag",
  "bundling_kitting",
  "repacking",
  "other",
] as const;
export type PrepRequirement = (typeof PREP_REQUIREMENTS)[number];

/** China shipping methods (CHN-02). */
export const SHIPPING_METHODS = ["sea", "air", "express", "not_sure"] as const;
export type ShippingMethod = (typeof SHIPPING_METHODS)[number];

export const DESTINATION_TYPES = ["warehouse", "port", "address"] as const;
export type DestinationType = (typeof DESTINATION_TYPES)[number];

/** 3PL services (TPL-01) — all ten. */
export const THREEPL_SERVICES = [
  "warehousing",
  "storage",
  "inbound_receiving",
  "inventory_handling",
  "pick_pack",
  "dispatch_coordination",
  "labelling",
  "fnsku_labelling",
  "bundling_kitting",
  "repacking",
] as const;
export type ThreePlService = (typeof THREEPL_SERVICES)[number];

export const VOLUME_UNITS = ["units", "cartons", "pallets"] as const;
export type VolumeUnit = (typeof VOLUME_UNITS)[number];

/** Virtual Assistant services (VA-01). */
export const VA_SERVICES = [
  "account_support",
  "listing_creation",
  "seo_content",
  "catalogue_management",
  "store_operations",
  "customer_order_support",
] as const;
export type VaService = (typeof VA_SERVICES)[number];

/** VA packages (VA-02, updated scope §7): exactly three, by the client's budget. */
export const VA_PACKAGE_TIERS = ["basic", "standard", "premium"] as const;
export type VaPackageTier = (typeof VA_PACKAGE_TIERS)[number];

/** Private label project stage (PL-04). */
export const PL_STAGES = ["idea", "sourcing", "product_ready", "already_selling"] as const;
export type PlStage = (typeof PL_STAGES)[number];

/** Lead sources. */
export const LEAD_SOURCES = ["chatbot", "form", "whatsapp"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

/** Admin roles (docs/00-SCOPE-ANALYSIS.md §3, SEC-02). super_admin can do everything. */
export const ADMIN_ROLES = ["super_admin", "sales", "accounts", "operations", "content_editor"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** Roles that must turn on two-factor authentication (docs/08-SECURITY-CHECKLIST.md). */
export const TOTP_REQUIRED_ROLES: readonly AdminRole[] = ["super_admin", "accounts"];

/** Lead statuses (docs/03-DATA-MODEL.md `leads`). */
export const LEAD_STATUSES = ["new", "contacted", "qualified", "converted", "closed"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
