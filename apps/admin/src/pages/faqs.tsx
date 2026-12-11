import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { z } from "zod";
import { COUNTRIES, isOffered } from "@binshahid/shared/enums";
import { FAQ_CATEGORIES, FAQ_STATUSES, faqInputSchema, type FaqInput } from "@binshahid/shared/schemas";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { Field, Input, Textarea } from "~/components/ui/field";
import { formatDate } from "~/components/submissions";
import { api, errorKey } from "~/lib/api";

interface Faq extends FaqInput {
  id: string;
  lastReviewedAt?: string;
}

const EMPTY: FaqInput = { question: "", answer: "", category: "general", countries: ["AE", "SA"], status: "draft", order: 0 };

/** FAQ library (T1.04, AI-02): only published FAQs appear on the website and in the AI assistant. */
export function FaqsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Faq | null>(null);
  const [open, setOpen] = useState(false);
  const { data, error } = useQuery({ queryKey: ["faqs"], queryFn: () => api<{ items: Faq[] }>("/faqs") });
  const form = useForm<z.input<typeof faqInputSchema>, unknown, FaqInput>({ resolver: zodResolver(faqInputSchema), defaultValues: EMPTY });

  const save = useMutation({
    mutationFn: (v: FaqInput) => (editing ? api(`/faqs/${editing.id}`, { method: "PUT", json: v }) : api("/faqs", { method: "POST", json: v })),
    onSuccess: async () => {
      setOpen(false);
      setEditing(null);
      form.reset(EMPTY);
      await qc.invalidateQueries({ queryKey: ["faqs"] });
    },
  });
  const remove = useMutation({ mutationFn: (id: string) => api(`/faqs/${id}`, { method: "DELETE" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["faqs"] }) });

  const startEdit = (f: Faq | null) => {
    setEditing(f);
    form.reset(f ? { question: f.question, answer: f.answer, category: f.category, countries: f.countries, status: f.status, order: f.order } : EMPTY);
    setOpen(true);
  };

  const columns: AdminColumn<Faq>[] = [
    { accessorKey: "question", header: t("faqs.question"), cell: ({ row }) => <span className="font-medium">{row.original.question}<span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">{row.original.answer}</span></span> },
    { accessorKey: "category", header: t("faqs.category"), cell: ({ row }) => t(`faqs.categories.${row.original.category}`) },
    { id: "countries", header: t("faqs.countries"), enableSorting: false, cell: ({ row }) => row.original.countries.map((c) => t(`market.${c}`)).join(", ") },
    { accessorKey: "status", header: t("faqs.status"), cell: ({ row }) => <Badge tone={row.original.status === "published" ? "success" : "muted"}>{t(`faqs.statuses.${row.original.status}`)}</Badge> },
    { accessorKey: "lastReviewedAt", header: t("faqs.reviewed"), cell: ({ row }) => (row.original.lastReviewedAt ? formatDate(row.original.lastReviewedAt) : "—") },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" aria-label={`${t("faqs.edit")}: ${row.original.question}`} onClick={() => startEdit(row.original)}><Pencil aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" aria-label={`${t("faqs.delete")}: ${row.original.question}`} onClick={() => window.confirm(t("faqs.confirmDelete")) && remove.mutate(row.original.id)}><Trash2 aria-hidden="true" /></Button>
        </div>
      ),
    },
  ];

  const e = form.formState.errors;
  return (
    <>
      <PageHeader title={t("faqs.title")} intro={t("faqs.intro")} actions={<Button onClick={() => startEdit(null)}><Plus aria-hidden="true" /> {t("faqs.new")}</Button>} />
      {open && (
        <Card className="mb-6">
          <h2 className="mb-4 font-bold">{editing ? t("faqs.edit") : t("faqs.new")}</h2>
          <form noValidate className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit((v) => save.mutate(v))}>
            <Field id="faq-q" label={t("faqs.question")} error={e.question?.message} className="md:col-span-2">
              <Input id="faq-q" {...form.register("question")} />
            </Field>
            <Field id="faq-a" label={t("faqs.answer")} hint={t("faqs.answerHint")} error={e.answer?.message} className="md:col-span-2">
              <Textarea id="faq-a" rows={4} {...form.register("answer")} />
            </Field>
            <Field id="faq-cat" label={t("faqs.category")}>
              <select id="faq-cat" className="h-10 rounded-xl border border-input bg-card px-3 text-sm" {...form.register("category")}>
                {FAQ_CATEGORIES.filter((c) => isOffered(c) || c === form.formState.defaultValues?.category).map((c) => <option key={c} value={c}>{t(`faqs.categories.${c}`)}</option>)}
              </select>
            </Field>
            <Field id="faq-status" label={t("faqs.status")}>
              <select id="faq-status" className="h-10 rounded-xl border border-input bg-card px-3 text-sm" {...form.register("status")}>
                {FAQ_STATUSES.map((s) => <option key={s} value={s}>{t(`faqs.statuses.${s}`)}</option>)}
              </select>
            </Field>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">{t("faqs.countries")}</legend>
              <div className="flex gap-4">
                {COUNTRIES.map((c) => (
                  <label key={c} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" value={c} {...form.register("countries")} /> {t(`market.${c}`)}
                  </label>
                ))}
              </div>
              {e.countries && <p role="alert" className="text-xs text-destructive">{t(String(e.countries.message))}</p>}
            </fieldset>
            <Field id="faq-order" label={t("faqs.order")}>
              <Input id="faq-order" type="number" min={0} {...form.register("order", { valueAsNumber: true })} />
            </Field>
            {save.error && <Alert tone="error" className="md:col-span-2">{t(errorKey(save.error))}</Alert>}
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" aria-hidden="true" />} {t("faqs.save")}</Button>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("faqs.cancel")}</Button>
            </div>
          </form>
        </Card>
      )}
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : <DataTable data={data?.items ?? []} columns={columns} caption={t("faqs.title")} />}
    </>
  );
}
