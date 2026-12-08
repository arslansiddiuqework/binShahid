import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { formatDate, Pager, type Paged } from "~/components/submissions";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { api, errorKey } from "~/lib/api";
import { cn } from "~/lib/cn";

interface SessionRow {
  id: string;
  country?: "AE" | "SA";
  firstMessage: string;
  messageCount: number;
  flagged: boolean;
  handoff: boolean;
  lead?: string;
  aiModel?: string;
  costMicros: number;
  createdAt: string;
}
interface Transcript extends Omit<SessionRow, "firstMessage" | "messageCount"> {
  messages: { role: "user" | "assistant"; content: string; at: string; toolCalls?: { name: string }[]; flagReasons?: string[] }[];
}

const usd = (micros: number) => `$${(micros / 1_000_000).toFixed(3)}`;

/** AI chat transcripts (AI-09) for the sales team, with guardrail flags and cost. */
export function ChatsPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [flagged, setFlagged] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useQuery({ queryKey: ["chat-sessions", page, flagged], queryFn: () => api<Paged<SessionRow>>(`/chat-sessions?page=${page}&limit=20${flagged ? "&flagged=true" : ""}`) });
  const detail = useQuery({ queryKey: ["chat-session", openId], enabled: Boolean(openId), queryFn: () => api<Transcript>(`/chat-sessions/${openId}`) });

  const columns: AdminColumn<SessionRow>[] = [
    { accessorKey: "firstMessage", header: t("chats.firstMessage"), enableSorting: false, cell: ({ row }) => <span className="line-clamp-2 max-w-sm">{row.original.firstMessage || "—"}</span> },
    { accessorKey: "messageCount", header: t("chats.messages") },
    { accessorKey: "country", header: t("chats.market"), cell: ({ row }) => (row.original.country ? t(`market.${row.original.country}`) : "—") },
    {
      id: "flags",
      header: t("chats.outcome"),
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.flagged && <Badge tone="warning">{t("chats.flagged")}</Badge>}
          {row.original.lead && <Badge tone="success">{t("chats.lead")}</Badge>}
          {row.original.handoff && <Badge tone="muted">{t("chats.handoff")}</Badge>}
        </div>
      ),
    },
    { accessorKey: "costMicros", header: t("chats.cost"), cell: ({ row }) => usd(row.original.costMicros) },
    { accessorKey: "createdAt", header: t("submissions.created"), cell: ({ row }) => formatDate(row.original.createdAt) },
    {
      id: "open",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <Button variant="outline" size="sm" onClick={() => setOpenId(row.original.id)}>
          {t("chats.view")}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t("chats.title")} intro={t("chats.intro")} />
      <label className="mb-4 flex w-fit items-center gap-2 text-sm">
        <input type="checkbox" checked={flagged} onChange={(e) => { setFlagged(e.target.checked); setPage(1); }} /> {t("chats.onlyFlagged")}
      </label>
      <div className={cn("grid grid-cols-1 gap-6", openId && "xl:grid-cols-[minmax(0,1fr)_420px]")}>
        <div>
          {list.error ? <Alert tone="error">{t(errorKey(list.error))}</Alert> : list.isLoading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <DataTable data={list.data?.items ?? []} columns={columns} caption={t("chats.title")} />}
          <Pager data={list.data} onPage={setPage} />
        </div>
        {openId && (
          <Card className="self-start">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">{t("chats.transcript")}</h2>
              <Button variant="ghost" size="sm" onClick={() => setOpenId(null)}>{t("chats.close")}</Button>
            </div>
            {detail.error && <Alert tone="error">{t(errorKey(detail.error))}</Alert>}
            {detail.data && (
              <ol className="flex flex-col gap-3">
                {detail.data.messages.map((m, i) => (
                  <li key={i} className={cn("rounded-xl p-3 text-sm", m.role === "user" ? "bg-ink-900 text-white" : "border border-border bg-card")}>
                    <p className={cn("mb-1 text-xs font-semibold", m.role === "user" ? "text-ink-200" : "text-muted-foreground")}>
                      {m.role === "user" ? t("chats.visitor") : t("chats.assistant")} · {formatDate(m.at)}
                    </p>
                    <p className="whitespace-pre-line">{m.content}</p>
                    {m.toolCalls && m.toolCalls.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{t("chats.tools")}: {m.toolCalls.map((c) => c.name).join(", ")}</p>}
                    {m.flagReasons && m.flagReasons.length > 0 && <p className="mt-1 text-xs font-medium text-destructive">{t("chats.blocked")}: {m.flagReasons.join(", ")}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
