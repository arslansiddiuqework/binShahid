import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { CUSTOMER_STATUSES, type CustomerStatus } from "@binshahid/shared/schemas";
import { formatDate, Pager, type Paged } from "~/components/submissions";
import { Alert, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { api, errorKey } from "~/lib/api";

interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: "AE" | "SA";
  address: string;
  status: CustomerStatus;
  emailVerifiedAt?: string;
  createdAt: string;
}

/** Customers who signed up on the website (CUST-03). */
export function CustomersPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const { data, error, isLoading } = useQuery({
    queryKey: ["customers", page, q],
    queryFn: () => api<Paged<Customer>>(`/customers?${new URLSearchParams({ page: String(page), limit: "20", ...(q ? { q } : {}) })}`),
    placeholderData: keepPreviousData,
  });
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CustomerStatus }) => api(`/customers/${id}/status`, { method: "PATCH", json: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customers"] }),
  });

  const columns: AdminColumn<Customer>[] = [
    { accessorKey: "firstName", header: t("customers.name"), cell: ({ row }) => <span className="font-medium">{row.original.firstName} {row.original.lastName}</span> },
    { accessorKey: "email", header: t("customers.contact"), cell: ({ row }) => <span>{row.original.email}<span className="block text-xs text-muted-foreground">{row.original.phone}</span></span> },
    { accessorKey: "country", header: t("customers.location"), cell: ({ row }) => <span>{t(`market.${row.original.country}`)}<span className="line-clamp-2 max-w-xs text-xs text-muted-foreground">{row.original.address}</span></span> },
    { accessorKey: "emailVerifiedAt", header: t("customers.email"), cell: ({ row }) => t(row.original.emailVerifiedAt ? "customers.verified" : "customers.unverified") },
    {
      accessorKey: "status",
      header: t("customers.status"),
      cell: ({ row }) => (
        <>
          <label htmlFor={`cs-${row.original.id}`} className="sr-only">{t("customers.status")}</label>
          <select id={`cs-${row.original.id}`} value={row.original.status} onChange={(e) => setStatus.mutate({ id: row.original.id, status: e.target.value as CustomerStatus })} className="h-9 rounded-lg border border-input bg-card px-2 text-xs">
            {CUSTOMER_STATUSES.map((s) => <option key={s} value={s}>{t(`customers.${s}`)}</option>)}
          </select>
        </>
      ),
    },
    { accessorKey: "createdAt", header: t("customers.joined"), cell: ({ row }) => formatDate(row.original.createdAt) },
  ];

  return (
    <>
      <PageHeader title={t("customers.title")} intro={t("customers.intro")} />
      <div className="mb-4 max-w-sm">
        <label htmlFor="customer-search" className="sr-only">{t("customers.search")}</label>
        <input id="customer-search" type="search" value={q} placeholder={t("customers.searchHint")} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="h-11 w-full rounded-lg border border-input bg-card px-3" />
      </div>
      {setStatus.error && <Alert tone="error" className="mb-4">{t(errorKey(setStatus.error))}</Alert>}
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : isLoading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <DataTable data={data?.items ?? []} columns={columns} caption={t("customers.title")} />}
      <Pager data={data} onPage={setPage} />
    </>
  );
}
