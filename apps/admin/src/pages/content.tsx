import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { FileText, Loader2, Plus, Trash2 } from "lucide-react";
import {
  aboutContentSchema,
  legalContentSchema,
  serviceContentSchema,
  type PageKey,
  type ServiceKey,
  type VaPackage,
} from "@binshahid/shared/schemas";
import { minorToMajorInput, parseMajorToMinor } from "@binshahid/shared/money";
import { Button } from "~/components/ui/button";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { Field, Input, Textarea, Toggle } from "~/components/ui/field";
import { RichTextEditor } from "~/components/ui/rich-text-editor";
import { formatDate } from "~/components/submissions";
import { api, errorKey } from "~/lib/api";
import { cn } from "~/lib/cn";

type Content = Record<string, unknown>;
interface Doc {
  key: string;
  content: Content;
  updatedAt?: string;
}
type Selected = { kind: "services"; key: ServiceKey } | { kind: "pages"; key: PageKey };
type Item = { title: string; body: string };
type Pkg = VaPackage;

function schemaFor(sel: Selected) {
  if (sel.kind === "services") return serviceContentSchema;
  return sel.key === "about" ? aboutContentSchema : legalContentSchema;
}

/** CMS (T1.01, TECH-03): service pages, About and legal pages. Disclaimers are fixed in code. */
export function ContentPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["content"], queryFn: () => api<{ services: Doc[]; pages: Doc[] }>("/content") });
  const [selected, setSelected] = useState<Selected | null>(null);
  const [draft, setDraft] = useState<Content | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const doc = useMemo(() => {
    if (!data || !selected) return null;
    return (selected.kind === "services" ? data.services : data.pages).find((d) => d.key === selected.key) ?? null;
  }, [data, selected]);

  useEffect(() => {
    if (!selected && data) setSelected(data.services[0] ? { kind: "services", key: data.services[0].key as ServiceKey } : null);
  }, [data, selected]);
  // Load the document when it changes (including the refetch after saving).
  useEffect(() => {
    setDraft(doc ? structuredClone(doc.content) : null);
  }, [doc]);
  // Clear messages only when the editor switches to another page.
  useEffect(() => {
    setErrors({});
    setSaved(false);
  }, [selected?.kind, selected?.key]);

  const save = useMutation({
    mutationFn: (v: Content) => api(`/content/${selected!.kind}/${selected!.key}`, { method: "PUT", json: v }),
    onSuccess: async () => {
      setSaved(true);
      await qc.invalidateQueries({ queryKey: ["content"] });
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !draft) return;
    const parsed = schemaFor(selected).safeParse(draft);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message])));
      return;
    }
    setErrors({});
    save.mutate(parsed.data as Content);
  };

  const set = (k: string, v: unknown) => {
    setSaved(false);
    setDraft((d) => (d ? { ...d, [k]: v } : d));
  };
  const str = (k: string) => (draft?.[k] as string | undefined) ?? "";

  const navItem = (sel: Selected, label: string) => {
    const active = selected?.kind === sel.kind && selected.key === sel.key;
    return (
      <li key={`${sel.kind}-${sel.key}`}>
        <button
          type="button"
          onClick={() => setSelected(sel)}
          aria-current={active ? "page" : undefined}
          className={cn("flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm transition hover:bg-accent", active && "bg-ink-900 font-semibold text-white hover:bg-ink-800")}
        >
          <FileText className="size-4 shrink-0" aria-hidden="true" /> {label}
        </button>
      </li>
    );
  };

  if (error) return <Alert tone="error">{t(errorKey(error))}</Alert>;

  return (
    <>
      <PageHeader title={t("content.title")} intro={t("content.intro")} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label={t("content.title")} className="flex flex-col gap-4">
          <div>
            <h2 className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("content.services")}</h2>
            <ul className="flex flex-col gap-0.5">{data?.services.map((d) => navItem({ kind: "services", key: d.key as ServiceKey }, t(`content.keys.${d.key}`)))}</ul>
          </div>
          <div>
            <h2 className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("content.pages")}</h2>
            <ul className="flex flex-col gap-0.5">{data?.pages.map((d) => navItem({ kind: "pages", key: d.key as PageKey }, t(`content.keys.${d.key}`)))}</ul>
          </div>
        </nav>

        {selected && draft ? (
          <Card>
            <form noValidate onSubmit={submit} className="flex flex-col gap-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold">{t(`content.keys.${selected.key}`)}</h2>
                {doc?.updatedAt && <p className="text-xs text-muted-foreground">{t("content.updated", { date: formatDate(doc.updatedAt) })}</p>}
              </div>
              <Alert tone="info">{t("content.disclaimerNote")}</Alert>

              <Field id="c-title" label={t("content.fields.title")} error={errors.title}>
                <Input id="c-title" value={str("title")} onChange={(e) => set("title", e.target.value)} />
              </Field>

              {selected.kind === "services" && (
                <>
                  <Field id="c-intro" label={t("content.fields.intro")} error={errors.intro}>
                    <Textarea id="c-intro" rows={3} value={str("intro")} onChange={(e) => set("intro", e.target.value)} />
                  </Field>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field id="c-mt" label={t("content.fields.metaTitle")} hint={t("content.hints.metaTitle")} error={errors.metaTitle}>
                      <Input id="c-mt" value={str("metaTitle")} onChange={(e) => set("metaTitle", e.target.value)} />
                    </Field>
                    <Field id="c-md" label={t("content.fields.metaDescription")} hint={t("content.hints.metaDescription")} error={errors.metaDescription}>
                      <Textarea id="c-md" rows={2} value={str("metaDescription")} onChange={(e) => set("metaDescription", e.target.value)} />
                    </Field>
                  </div>
                  <Field id="c-ht" label={t("content.fields.highlightsTitle")} error={errors.highlightsTitle}>
                    <Input id="c-ht" value={str("highlightsTitle")} onChange={(e) => set("highlightsTitle", e.target.value)} />
                  </Field>
                  <ItemList id="hl" legend={t("content.fields.highlights")} items={(draft.highlights as Item[]) ?? []} max={10} errors={errors} path="highlights" onChange={(v) => set("highlights", v)} />
                  <Field id="c-pt" label={t("content.fields.processTitle")} error={errors.processTitle}>
                    <Input id="c-pt" value={str("processTitle")} onChange={(e) => set("processTitle", e.target.value)} />
                  </Field>
                  <ItemList id="ps" legend={t("content.fields.processSteps")} items={(draft.processSteps as Item[]) ?? []} max={8} errors={errors} path="processSteps" onChange={(v) => set("processSteps", v)} />
                  <ListField id="c-inc" label={t("content.fields.included")} hint={t("content.hints.included")} value={draft.included as string[] | undefined} errors={errors} path="included" onChange={(v) => set("included", v)} />
                  <ListField id="c-ninc" label={t("content.fields.notIncluded")} hint={t("content.hints.included")} value={draft.notIncluded as string[] | undefined} errors={errors} path="notIncluded" onChange={(v) => set("notIncluded", v)} />
                  {selected.key === "china" && <TransitFields value={draft.shippingTransit as Transit | undefined} errors={errors} onChange={(v) => set("shippingTransit", v)} />}
                  {Array.isArray(draft.packages) && <Packages packages={draft.packages as Pkg[]} errors={errors} onChange={(v) => set("packages", v)} />}
                </>
              )}

              {selected.kind === "pages" && selected.key === "about" && (
                <>
                  <Field id="c-intro" label={t("content.fields.intro")} error={errors.intro}>
                    <Textarea id="c-intro" rows={3} value={str("intro")} onChange={(e) => set("intro", e.target.value)} />
                  </Field>
                  <RichField id="c-profile" label={t("content.fields.profileHtml")} value={str("profileHtml")} error={errors.profileHtml} onChange={(v) => set("profileHtml", v)} />
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field id="c-fn" label={t("content.fields.founderName")} error={errors.founderName}>
                      <Input id="c-fn" value={str("founderName")} onChange={(e) => set("founderName", e.target.value)} />
                    </Field>
                    <Field id="c-fr" label={t("content.fields.founderRole")} error={errors.founderRole}>
                      <Input id="c-fr" value={str("founderRole")} onChange={(e) => set("founderRole", e.target.value)} />
                    </Field>
                  </div>
                  <RichField id="c-bio" label={t("content.fields.founderBioHtml")} value={str("founderBioHtml")} error={errors.founderBioHtml} onChange={(v) => set("founderBioHtml", v)} />
                  <Field id="c-cap" label={t("content.fields.capabilities")} hint={t("content.hints.onePerLine")} error={errors.capabilities ?? Object.entries(errors).find(([k]) => k.startsWith("capabilities."))?.[1]}>
                    <Textarea id="c-cap" rows={6} value={((draft.capabilities as string[]) ?? []).join("\n")} onChange={(e) => set("capabilities", e.target.value.split("\n"))} onBlur={(e) => set("capabilities", e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} />
                  </Field>
                </>
              )}

              {selected.kind === "pages" && selected.key !== "about" && (
                <>
                  <RichField id="c-body" label={t("content.fields.bodyHtml")} value={str("bodyHtml")} error={errors.bodyHtml} onChange={(v) => set("bodyHtml", v)} />
                  <Toggle id="c-draft" label={t("content.fields.draft")} help={t("content.hints.draft")} checked={Boolean(draft.draft)} onChange={(e) => set("draft", e.target.checked)} />
                </>
              )}

              {Object.keys(errors).length > 0 && <Alert tone="error">{t("content.fixErrors")}</Alert>}
              {save.error && <Alert tone="error">{t(errorKey(save.error))}</Alert>}
              {saved && <Alert tone="success">{t("content.saved")}</Alert>}
              <div className="flex gap-2">
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending && <Loader2 className="animate-spin" aria-hidden="true" />} {t("content.save")}
                </Button>
                <Button type="button" variant="outline" onClick={() => doc && setDraft(structuredClone(doc.content))}>
                  {t("content.reset")}
                </Button>
              </div>
            </form>
          </Card>
        ) : (
          <Card>
            <p className="text-sm text-muted-foreground">{data ? t("content.empty") : t("common.loading")}</p>
          </Card>
        )}
      </div>
    </>
  );
}

