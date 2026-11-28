import { z } from "zod";
import { VA_PACKAGE_TIERS } from "../enums.ts";

/**
 * CMS content (T1.01, TECH-03). Service pages, About and legal pages are editable in the admin.
 * Compliance disclaimers (docs/07-CONTENT-RULES.md) stay fixed in code and can't be edited away.
 * Fields ending in `Html` are rich text and are sanitised by the API before saving.
 */
export const SERVICE_KEYS = ["amazonFba", "noonFbn", "china", "threePl", "va", "amazonPl", "noonPl"] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];
export const LEGAL_PAGE_KEYS = ["terms", "privacy", "cookies", "payment-refund"] as const;
export type LegalPageKey = (typeof LEGAL_PAGE_KEYS)[number];
export const PAGE_KEYS = ["about", ...LEGAL_PAGE_KEYS] as const;
export type PageKey = (typeof PAGE_KEYS)[number];

const text = (min: number, max: number) => z.string().trim().min(min, { error: "validation.required" }).max(max, { error: "validation.tooLong" });
const item = z.object({ title: text(1, 120), body: text(1, 500) });

const monthlyPrice = z.number().int().min(0).max(100_000_000).nullable();
export const vaPackageSchema = z.object({
  tier: z.enum(VA_PACKAGE_TIERS),
  title: text(1, 80),
  body: text(1, 300),
  items: z.array(text(1, 160)).min(1).max(10),
  monthlyPriceMinor: z.object({ AE: monthlyPrice, SA: monthlyPrice }),
  conditions: z.string().trim().max(300),
});
export type VaPackage = z.infer<typeof vaPackageSchema>;

export const serviceContentSchema = z.object({
  title: text(5, 160),
  intro: text(10, 1000),
  metaTitle: text(5, 70),
  metaDescription: text(50, 160),
  highlightsTitle: text(2, 120),
  highlights: z.array(item).max(10),
  processTitle: text(2, 120),
  processSteps: z.array(item).min(2).max(8),
  /**
   * "What's included / not included" checklist (PAGE-03). Optional: missing = the site's default wording;
   * an empty list hides that column. Disclaimers stay in code.
   */
  included: z.array(text(1, 160)).max(12).optional(),
  notIncluded: z.array(text(1, 160)).max(8).optional(),
  /**
   * China page shipping-mode guide (CHN-01): typical transit time per mode, as the team quotes it
   * (e.g. "18–28 days"). Empty = "Confirmed in your quotation". Always shown as indicative.
   */
  shippingTransit: z
    .object({ sea_fcl: z.string().trim().max(40, { error: "validation.tooLong" }), sea_lcl: z.string().trim().max(40, { error: "validation.tooLong" }), air: z.string().trim().max(40, { error: "validation.tooLong" }) })
    .optional(),
  /**
   * Virtual Assistant packages (VA-02): exactly Basic, Standard, Premium, each with inclusions, an optional
   * monthly price per market (minor units; null = "price in quotation") and conditions.
   */
  packages: z
    .array(vaPackageSchema)
    .length(3)
    .refine((ps) => VA_PACKAGE_TIERS.every((tier) => ps.some((p) => p.tier === tier)), { error: "validation.vaPackages" })
    .optional(),
});
export type ServiceContent = z.infer<typeof serviceContentSchema>;

export const aboutContentSchema = z.object({
  title: text(5, 160),
  intro: text(10, 1000),
  profileHtml: z.string().max(20_000),
  founderName: text(1, 120),
  founderRole: text(1, 120),
  founderBioHtml: z.string().max(10_000),
  capabilities: z.array(text(1, 200)).min(1).max(12),
});
export type AboutContent = z.infer<typeof aboutContentSchema>;

export const legalContentSchema = z.object({
  title: text(3, 120),
  bodyHtml: z.string().min(1, { error: "validation.required" }).max(100_000),
  /** Shows a "Draft" badge until the client's legal adviser approves the text (Q-09). */
  draft: z.boolean(),
});
export type LegalContent = z.infer<typeof legalContentSchema>;

export function pageSchemaFor(key: PageKey) {
  return key === "about" ? aboutContentSchema : legalContentSchema;
}
