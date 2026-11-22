import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { LEAD_STATUSES, type LeadStatus, type ServiceFormType } from "@binshahid/shared/enums";
import { formatDate, Pager, type Paged } from "~/components/submissions";
import { Alert, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { api, errorKey } from "~/lib/api";

interface Lead {
  id: string;
  name: string;
  company?: string;
  country: "AE" | "SA";
  email: string;
  whatsapp?: string;
  service: ServiceFormType;
  quantity?: string;
  details: string;
  status: LeadStatus;
  createdAt: string;
}

/** Chat leads (AI-08) with inline status changes. */
export function LeadsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const { data, error, isLoading } = useQuery({ queryKey: ["leads", page], queryFn: () => api<Paged<Lead>>(`/leads?page=${page}&limit=20`) });
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeadStatus }) => api(`/leads/${id}/status`, { method: "PATCH", json: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });

  const columns: AdminColumn<Lead>[] = [
    { accessorKey: "name", header: t("submissions.name"), cell: ({ row }) => <span className="font-medium">{row.original.name}<span className="block text-xs text-muted-foreground">{row.original.company}</span></span> },
    { accessorKey: "email", header: t("submissions.email"), cell: ({ row }) => <span>{row.original.email}<span className="block text-xs text-muted-foreground">{row.original.whatsapp}</span></span> },
    { accessorKey: "service", header: t("submissions.service"), cell: ({ row }) => <span>{t(`formType.${row.original.service}`)}<span className="block text-xs text-muted-foreground">{t(`market.${row.original.country}`)}{row.original.quantity ? ` · ${row.original.quantity}` : ""}</span></span> },
    { accessorKey: "details", header: t("submissions.message"), enableSorting: false, cell: ({ row }) => <span className="line-clamp-2 max-w-xs">{row.original.details}</span> },
    {
      accessorKey: "status",
      header: t("submissions.status"),
      cell: ({ row }) => (
        <>
          <label htmlFor={`ls-${row.original.id}`} className="sr-only">{t("submissions.status")}</label>
          <select id={`ls-${row.original.id}`} value={row.original.status} onChange={(e) => setStatus.mutate({ id: row.original.id, status: e.target.value as LeadStatus })} className="h-9 rounded-lg border border-input bg-card px-2 text-xs">
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{t(`leadStatus.${s}`)}</option>)}
          </select>
        </>
      ),
    },
    { accessorKey: "createdAt", header: t("submissions.created"), cell: ({ row }) => formatDate(row.original.createdAt) },
  ];

  return (
    <>
      <PageHeader title={t("submissions.leadsTitle")} intro={t("submissions.leadsIntro")} />
      {setStatus.error && <Alert tone="error" className="mb-4">{t(errorKey(setStatus.error))}</Alert>}
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : isLoading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <DataTable data={data?.items ?? []} columns={columns} caption={t("submissions.leadsTitle")} />}
      <Pager data={data} onPage={setPage} />
    </>
  );
}
