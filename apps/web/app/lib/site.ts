/**
 * Route paths and the main navigation.
 * Navigation labels must match PAGE-06 exactly — they live in en.json under `nav.*`.
 */
export const PATHS = {
  home: "/",
  about: "/about-us",
  wholesale: "/wholesale-products",
  china: "/china-sourcing-logistics",
  threePl: "/3pl",
  va: "/virtual-assistant",
  contact: "/contact",
  stories: "/success-stories",
  rfq: "/rfq",
  rfqSubmit: "/rfq/submit",
  rfqConfirmation: "/rfq/confirmation",
  enquiryReceived: "/enquiry-received",
  legal: "/legal",
  login: "/login",
  signup: "/signup",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  account: "/account",
  setCountry: "/set-country",
} as const;

export type NavKey =
  | "home"
  | "about"
  | "wholesale"
  | "china"
  | "threePl"
  | "va"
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
  { key: "china", to: PATHS.china, service: true },
  { key: "threePl", to: PATHS.threePl, service: true },
  { key: "va", to: PATHS.va, service: true },
  { key: "contact", to: PATHS.contact },
];

export const LEGAL_PAGES = ["terms", "privacy", "cookies", "payment-refund"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];
