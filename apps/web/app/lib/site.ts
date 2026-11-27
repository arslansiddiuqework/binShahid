/**
 * Route paths and the main navigation.
 * Navigation labels must match PAGE-06 exactly — they live in en.json under `nav.*`.
 */
export const PATHS = {
  home: "/",
  about: "/about-us",
  wholesale: "/wholesale-products",
  amazonFba: "/amazon-fba",
  noonFbn: "/noon-fbn",
  china: "/china-sourcing-logistics",
  threePl: "/3pl",
  va: "/virtual-assistant",
  amazonPl: "/amazon-private-label",
  noonPl: "/noon-private-label-brand-support",
  contact: "/contact",
  stories: "/success-stories",
  rfq: "/rfq",
  rfqSubmit: "/rfq/submit",
  rfqConfirmation: "/rfq/confirmation",
  enquiryReceived: "/enquiry-received",
  legal: "/legal",
  setCountry: "/set-country",
} as const;

export type NavKey =
  | "home"
  | "about"
  | "wholesale"
  | "amazonFba"
  | "noonFbn"
  | "china"
  | "threePl"
  | "va"
  | "amazonPl"
  | "noonPl"
  | "contact";

export interface NavItem {
  key: NavKey;
  to: string;
  /** Grouped under "Services" in the small-screen menu only. */
  service?: boolean;
}

/** Exact order from PAGE-06. */
export const NAV_ITEMS: readonly NavItem[] = [
  { key: "home", to: PATHS.home },
  { key: "about", to: PATHS.about },
  { key: "wholesale", to: PATHS.wholesale, service: true },
  { key: "amazonFba", to: PATHS.amazonFba, service: true },
  { key: "noonFbn", to: PATHS.noonFbn, service: true },
  { key: "china", to: PATHS.china, service: true },
  { key: "threePl", to: PATHS.threePl, service: true },
  { key: "va", to: PATHS.va, service: true },
  { key: "amazonPl", to: PATHS.amazonPl, service: true },
  { key: "noonPl", to: PATHS.noonPl, service: true },
  { key: "contact", to: PATHS.contact },
];

export const LEGAL_PAGES = ["terms", "privacy", "cookies", "payment-refund"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];
