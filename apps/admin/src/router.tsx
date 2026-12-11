import { createBrowserRouter, Navigate } from "react-router";
import type { ReactNode } from "react";
import type { AdminRole } from "@binshahid/shared/enums";
import { AppShell } from "./components/layout/app-shell";
import { hasRole, useMe } from "./lib/auth";
import { AdminsPage } from "./pages/admins";
import { AuditPage } from "./pages/audit";
import { DashboardPage } from "./pages/dashboard";
import { EnquiriesPage, EnquiryDetailPage } from "./pages/enquiries";
import { FaqsPage } from "./pages/faqs";
import { StoriesPage } from "./pages/stories";
import { ContentPage } from "./pages/content";
import { ChatsPage } from "./pages/chats";
import { LeadsPage } from "./pages/leads";
import { CustomersPage } from "./pages/customers";
import { ProductsPage } from "./pages/products";
import { RfqDetailPage, RfqsPage } from "./pages/rfqs";
import { LoginPage } from "./pages/login";
import { MediaPage } from "./pages/media";
import { NotFoundPage } from "./pages/not-found";
import { SecurityPage } from "./pages/security";
import { SettingsPage } from "./pages/settings";

/** Client-side role guard for screens. The API enforces roles too — this only hides UI. */
function RoleGate({ roles, children }: { roles: AdminRole[]; children: ReactNode }) {
  const { data: me } = useMe();
  return hasRole(me, roles) ? children : <Navigate to="/" replace />;
}

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "customers", element: <RoleGate roles={["sales", "accounts"]}><CustomersPage /></RoleGate> },
      { path: "rfqs", element: <RoleGate roles={["sales", "operations"]}><RfqsPage /></RoleGate> },
      { path: "rfqs/:id", element: <RoleGate roles={["sales", "operations"]}><RfqDetailPage /></RoleGate> },
      { path: "enquiries", element: <RoleGate roles={["sales", "operations"]}><EnquiriesPage /></RoleGate> },
      { path: "enquiries/:id", element: <RoleGate roles={["sales", "operations"]}><EnquiryDetailPage /></RoleGate> },
      { path: "leads", element: <RoleGate roles={["sales"]}><LeadsPage /></RoleGate> },
      { path: "products", element: <RoleGate roles={["content_editor", "sales", "operations"]}><ProductsPage /></RoleGate> },
      { path: "chats", element: <RoleGate roles={["sales"]}><ChatsPage /></RoleGate> },
      { path: "content", element: <RoleGate roles={["content_editor"]}><ContentPage /></RoleGate> },
      { path: "faqs", element: <RoleGate roles={["content_editor"]}><FaqsPage /></RoleGate> },
      { path: "success-stories", element: <RoleGate roles={["content_editor"]}><StoriesPage /></RoleGate> },
      { path: "settings", element: <RoleGate roles={["content_editor", "sales", "accounts", "operations"]}><SettingsPage /></RoleGate> },
      { path: "media", element: <RoleGate roles={["content_editor"]}><MediaPage /></RoleGate> },
      { path: "admins", element: <RoleGate roles={["super_admin"]}><AdminsPage /></RoleGate> },
      { path: "audit", element: <RoleGate roles={["super_admin"]}><AuditPage /></RoleGate> },
      { path: "security", element: <SecurityPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
