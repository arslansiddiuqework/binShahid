/**
 * Public site configuration sent to the browser via the root loader. Comes from the API's
 * public settings (`settings` collection, ADR-009) with env fallbacks if the API is unreachable.
 */
export interface FeatureFlags {
  /** CHN-04 / C-06: off until the client confirms the service is offered (Q-15). */
  offersCustomsBrokerage: boolean;
  offersInsurance: boolean;
  offersDoorToDoor: boolean;
}

export interface PublicConfig {
  siteUrl: string;
  /** SITE_INDEXABLE=true only on the live site; otherwise robots.txt blocks crawlers and pages get noindex. */
  indexable: boolean;
  /** Browser-facing API base URL (forms post here). */
  apiUrl: string;
  /** Digits only, e.g. 9715XXXXXXXX. Empty until Q-05 is answered. */
  whatsappNumber: string;
  contactEmail: string;
  contactPhone: string;
  addresses: { AE: string; SA: string };
  /** SOC-01: admin-managed; empty strings are hidden. */
  social: SocialLinks;
  /** GA4 measurement ID from admin settings; analytics loads only after cookie consent (TECH-02). */
  ga4Id: string;
  /** Admin-entered key figures (Home/About); empty = built-in neutral facts. */
  keyFigures: { value: string; label: string }[];
  flags: FeatureFlags;
  /** Cloudflare Turnstile site key; the widget loads only when set. */
  turnstileSiteKey: string;
  /** True only when the API couldn't be reached (forms will show an error instead of sending). */
  apiDown: boolean;
}

export const DEFAULT_FLAGS: FeatureFlags = {
  offersCustomsBrokerage: false,
  offersInsurance: false,
  offersDoorToDoor: false,
};

export interface SocialLinks {
  facebook: string;
  instagram: string;
  linkedin: string;
}

export const SOCIAL_NETWORKS = ["facebook", "instagram", "linkedin"] as const satisfies readonly (keyof SocialLinks)[];
