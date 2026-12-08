import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ExternalLink, Loader2 } from "lucide-react";
import { RFQ_STATUSES, type RfqStatus } from "@binshahid/shared/enums";
import { Button } from "~/components/ui/button";
import { Alert, Card } from "~/components/ui/card";
import { api, errorKey } from "~/lib/api";
import { cn } from "~/lib/cn";

export interface StatusEntry {
  status: RfqStatus;
  at: string;
  by?: string;
}
export interface Attachment {
  filename: string;
  contentType: string;
  size: number;
}
export interface Contact {
  name: string;
  company: string;
  country: "AE" | "SA";
  email: string;
  phone: string;
  whatsapp?: string;
}

const STATUS_TONE: Record<string, string> = {
  new: "bg-ink-100 text-ink-800",
  under_review: "bg-saffron-100 text-saffron-700",
  quotation_sent: "bg-accent text-accent-foreground",
  accepted: "bg-teal-50 text-teal-700",
  closed: "bg-muted text-muted-foreground",
  contacted: "bg-saffron-100 text-saffron-700",
  qualified: "bg-accent text-accent-foreground",
  converted: "bg-teal-50 text-teal-700",
};

export function StatusBadge({ status, ns = "rfqStatus" }: { status: string; ns?: "rfqStatus" | "leadStatus" }) {
  const { t } = useTranslation();
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_TONE[status] ?? "bg-muted")}>{t(`${ns}.${status}`)}</span>;
}

export const formatDate = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_minmax(0,1fr)] gap-3 border-b border-border py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words text-foreground">{children}</dd>
    </div>
  );
}

export function ContactCard({ contact }: { contact: Contact }) {
  const { t } = useTranslation();
  return (
    <Card>
      <h2 className="mb-2 font-bold">{t("submissions.contact")}</h2>
      <dl>
        <DetailRow label={t("submissions.name")}>{contact.name}</DetailRow>
        <DetailRow label={t("submissions.company")}>{contact.company}</DetailRow>
        <DetailRow label={t("submissions.market")}>{t(`market.${contact.country}`)}</DetailRow>
        <DetailRow label={t("submissions.email")}>
          <a href={`mailto:${contact.email}`} className="text-saffron-700 underline-offset-2 hover:underline">{contact.email}</a>
        </DetailRow>
        <DetailRow label={t("submissions.phone")}>{contact.phone}</DetailRow>
        {contact.whatsapp && <DetailRow label={t("submissions.whatsapp")}>{contact.whatsapp}</DetailRow>}
      </dl>
    </Card>
  );
}

/** Status change with full history (ADM-02). `path` is e.g. `/rfqs/<id>`. */
export function StatusPanel({ path, status, history, queryKey }: { path: string; status: RfqStatus; history: StatusEntry[]; queryKey: unknown[] }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [next, setNext] = useState<RfqStatus>(status);
  const save = useMutation({
    mutationFn: () => api(`${path}/status`, { method: "PATCH", json: { status: next } }),
    onSuccess: () => qc.invalidateQueries({ queryKey }),
  });
  return (
    <Card>
      <h2 className="mb-3 font-bold">{t("submissions.changeStatus")}</h2>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="status-select" className="sr-only">{t("submissions.status")}</label>
        <select id="status-select" value={next} onChange={(e) => setNext(e.target.value as RfqStatus)} className="h-10 rounded-xl border border-input bg-card px-3 text-sm">
          {RFQ_STATUSES.map((s) => (
            <option key={s} value={s}>{t(`rfqStatus.${s}`)}</option>
          ))}
        </select>
        <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending || next === status}>
          {save.isPending && <Loader2 className="animate-spin" aria-hidden="true" />} {t("submissions.save")}
        </Button>
      </div>
      {save.isSuccess && <Alert tone="success" className="mt-3">{t("submissions.saved")}</Alert>}
      {save.error && <Alert tone="error" className="mt-3">{t(errorKey(save.error))}</Alert>}
      <h3 className="mb-2 mt-5 text-sm font-semibold text-muted-foreground">{t("submissions.history")}</h3>
      <ol className="flex flex-col gap-2">
        {[...history].reverse().map((h, i) => (
          <li key={`${h.status}-${h.at}-${i}`} className="flex items-center justify-between gap-3 text-sm">
            <StatusBadge status={h.status} />
            <span className="text-xs text-muted-foreground">
              {formatDate(h.at)} · {h.by ? t("submissions.by") : t("submissions.system")}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export function AttachmentsCard({ path, attachments }: { path: string; attachments: Attachment[] }) {
  const { t } = useTranslation();
  return (
    <Card>
      <h2 className="mb-2 font-bold">{t("submissions.attachments")}</h2>
      {attachments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("submissions.noAttachments")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {attachments.map((a, i) => (
            <li key={`${a.filename}-${i}`} className="flex items-center justify-between gap-2 text-sm">
              <span className="truncate">{a.filename} <span className="text-xs text-muted-foreground">· {Math.max(1, Math.round(a.size / 1024))} KB</span></span>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  const { url } = await api<{ url: string }>(`${path}/attachments/${i}`);
                  window.open(url, "_blank", "noopener,noreferrer");
                }}
              >
                <ExternalLink aria-hidden="true" /> {t("submissions.open")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export interface Paged<T> {
  items: T[];
  page: number;
  pages: number;
  total: number;
}

export function Pager({ data, onPage }: { data: Paged<unknown> | undefined; onPage: (p: number) => void }) {
  const { t } = useTranslation();
  if (!data) return null;
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{t("submissions.page", { page: data.page, pages: data.pages, total: data.total })}</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>{t("submissions.prev")}</Button>
        <Button variant="outline" size="sm" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)}>{t("submissions.next")}</Button>
      </div>
    </div>
  );
}
