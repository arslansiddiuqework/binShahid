import { createBrowserRouter, Navigate } from "react-router";
import type { ReactNode } from "react";
import type { AdminRole } from "@binshahid/shared/enums";
import { AppShell } from "./components/layout/app-shell";
import { hasRole, useMe } from "./lib/auth";
import { AdminsPage } from "./pages/admins";
import { DashboardPage } from "./pages/dashboard";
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
      { path: "settings", element: <RoleGate roles={["content_editor", "sales", "accounts", "operations"]}><SettingsPage /></RoleGate> },
      { path: "media", element: <RoleGate roles={["content_editor"]}><MediaPage /></RoleGate> },
      { path: "admins", element: <RoleGate roles={["super_admin"]}><AdminsPage /></RoleGate> },
      { path: "security", element: <SecurityPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
