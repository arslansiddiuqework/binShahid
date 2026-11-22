import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { formatDate, Pager, type Paged } from "~/components/submissions";
import { Alert, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { api, errorKey } from "~/lib/api";

interface AuditEntry {
  id: string;
  actor?: string;
  actorEmail?: string;
  entity: string;
  entityId?: string;
  action: string;
  diff?: unknown;
  at: string;
}

const ENTITIES = ["settings", "rfq", "service-request", "lead", "media", "faq", "service", "page", "admin"] as const;

/** Audit log viewer (ADM-05) — super admin only, read-only. */
export function AuditPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const qs = new URLSearchParams({ page: String(page), limit: "50", ...(entity ? { entity } : {}) });
  const { data, error } = useQuery({ queryKey: ["audit", qs.toString()], queryFn: () => api<Paged<AuditEntry>>(`/audit?${qs}`) });
  const columns: AdminColumn<AuditEntry>[] = [
    { accessorKey: "at", header: t("audit.when"), cell: ({ row }) => formatDate(row.original.at) },
    { accessorKey: "entity", header: t("audit.entity"), cell: ({ row }) => <span>{row.original.entity}<span className="block font-mono text-xs text-muted-foreground">{row.original.entityId}</span></span> },
    { accessorKey: "action", header: t("audit.action") },
    { id: "change", header: t("audit.change"), enableSorting: false, cell: ({ row }) => <code className="block max-w-md truncate text-xs" title={JSON.stringify(row.original.diff)}>{row.original.diff ? JSON.stringify(row.original.diff) : "—"}</code> },
    { id: "actor", header: t("audit.actor"), enableSorting: false, cell: ({ row }) => row.original.actorEmail ?? (row.original.actor ? row.original.actor.slice(-6) : t("audit.system")) },
  ];
  return (
    <>
      <PageHeader title={t("audit.title")} intro={t("audit.intro")} />
      <div className="mb-4">
        <label htmlFor="audit-entity" className="sr-only">{t("audit.entity")}</label>
        <select id="audit-entity" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }} className="h-10 rounded-xl border border-input bg-card px-3 text-sm">
          <option value="">{t("audit.allEntities")}</option>
          {ENTITIES.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : <DataTable data={data?.items ?? []} columns={columns} caption={t("audit.title")} />}
      <Pager data={data} onPage={setPage} />
    </>
  );
}
