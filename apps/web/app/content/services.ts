import type { LucideIcon } from "lucide-react";
import { Boxes, Bot, Ship, Warehouse } from "lucide-react";
import type { ServiceFormType } from "@binshahid/shared/enums";
import { PATHS } from "~/lib/site";

export type ServiceKey = "china" | "threePl" | "va";
export type DisclaimerKey = "marketplace" | "rates" | "services";

export interface ServiceDef {
  key: ServiceKey;
  path: string;
  icon: LucideIcon;
  formType: ServiceFormType;
  disclaimers: DisclaimerKey[];
  /** PAGE-09: shown as "Coming Soon" in Phase 1 (no form, no rates). */
  comingSoon?: boolean;
}

/** Service pages (PAGE-03). Amazon FBA and Noon FBN are supply models inside Wholesale Products (ADR-016). Copy lives in en.json under services.<key>. */
export const SERVICES: ServiceDef[] = [
  { key: "china", path: PATHS.china, icon: Ship, formType: "china", disclaimers: ["services"] },
  { key: "threePl", path: PATHS.threePl, icon: Warehouse, formType: "3pl", disclaimers: ["rates"], comingSoon: true },
  { key: "va", path: PATHS.va, icon: Bot, formType: "va", disclaimers: ["marketplace"] },
];

export const WHOLESALE_ICON = Boxes;

export function serviceByPath(pathname: string): ServiceDef | undefined {
  return SERVICES.find((s) => s.path === pathname);
}
