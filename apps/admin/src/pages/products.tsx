import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Badge } from "~/components/ui/badge";
import { Alert, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { api, errorKey } from "~/lib/api";

interface AdminProduct {
  id: string;
  sku: string;
  name: string;
  category?: { name: string };
  published: boolean;
  countryOffers: { country: "AE" | "SA"; available: boolean; moq: number; stockStatus: string }[];
}

/** Read-only product list (T2.02 foundation); editing follows. */
export function ProductsPage() {
  const { t } = useTranslation();
  const { data, error } = useQuery({ queryKey: ["admin-products"], queryFn: () => api<{ items: AdminProduct[] }>("/products") });
  const columns: AdminColumn<AdminProduct>[] = [
    { accessorKey: "sku", header: t("products.sku"), cell: ({ row }) => <span className="font-mono text-xs">{row.original.sku}</span> },
    { accessorKey: "name", header: t("products.name") },
    { id: "category", header: t("products.category"), enableSorting: false, cell: ({ row }) => row.original.category?.name ?? "—" },
    {
      id: "markets",
      header: t("products.markets"),
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 text-xs">
          {(["AE", "SA"] as const).map((c) => {
            const o = row.original.countryOffers.find((x) => x.country === c);
            return <span key={c}>{t(`market.${c}`)}: {o?.available ? `MOQ ${o.moq}` : t("products.unavailable")}</span>;
          })}
        </div>
      ),
    },
    { accessorKey: "published", header: t("products.published"), cell: ({ row }) => <Badge tone={row.original.published ? "success" : "muted"}>{row.original.published ? t("products.yes") : t("products.no")}</Badge> },
  ];
  return (
    <>
      <PageHeader title={t("products.title")} intro={t("products.intro")} />
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : <DataTable data={data?.items ?? []} columns={columns} caption={t("products.title")} />}
    </>
  );
}
