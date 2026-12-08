import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2 } from "lucide-react";
import { SERVICE_FORM_TYPES, type RfqStatus, type ServiceFormType } from "@binshahid/shared/enums";
import { AttachmentsCard, ContactCard, DetailRow, formatDate, Pager, StatusBadge, StatusPanel, type Attachment, type Contact, type Paged, type StatusEntry } from "~/components/submissions";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { api, errorKey } from "~/lib/api";
import { Filters } from "./rfqs";

interface Enquiry {
  id: string;
  reference: string;
  type: ServiceFormType;
  country: "AE" | "SA";
  details: Record<string, unknown>;
  contact: Contact;
  attachments: Attachment[];
  status: RfqStatus;
  statusHistory: StatusEntry[];
  createdAt: string;
}

/** Service enquiries list (T1.07 admin list/detail). */
export function EnquiriesPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const params = new URLSearchParams({ page: String(page), limit: "20", ...(status ? { status } : {}), ...(type ? { type } : {}), ...(search ? { q: search } : {}) });
  const { data, error, isLoading } = useQuery({ queryKey: ["enquiries", params.toString()], queryFn: () => api<Paged<Enquiry>>(`/enquiries?${params}`) });

  const columns: AdminColumn<Enquiry>[] = [
    { accessorKey: "reference", header: t("submissions.reference"), cell: ({ row }) => <Link to={`/enquiries/${row.original.id}`} className="font-mono font-semibold text-saffron-700 hover:underline">{row.original.reference}</Link> },
    { accessorKey: "type", header: t("submissions.type"), cell: ({ row }) => t(`formType.${row.original.type}`) },
    { id: "company", header: t("submissions.company"), enableSorting: false, cell: ({ row }) => <span>{row.original.contact.company}<span className="block text-xs text-muted-foreground">{row.original.contact.email}</span></span> },
    { accessorKey: "country", header: t("submissions.market"), cell: ({ row }) => t(`market.${row.original.country}`) },
    { accessorKey: "status", header: t("submissions.status"), cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "createdAt", header: t("submissions.created"), cell: ({ row }) => formatDate(row.original.createdAt) },
  ];

  return (
    <>
      <PageHeader title={t("submissions.enquiriesTitle")} intro={t("submissions.enquiriesIntro")} />
      <Filters status={status} onStatus={(s) => { setStatus(s); setPage(1); }} q={q} onQ={setQ} onSearch={() => { setSearch(q); setPage(1); }}>
        <label htmlFor="flt-type" className="sr-only">{t("submissions.type")}</label>
        <select id="flt-type" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="h-10 rounded-xl border border-input bg-card px-3 text-sm">
          <option value="">{t("submissions.allTypes")}</option>
          {SERVICE_FORM_TYPES.map((s) => <option key={s} value={s}>{t(`formType.${s}`)}</option>)}
        </select>
      </Filters>
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : isLoading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <DataTable data={data?.items ?? []} columns={columns} caption={t("submissions.enquiriesTitle")} />}
      <Pager data={data} onPage={setPage} />
    </>
  );
}

/** Renders the form's details object as readable rows (field names come from the shared schemas). */
function DetailsCard({ details }: { details: Record<string, unknown> }) {
  const { t } = useTranslation();
  const fmt = (v: unknown): string => {
    if (Array.isArray(v)) return v.map((x) => (x && typeof x === "object" ? Object.values(x).join(" × ") : String(x))).join(", ");
    if (v && typeof v === "object") return Object.entries(v).map(([k, x]) => `${k}: ${String(x)}`).join(" · ");
    if (typeof v === "boolean") return v ? "✓" : "—";
    return String(v ?? "");
  };
  const entries = Object.entries(details).filter(([, v]) => v !== "" && v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0));
  return (
    <Card>
      <h2 className="mb-2 font-bold">{t("submissions.details")}</h2>
      <dl>
        {entries.map(([k, v]) => (
          <DetailRow key={k} label={k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}>
            <span className="whitespace-pre-wrap">{fmt(v)}</span>
          </DetailRow>
        ))}
      </dl>
    </Card>
  );
}

export function EnquiryDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { data: e, error } = useQuery({ queryKey: ["enquiry", id], queryFn: () => api<Enquiry>(`/enquiries/${id}`), enabled: !!id });
  if (error) return <Alert tone="error">{t(errorKey(error))}</Alert>;
  if (!e) return <Loader2 className="size-5 animate-spin" aria-hidden="true" />;
  return (
    <>
      <Link to="/enquiries" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /> {t("submissions.back")}
      </Link>
      <PageHeader title={e.reference} intro={`${t(`formType.${e.type}`)} · ${t(`market.${e.country}`)} · ${formatDate(e.createdAt)}`} actions={<StatusBadge status={e.status} />} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <DetailsCard details={e.details} />
          <AttachmentsCard path={`/enquiries/${e.id}`} attachments={e.attachments} />
        </div>
        <div className="flex flex-col gap-4">
          <StatusPanel path={`/enquiries/${e.id}`} status={e.status} history={e.statusHistory} queryKey={["enquiry", id]} />
          <ContactCard contact={e.contact} />
        </div>
      </div>
    </>
  );
}
