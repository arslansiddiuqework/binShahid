import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2 } from "lucide-react";
import { RFQ_STATUSES, type Currency, type PrepRequirement, type RfqStatus, type SupplyModel } from "@binshahid/shared/enums";
import { formatMoney } from "@binshahid/shared/money";
import { AttachmentsCard, ContactCard, formatDate, Pager, StatusBadge, StatusPanel, type Attachment, type Contact, type Paged, type StatusEntry } from "~/components/submissions";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { Input } from "~/components/ui/field";
import { api, errorKey } from "~/lib/api";

interface Rfq {
  id: string;
  reference: string;
  country: "AE" | "SA";
  currency: Currency;
  supplyModel: SupplyModel;
  lines: { sku: string; name: string; qty: number; moqAtRequest: number; indicativeUnitPriceMinor?: number | null }[];
  contact: Contact;
  notes?: string;
  prepRequirements?: PrepRequirement[];
  attachments: Attachment[];
  status: RfqStatus;
  statusHistory: StatusEntry[];
  createdAt: string;
}

/** RFQ list for sales (T2.07, ADM-02). */
export function RfqsPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const params = new URLSearchParams({ page: String(page), limit: "20", ...(status ? { status } : {}), ...(search ? { q: search } : {}) });
  const { data, error, isLoading } = useQuery({ queryKey: ["rfqs", params.toString()], queryFn: () => api<Paged<Rfq>>(`/rfqs?${params}`) });

  const columns: AdminColumn<Rfq>[] = [
    { accessorKey: "reference", header: t("submissions.reference"), cell: ({ row }) => <Link to={`/rfqs/${row.original.id}`} className="font-mono font-semibold text-saffron-700 hover:underline">{row.original.reference}</Link> },
    { id: "company", header: t("submissions.company"), enableSorting: false, cell: ({ row }) => <span>{row.original.contact.company}<span className="block text-xs text-muted-foreground">{row.original.contact.email}</span></span> },
    { accessorKey: "country", header: t("submissions.market"), cell: ({ row }) => t(`market.${row.original.country}`) },
    { accessorKey: "supplyModel", header: t("submissions.supplyModel"), cell: ({ row }) => t(`supplyModel.${row.original.supplyModel}`) },
    { id: "lines", header: t("submissions.products"), enableSorting: false, cell: ({ row }) => t("submissions.lines", { count: row.original.lines.length }) },
    { accessorKey: "status", header: t("submissions.status"), cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "createdAt", header: t("submissions.created"), cell: ({ row }) => formatDate(row.original.createdAt) },
  ];

  return (
    <>
      <PageHeader title={t("submissions.rfqsTitle")} intro={t("submissions.rfqsIntro")} />
      <Filters status={status} onStatus={(s) => { setStatus(s); setPage(1); }} q={q} onQ={setQ} onSearch={() => { setSearch(q); setPage(1); }} />
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : isLoading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <DataTable data={data?.items ?? []} columns={columns} caption={t("submissions.rfqsTitle")} />}
      <Pager data={data} onPage={setPage} />
    </>
  );
}

export function Filters({ status, onStatus, q, onQ, onSearch, children }: { status: string; onStatus: (s: string) => void; q: string; onQ: (s: string) => void; onSearch: () => void; children?: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <form className="mb-4 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); onSearch(); }}>
      <label htmlFor="flt-status" className="sr-only">{t("submissions.status")}</label>
      <select id="flt-status" value={status} onChange={(e) => onStatus(e.target.value)} className="h-10 rounded-xl border border-input bg-card px-3 text-sm">
        <option value="">{t("submissions.allStatuses")}</option>
        {RFQ_STATUSES.map((s) => <option key={s} value={s}>{t(`rfqStatus.${s}`)}</option>)}
      </select>
      {children}
      <label htmlFor="flt-q" className="sr-only">{t("submissions.search")}</label>
      <Input id="flt-q" value={q} onChange={(e) => onQ(e.target.value)} placeholder={t("submissions.search")} className="max-w-xs" />
    </form>
  );
}

/** RFQ detail: lines with indicative prices, contact, attachments and status history. */
export function RfqDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { data: rfq, error } = useQuery({ queryKey: ["rfq", id], queryFn: () => api<Rfq>(`/rfqs/${id}`), enabled: !!id });
  if (error) return <Alert tone="error">{t(errorKey(error))}</Alert>;
  if (!rfq) return <Loader2 className="size-5 animate-spin" aria-hidden="true" />;
  return (
    <>
      <Link to="/rfqs" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /> {t("submissions.back")}
      </Link>
      <PageHeader title={rfq.reference} intro={`${t(`supplyModel.${rfq.supplyModel}`)} · ${t(`market.${rfq.country}`)} · ${formatDate(rfq.createdAt)}`} actions={<StatusBadge status={rfq.status} />} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card>
            <h2 className="mb-3 font-bold">{t("submissions.products")}</h2>
            <div className="overflow-x-auto rounded-lg focus-visible:outline-2 focus-visible:outline-ring" tabIndex={0} role="region" aria-label={t("submissions.products")}>
              <table className="w-full min-w-[32rem] text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-2 text-start">{t("submissions.products")}</th>
                    <th scope="col" className="py-2 text-end">{t("submissions.qty")}</th>
                    <th scope="col" className="py-2 text-end">{t("submissions.moq")}</th>
                    <th scope="col" className="py-2 text-end">{t("submissions.unitPrice")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rfq.lines.map((l) => (
                    <tr key={l.sku}>
                      <td className="py-2">{l.name}<span className="block font-mono text-xs text-muted-foreground">{l.sku}</span></td>
                      <td className="py-2 text-end">{l.qty.toLocaleString("en-US")}</td>
                      <td className="py-2 text-end">{l.moqAtRequest.toLocaleString("en-US")}</td>
                      <td className="py-2 text-end">{l.indicativeUnitPriceMinor != null ? formatMoney(l.indicativeUnitPriceMinor, rfq.currency) : t("submissions.priceOnRequest")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{t("submissions.indicative")}</p>
          </Card>
          {rfq.prepRequirements && rfq.prepRequirements.length > 0 && (
            <Card>
              <h2 className="mb-2 font-bold">{t("submissions.preparation")}</h2>
              <p className="text-sm">{rfq.prepRequirements.map((p) => t(`prep.${p}`)).join(", ")}</p>
            </Card>
          )}
          {rfq.notes && (
            <Card>
              <h2 className="mb-2 font-bold">{t("submissions.notes")}</h2>
              <p className="whitespace-pre-wrap text-sm">{rfq.notes}</p>
            </Card>
          )}
          <AttachmentsCard path={`/rfqs/${rfq.id}`} attachments={rfq.attachments} />
        </div>
        <div className="flex flex-col gap-4">
          <StatusPanel path={`/rfqs/${rfq.id}`} status={rfq.status} history={rfq.statusHistory} queryKey={["rfq", id]} />
          <ContactCard contact={rfq.contact} />
        </div>
      </div>
    </>
  );
}
