import type { LucideIcon } from "lucide-react";
import { Bot, Clapperboard, ClipboardList, FileText, HelpCircle, History, Image, Inbox, LayoutDashboard, MessagesSquare, Package, Settings, ShieldCheck, Users, UserRound } from "lucide-react";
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
  { to: "/customers", key: "customers", icon: UserRound, roles: ["sales", "accounts"] },
  { to: "/rfqs", key: "rfqs", icon: ClipboardList, roles: ["sales", "operations"] },
  { to: "/enquiries", key: "enquiries", icon: Inbox, roles: ["sales", "operations"] },
  { to: "/leads", key: "leads", icon: MessagesSquare, roles: ["sales"] },
  { to: "/chats", key: "chats", icon: Bot, roles: ["sales"] },
  { to: "/products", key: "products", icon: Package, roles: ["content_editor", "sales", "operations"] },
  { to: "/content", key: "content", icon: FileText, roles: ["content_editor"] },
  { to: "/faqs", key: "faqs", icon: HelpCircle, roles: ["content_editor"] },
  { to: "/success-stories", key: "stories", icon: Clapperboard, roles: ["content_editor"] },
  { to: "/settings", key: "settings", icon: Settings, roles: ["content_editor", "sales", "accounts", "operations"] },
  { to: "/media", key: "media", icon: Image, roles: ["content_editor"] },
  { to: "/admins", key: "admins", icon: Users, roles: ["super_admin"] },
  { to: "/audit", key: "audit", icon: History, roles: ["super_admin"] },
  { to: "/security", key: "security", icon: ShieldCheck, roles: [] },
];
