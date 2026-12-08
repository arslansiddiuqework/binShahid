import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ExternalLink, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { Field, Input } from "~/components/ui/field";
import { api, ApiError, errorKey } from "~/lib/api";

interface MediaItem {
  id: string;
  filename: string;
  contentType: string;
  size: number;
  alt: string;
  createdAt: string;
}

/** Media library (T0.04): upload with required alt text, list, open (signed URL), delete. */
export function MediaPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const list = useQuery({ queryKey: ["media"], queryFn: () => api<{ items: MediaItem[] }>("/media") });

  const upload = useMutation({
    mutationFn: async () => {
      const file = fileRef.current?.files?.[0];
      if (!file) throw new Error(t("validation.required"));
      const body = new FormData();
      body.set("alt", alt);
      body.set("file", file);
      return api<MediaItem>("/media", { method: "POST", body });
    },
    onSuccess: async () => {
      setAlt("");
      if (fileRef.current) fileRef.current.value = "";
      await qc.invalidateQueries({ queryKey: ["media"] });
    },
    onError: (e) => setFormError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : t(errorKey(e))),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api<void>(`/media/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["media"] }),
  });

  const columns: AdminColumn<MediaItem>[] = [
    { accessorKey: "filename", header: t("media.filename"), cell: ({ row }) => <span className="font-medium">{row.original.filename}<span className="block text-xs text-muted-foreground">{row.original.alt}</span></span> },
    { accessorKey: "contentType", header: t("media.type") },
    { accessorKey: "size", header: t("media.size"), cell: ({ getValue }) => `${Math.max(1, Math.round(Number(getValue()) / 1024))} KB` },
    { accessorKey: "createdAt", header: t("media.uploaded"), cell: ({ getValue }) => new Date(String(getValue())).toLocaleString("en-GB") },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${t("media.open")} ${row.original.filename}`}
            onClick={async () => {
              const { url } = await api<{ url: string }>(`/media/${row.original.id}/url`);
              window.open(url, "_blank", "noopener,noreferrer");
            }}
          >
            <ExternalLink aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${t("media.delete")} ${row.original.filename}`}
            onClick={() => window.confirm(t("media.confirmDelete")) && remove.mutate(row.original.id)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t("media.title")} intro={t("media.intro")} />
      <Card className="mb-6">
        <form
          className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            setFormError(null);
            if (!alt.trim()) return setFormError(t("validation.required"));
            upload.mutate();
          }}
        >
          <Field id="media-file" label={t("media.file")}>
            <input id="media-file" ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.xlsx" className="text-sm file:me-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium" />
          </Field>
          <Field id="media-alt" label={t("media.alt")} hint={t("media.altHint")}>
            <Input id="media-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={250} />
          </Field>
          <Button type="submit" disabled={upload.isPending}>
            {upload.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
            {upload.isPending ? t("media.uploading") : t("media.upload")}
          </Button>
        </form>
        {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
      </Card>
      {list.error ? <Alert tone="error">{t(errorKey(list.error))}</Alert> : <DataTable data={list.data?.items ?? []} columns={columns} caption={t("media.title")} />}
    </>
  );
}