function RichField({ id, label, value, error, onChange }: { id: string; label: string; value: string; error?: string; onChange: (v: string) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <RichTextEditor id={id} label={label} value={value} onChange={onChange} />
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {t(error, { defaultValue: error })}
        </p>
      )}
    </div>
  );
}

function ItemList({ id, legend, items, max, errors, path, onChange }: { id: string; legend: string; items: Item[]; max: number; errors: Record<string, string>; path: string; onChange: (v: Item[]) => void }) {
  const { t } = useTranslation();
  const update = (i: number, patch: Partial<Item>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  return (
    <fieldset className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-semibold">{legend}</legend>
      {errors[path] && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {t(errors[path], { defaultValue: errors[path] })}
        </p>
      )}
      {items.map((it, i) => (
        <div key={i} className="grid gap-2 rounded-lg bg-muted/40 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
          <Field id={`${id}-${i}-t`} label={t("content.fields.itemTitle", { n: i + 1 })} error={errors[`${path}.${i}.title`]}>
            <Input id={`${id}-${i}-t`} value={it.title} onChange={(e) => update(i, { title: e.target.value })} />
          </Field>
          <Field id={`${id}-${i}-b`} label={t("content.fields.itemBody")} error={errors[`${path}.${i}.body`]}>
            <Textarea id={`${id}-${i}-b`} rows={2} value={it.body} onChange={(e) => update(i, { body: e.target.value })} />
          </Field>
          <Button type="button" variant="ghost" size="icon" className="self-end" aria-label={t("content.removeItem", { n: i + 1 })} onClick={() => onChange(items.filter((_, j) => j !== i))}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ))}
      {items.length < max && (
        <Button type="button" variant="outline" className="self-start" onClick={() => onChange([...items, { title: "", body: "" }])}>
          <Plus aria-hidden="true" /> {t("content.addItem")}
        </Button>
      )}
    </fieldset>
  );
}

