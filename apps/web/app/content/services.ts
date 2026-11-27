import type { LucideIcon } from "lucide-react";
import { Boxes, Bot, Factory, PackageCheck, Ship, Store, Tag, Warehouse } from "lucide-react";
import type { Marketplace, ServiceFormType } from "@binshahid/shared/enums";
import { PATHS } from "~/lib/site";

export type ServiceKey = "amazonFba" | "noonFbn" | "china" | "threePl" | "va" | "amazonPl" | "noonPl";
export type DisclaimerKey = "marketplace" | "privateLabel" | "rates" | "services";

export interface ServiceDef {
  key: ServiceKey;
  path: string;
  icon: LucideIcon;
  formType: ServiceFormType;
  marketplace?: Marketplace;
  disclaimers: DisclaimerKey[];
  /** PAGE-09: shown as "Coming Soon" in Phase 1 (no form, no rates). */
  comingSoon?: boolean;
}

/** Service pages (PAGE-03). Copy lives in en.json under services.<key>. */
export const SERVICES: ServiceDef[] = [
  { key: "amazonFba", path: PATHS.amazonFba, icon: PackageCheck, formType: "fba_fbn", marketplace: "amazon", disclaimers: ["marketplace"] },
  { key: "noonFbn", path: PATHS.noonFbn, icon: Store, formType: "fba_fbn", marketplace: "noon", disclaimers: ["marketplace"] },
  { key: "china", path: PATHS.china, icon: Ship, formType: "china", disclaimers: ["services"] },
  { key: "threePl", path: PATHS.threePl, icon: Warehouse, formType: "3pl", disclaimers: ["rates"], comingSoon: true },
  { key: "va", path: PATHS.va, icon: Bot, formType: "va", disclaimers: ["marketplace"] },
  { key: "amazonPl", path: PATHS.amazonPl, icon: Tag, formType: "private_label_amazon", marketplace: "amazon", disclaimers: ["privateLabel", "marketplace"] },
  { key: "noonPl", path: PATHS.noonPl, icon: Factory, formType: "private_label_noon", marketplace: "noon", disclaimers: ["privateLabel", "marketplace"] },
];

export const WHOLESALE_ICON = Boxes;

export function serviceByPath(pathname: string): ServiceDef | undefined {
  return SERVICES.find((s) => s.path === pathname);
}
