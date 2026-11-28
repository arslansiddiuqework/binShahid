import { useRouteLoaderData } from "react-router";
import type { Country } from "@binshahid/shared/enums";
import { DEFAULT_FLAGS, type PublicConfig } from "./config";

export interface RootData {
  country: Country | null;
  config: PublicConfig;
  cookieConsent: "all" | "essential" | null;
}

const FALLBACK: RootData = {
  country: null,
  cookieConsent: null,
  config: {
    siteUrl: "",
    indexable: false,
    whatsappNumber: "",
    contactEmail: "",
    contactPhone: "",
    addresses: { AE: "", SA: "" },
    social: { facebook: "", instagram: "", linkedin: "" },
    ga4Id: "",
    keyFigures: [],
    flags: DEFAULT_FLAGS,
    apiUrl: "",
    turnstileSiteKey: "",
    apiDown: false,
  },
};

/** Data from the root loader: selected market, public config and cookie consent. */
export function useRootData(): RootData {
  return (useRouteLoaderData("root") as RootData | undefined) ?? FALLBACK;
}
