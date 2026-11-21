import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { Badge } from "~/components/ui/badge";
import { api, errorKey } from "~/lib/api";
import type { AdminUser } from "~/lib/auth";

/** Admin users list — super_admin only (SEC-02). */
export function AdminsPage() {
  const { t } = useTranslation();
  const { data, error } = useQuery({ queryKey: ["admins"], queryFn: () => api<{ items: AdminUser[] }>("/admins") });
  const columns: AdminColumn<AdminUser>[] = [
    { accessorKey: "name", header: t("admins.name") },
    { accessorKey: "email", header: t("admins.email") },
    { id: "roles", header: t("admins.roles"), enableSorting: false, cell: ({ row }) => <div className="flex flex-wrap gap-1">{row.original.roles.map((r) => <Badge key={r}>{t(`roles.${r}`)}</Badge>)}</div> },
    { accessorKey: "status", header: t("admins.status"), cell: ({ getValue }) => <Badge tone={getValue() === "active" ? "success" : "muted"}>{t(`admins.${String(getValue())}`)}</Badge> },
    { accessorKey: "totpEnabled", header: t("admins.twofa"), cell: ({ getValue }) => <Badge tone={getValue() ? "success" : "warning"}>{getValue() ? t("admins.on") : t("admins.off")}</Badge> },
    { accessorKey: "lastLoginAt", header: t("admins.lastLogin"), cell: ({ getValue }) => (getValue() ? new Date(String(getValue())).toLocaleString("en-GB") : t("admins.never")) },
  ];
  return (
    <>
      <PageHeader title={t("admins.title")} intro={t("admins.intro")} />
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : <DataTable data={data?.items ?? []} columns={columns} caption={t("admins.title")} />}
    </>
  );
}
