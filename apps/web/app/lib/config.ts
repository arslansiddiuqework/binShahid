/**
 * Public site configuration sent to the browser via the root loader.
 * Later this comes from the `settings` collection (site-settings, feature-flags);
 * for now it is built from env vars with safe defaults (see config.server.ts).
 */
export interface FeatureFlags {
  /** CHN-04 / C-06: off until the client confirms the service is offered (Q-15). */
  offersCustomsBrokerage: boolean;
  offersInsurance: boolean;
  offersDoorToDoor: boolean;
  /** Global switch; each product/country still has its own `showPrice` (Q-14). */
  showPricesPublic: boolean;
}

export interface PublicConfig {
  siteUrl: string;
  /** Digits only, e.g. 9715XXXXXXXX. Empty until Q-05 is answered. */
  whatsappNumber: string;
  contactEmail: string;
  contactPhone: string;
  addresses: { AE: string; SA: string };
  flags: FeatureFlags;
  /** True while forms are not yet connected to the API. */
  previewMode: boolean;
}

export const DEFAULT_FLAGS: FeatureFlags = {
  offersCustomsBrokerage: false,
  offersInsurance: false,
  offersDoorToDoor: false,
  showPricesPublic: true,
};