function Packages({ packages, errors, onChange }: { packages: Pkg[]; errors: Record<string, string>; onChange: (v: Pkg[]) => void }) {
  const { t } = useTranslation();
  const update = (i: number, patch: Partial<Pkg>) => onChange(packages.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  return (
    <fieldset className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-semibold">{t("content.fields.packages")}</legend>
      <p className="text-xs text-muted-foreground">{t("content.hints.packages")}</p>
      {errors.packages && <p role="alert" className="text-xs font-medium text-destructive">{t(errors.packages)}</p>}
      {packages.map((p, i) => (
        <div key={p.tier} className="grid gap-2 rounded-lg bg-muted/40 p-3 md:grid-cols-2">
          <p className="text-sm font-semibold md:col-span-2">{t(`content.packageTiers.${p.tier}`)}</p>
          <Field id={`pkg-${i}-t`} label={t("content.fields.packageTitle")} error={errors[`packages.${i}.title`]}>
            <Input id={`pkg-${i}-t`} value={p.title} onChange={(e) => update(i, { title: e.target.value })} />
          </Field>
          <Field id={`pkg-${i}-b`} label={t("content.fields.itemBody")} error={errors[`packages.${i}.body`]}>
            <Textarea id={`pkg-${i}-b`} rows={2} value={p.body} onChange={(e) => update(i, { body: e.target.value })} />
          </Field>
          <Field id={`pkg-${i}-i`} label={t("content.fields.packageItems")} hint={t("content.hints.onePerLine")} className="md:col-span-2">
            <Textarea id={`pkg-${i}-i`} rows={4} value={p.items.join("\n")} onChange={(e) => update(i, { items: e.target.value.split("\n") })} onBlur={(e) => update(i, { items: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} />
          </Field>
          {(["AE", "SA"] as const).map((c) => (
            <PriceField key={c} id={`pkg-${i}-p${c}`} label={t(`content.fields.packagePrice${c}`)} value={p.monthlyPriceMinor[c]} onChange={(v) => update(i, { monthlyPriceMinor: { ...p.monthlyPriceMinor, [c]: v } })} />
          ))}
          <Field id={`pkg-${i}-c`} label={t("content.fields.packageConditions")} error={errors[`packages.${i}.conditions`]} className="md:col-span-2">
            <Textarea id={`pkg-${i}-c`} rows={2} value={p.conditions} onChange={(e) => update(i, { conditions: e.target.value })} />
          </Field>
        </div>
      ))}
    </fieldset>
  );
}

/** Money input in major units; stores minor units or null (empty = "Price in quotation"). */
function PriceField({ id, label, value, onChange }: { id: string; label: string; value: number | null; onChange: (v: number | null) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState(value == null ? "" : minorToMajorInput(value));
  const [bad, setBad] = useState(false);
  return (
    <Field id={id} label={label} error={bad ? t("validation.amount") : undefined}>
      <Input
        id={id}
        inputMode="decimal"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text.trim() === "") {
            setBad(false);
            onChange(null);
            return;
          }
          const minor = parseMajorToMinor(text);
          setBad(minor === null);
          if (minor !== null) onChange(minor);
        }}
      />
    </Field>
  );
}

/** A5: one item per line. Untouched (undefined) keeps the site's default wording; an empty list hides the column. */
function ListField({ id, label, hint, value, errors, path, onChange }: { id: string; label: string; hint: string; value: string[] | undefined; errors: Record<string, string>; path: string; onChange: (v: string[]) => void }) {
  const error = errors[path] ?? Object.entries(errors).find(([k]) => k.startsWith(`${path}.`))?.[1];
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <Textarea id={id} rows={4} value={(value ?? []).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} onBlur={(e) => onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} />
    </Field>
  );
}

type Transit = { sea_fcl: string; sea_lcl: string; air: string };
const TRANSIT_MODES = ["sea_fcl", "sea_lcl", "air"] as const;

/** A4: typical transit per shipping mode on the China page. Empty = "Confirmed in your quotation". */
function TransitFields({ value, errors, onChange }: { value: Transit | undefined; errors: Record<string, string>; onChange: (v: Transit) => void }) {
  const { t } = useTranslation();
  const v = value ?? { sea_fcl: "", sea_lcl: "", air: "" };
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-semibold">{t("content.fields.shippingTransit")}</legend>
      <p className="text-sm text-muted-foreground">{t("content.hints.shippingTransit")}</p>
      <div className="grid gap-4 md:grid-cols-3">
        {TRANSIT_MODES.map((m) => (
          <Field key={m} id={`c-tr-${m}`} label={t(`content.fields.transit.${m}`)} error={errors[`shippingTransit.${m}`]}>
            <Input id={`c-tr-${m}`} value={v[m]} onChange={(e) => onChange({ ...v, [m]: e.target.value })} />
          </Field>
        ))}
      </div>
    </fieldset>
  );
}
