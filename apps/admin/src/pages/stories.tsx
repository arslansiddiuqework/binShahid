import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { z } from "zod";
import { COUNTRIES, isOffered } from "@binshahid/shared/enums";
import { MAX_STORY_SCREENSHOTS, STORY_SERVICES, STORY_STATUSES, storyInputSchema, type StoryInput, type StoryVideo } from "@binshahid/shared/schemas";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { DataTable, type AdminColumn } from "~/components/ui/data-table";
import { Field, Input, Textarea, Toggle } from "~/components/ui/field";
import { api, errorKey } from "~/lib/api";

interface StoryDoc {
  id: string;
  title: string;
  slug: string;
  clientName: string;
  showClientName: boolean;
  country?: "AE" | "SA";
  service: StoryInput["service"];
  summary: string;
  body: string;
  video?: StoryVideo;
  screenshots: { media: string; alt: string; caption: string }[];
  consent?: { confirmed: boolean; date?: string; reference: string };
  status: StoryInput["status"];
  order: number;
}
interface MediaItem {
  id: string;
  filename: string;
  contentType: string;
  alt: string;
}

const EMPTY: StoryInput = {
  title: "",
  slug: "",
  clientName: "",
  showClientName: false,
  country: "",
  service: "wholesale",
  summary: "",
  body: "",
  videoUrl: "",
  screenshots: [],
  consent: { confirmed: false, date: "", reference: "" },
  status: "draft",
  order: 0,
};
const IMAGE = /^image\/(jpeg|png|webp)$/;
const selectCls = "h-10 rounded-xl border border-input bg-card px-3 text-sm";

const videoUrl = (v?: StoryVideo) => (!v ? "" : v.provider === "youtube" ? `https://youtu.be/${v.videoId}` : `https://vimeo.com/${v.videoId}`);
const toInput = (s: StoryDoc): StoryInput => ({
  title: s.title,
  slug: s.slug,
  clientName: s.clientName,
  showClientName: s.showClientName,
  country: s.country ?? "",
  service: s.service,
  summary: s.summary,
  body: s.body,
  videoUrl: videoUrl(s.video),
  screenshots: s.screenshots.map((x) => ({ mediaId: x.media, alt: x.alt, caption: x.caption })),
  consent: { confirmed: s.consent?.confirmed ?? false, date: s.consent?.date?.slice(0, 10) ?? "", reference: s.consent?.reference ?? "" },
  status: s.status,
  order: s.order,
});
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

/**
 * Client Success Stories (T1.27, STORY-01..05). A story can only be published with the client's written
 * consent recorded; screenshots come from the media library and must already have sensitive details blurred.
 */
