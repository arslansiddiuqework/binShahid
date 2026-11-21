import type { LucideIcon } from "lucide-react";
import { Image, LayoutDashboard, Settings, ShieldCheck, Users } from "lucide-react";
import type { AdminRole } from "@binshahid/shared/enums";

export interface NavItem {
  to: string;
  key: string;
  icon: LucideIcon;
  /** Empty = every signed-in admin. super_admin always sees everything. */
  roles: AdminRole[];
}

/** Sidebar by role (T0.14). Later phases add content, products, RFQs, finance and reports. */
export const NAV: NavItem[] = [
  { to: "/", key: "dashboard", icon: LayoutDashboard, roles: [] },
  { to: "/settings", key: "settings", icon: Settings, roles: ["content_editor", "sales", "accounts", "operations"] },
  { to: "/media", key: "media", icon: Image, roles: ["content_editor"] },
  { to: "/admins", key: "admins", icon: Users, roles: ["super_admin"] },
  { to: "/security", key: "security", icon: ShieldCheck, roles: [] },
];