export function StoriesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<StoryDoc | null>(null);
  const [open, setOpen] = useState(false);
  const { data, error } = useQuery({ queryKey: ["stories"], queryFn: () => api<{ items: StoryDoc[] }>("/success-stories") });
  const media = useQuery({ queryKey: ["media"], queryFn: () => api<{ items: MediaItem[] }>("/media"), enabled: open });
  const images = (media.data?.items ?? []).filter((m) => IMAGE.test(m.contentType));
  const form = useForm<z.input<typeof storyInputSchema>, unknown, StoryInput>({ resolver: zodResolver(storyInputSchema), defaultValues: EMPTY });
  const shots = useFieldArray({ control: form.control, name: "screenshots" });

  const save = useMutation({
    mutationFn: (v: StoryInput) => (editing ? api(`/success-stories/${editing.id}`, { method: "PUT", json: v }) : api("/success-stories", { method: "POST", json: v })),
    onSuccess: async () => {
      setOpen(false);
      setEditing(null);
      form.reset(EMPTY);
      await qc.invalidateQueries({ queryKey: ["stories"] });
    },
  });
  const remove = useMutation({ mutationFn: (id: string) => api(`/success-stories/${id}`, { method: "DELETE" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["stories"] }) });

  const startEdit = (s: StoryDoc | null) => {
    setEditing(s);
    form.reset(s ? toInput(s) : EMPTY);
    save.reset();
    setOpen(true);
  };

  const columns: AdminColumn<StoryDoc>[] = [
    { accessorKey: "title", header: t("stories.storyTitle"), cell: ({ row }) => <span className="font-medium">{row.original.title}<span className="mt-0.5 block font-mono text-xs text-muted-foreground">/success-stories/{row.original.slug}</span></span> },
    { accessorKey: "service", header: t("stories.service"), cell: ({ row }) => t(`stories.services.${row.original.service}`) },
    { id: "media", header: t("stories.media"), enableSorting: false, cell: ({ row }) => [row.original.video ? t("stories.hasVideo") : null, row.original.screenshots.length ? t("stories.shotCount", { count: row.original.screenshots.length }) : null].filter(Boolean).join(" · ") || "—" },
    { id: "consent", header: t("stories.consent"), enableSorting: false, cell: ({ row }) => <Badge tone={row.original.consent?.confirmed ? "success" : "warning"}>{row.original.consent?.confirmed ? t("stories.consentOk") : t("stories.consentMissing")}</Badge> },
    { accessorKey: "status", header: t("stories.status"), cell: ({ row }) => <Badge tone={row.original.status === "published" ? "success" : "muted"}>{t(`stories.statuses.${row.original.status}`)}</Badge> },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" aria-label={`${t("stories.edit")}: ${row.original.title}`} onClick={() => startEdit(row.original)}><Pencil aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" aria-label={`${t("stories.delete")}: ${row.original.title}`} onClick={() => window.confirm(t("stories.confirmDelete")) && remove.mutate(row.original.id)}><Trash2 aria-hidden="true" /></Button>
        </div>
      ),
    },
  ];

  const e = form.formState.errors;
  const err = (m?: string) => (m ? t(m) : undefined);
  return (
    <>
      <PageHeader title={t("stories.title")} intro={t("stories.intro")} actions={<Button onClick={() => startEdit(null)}><Plus aria-hidden="true" /> {t("stories.new")}</Button>} />
      {open && (
        <Card className="mb-6">
          <h2 className="mb-4 font-bold">{editing ? t("stories.edit") : t("stories.new")}</h2>
          <form noValidate className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit((v) => save.mutate(v))}>
            <Field id="st-title" label={t("stories.storyTitle")} error={err(e.title?.message)}>
              <Input id="st-title" {...form.register("title", { onBlur: (ev) => !form.getValues("slug") && form.setValue("slug", slugify(ev.target.value)) })} />
            </Field>
            <Field id="st-slug" label={t("stories.slug")} hint={t("stories.slugHint")} error={err(e.slug?.message)}>
              <Input id="st-slug" {...form.register("slug")} />
            </Field>
            <Field id="st-client" label={t("stories.clientName")} error={err(e.clientName?.message)}>
              <Input id="st-client" {...form.register("clientName")} />
            </Field>
            <div className="flex items-end pb-2">
              <Toggle id="st-show" label={t("stories.showClientName")} help={t("stories.showClientNameHelp")} {...form.register("showClientName")} />
            </div>
            <Field id="st-service" label={t("stories.service")}>
              <select id="st-service" className={selectCls} {...form.register("service")}>
                {STORY_SERVICES.filter((s) => isOffered(s) || s === form.formState.defaultValues?.service).map((s) => <option key={s} value={s}>{t(`stories.services.${s}`)}</option>)}
              </select>
            </Field>
            <Field id="st-country" label={t("stories.country")}>
              <select id="st-country" className={selectCls} {...form.register("country")}>
                <option value="">{t("stories.countryNone")}</option>
                {COUNTRIES.map((c) => <option key={c} value={c}>{t(`market.${c}`)}</option>)}
              </select>
            </Field>
            <Field id="st-summary" label={t("stories.summary")} hint={t("stories.summaryHint")} error={err(e.summary?.message)} className="md:col-span-2">
              <Textarea id="st-summary" rows={3} {...form.register("summary")} />
            </Field>
            <Field id="st-body" label={t("stories.body")} hint={t("stories.bodyHint")} error={err(e.body?.message)} className="md:col-span-2">
              <Textarea id="st-body" rows={5} {...form.register("body")} />
            </Field>
            <Field id="st-video" label={t("stories.videoUrl")} hint={t("stories.videoHint")} error={err(e.videoUrl?.message)} className="md:col-span-2">
              <Input id="st-video" inputMode="url" placeholder="https://youtu.be/…" {...form.register("videoUrl")} />
            </Field>

            <fieldset className="flex flex-col gap-3 rounded-xl border border-border p-4 md:col-span-2">
              <legend className="px-1 text-sm font-semibold">{t("stories.screenshots")}</legend>
              <p className="text-xs text-muted-foreground">{t("stories.screenshotsHint")}</p>
              {shots.fields.map((f, i) => (
                <div key={f.id} className="grid gap-2 rounded-lg bg-muted/40 p-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                  <Field id={`st-shot-${i}`} label={t("stories.image")} error={err(e.screenshots?.[i]?.mediaId?.message)}>
                    <select
                      id={`st-shot-${i}`}
                      className={selectCls}
                      {...form.register(`screenshots.${i}.mediaId`, {
                        onChange: (ev) => {
                          const m = images.find((x) => x.id === ev.target.value);
                          if (m && !form.getValues(`screenshots.${i}.alt`)) form.setValue(`screenshots.${i}.alt`, m.alt);
                        },
                      })}
                    >
                      <option value="">{t("stories.chooseImage")}</option>
                      {images.map((m) => <option key={m.id} value={m.id}>{m.filename}</option>)}
                    </select>
                  </Field>
                  <Field id={`st-alt-${i}`} label={t("stories.alt")} error={err(e.screenshots?.[i]?.alt?.message)}>
                    <Input id={`st-alt-${i}`} {...form.register(`screenshots.${i}.alt`)} />
                  </Field>
                  <Field id={`st-cap-${i}`} label={t("stories.caption")}>
                    <Input id={`st-cap-${i}`} {...form.register(`screenshots.${i}.caption`)} />
                  </Field>
                  <Button type="button" variant="ghost" size="icon" className="self-end" aria-label={t("stories.removeShot", { n: i + 1 })} onClick={() => shots.remove(i)}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              ))}
              {shots.fields.length < MAX_STORY_SCREENSHOTS && (
                <Button type="button" variant="outline" className="w-fit" onClick={() => shots.append({ mediaId: "", alt: "", caption: "" })} disabled={media.isSuccess && images.length === 0}>
                  <Plus aria-hidden="true" /> {t("stories.addShot")}
                </Button>
              )}
              {media.isSuccess && images.length === 0 && <p className="text-xs text-muted-foreground">{t("stories.noImages")}</p>}
            </fieldset>

            <fieldset className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50/50 p-4 md:col-span-2">
              <legend className="px-1 text-sm font-semibold">{t("stories.consentTitle")}</legend>
              <p className="text-xs text-muted-foreground">{t("stories.consentHint")}</p>
              <Toggle id="st-consent" label={t("stories.consentConfirmed")} {...form.register("consent.confirmed")} />
              {e.consent?.confirmed && <p role="alert" className="text-xs font-medium text-destructive">{t(String(e.consent.confirmed.message))}</p>}
              <div className="grid gap-3 md:grid-cols-2">
                <Field id="st-consent-date" label={t("stories.consentDate")} error={err(e.consent?.date?.message)}>
                  <Input id="st-consent-date" type="date" {...form.register("consent.date")} />
                </Field>
                <Field id="st-consent-ref" label={t("stories.consentRef")} hint={t("stories.consentRefHint")} error={err(e.consent?.reference?.message)}>
                  <Input id="st-consent-ref" {...form.register("consent.reference")} />
                </Field>
              </div>
            </fieldset>

            <Field id="st-status" label={t("stories.status")}>
              <select id="st-status" className={selectCls} {...form.register("status")}>
                {STORY_STATUSES.map((s) => <option key={s} value={s}>{t(`stories.statuses.${s}`)}</option>)}
              </select>
            </Field>
            <Field id="st-order" label={t("stories.order")}>
              <Input id="st-order" type="number" min={0} {...form.register("order", { valueAsNumber: true })} />
            </Field>
            {save.error && <Alert tone="error" className="md:col-span-2">{t(errorKey(save.error))}</Alert>}
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" aria-hidden="true" />} {t("stories.save")}</Button>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("stories.cancel")}</Button>
            </div>
          </form>
        </Card>
      )}
      {error ? <Alert tone="error">{t(errorKey(error))}</Alert> : <DataTable data={data?.items ?? []} columns={columns} caption={t("stories.title")} />}
    </>
  );
}
