import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useController, useFieldArray, useForm, type FieldValues, type Path, type UseFormRegister, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Loader2, Plus, Trash2 } from "lucide-react";
import {
  SETTINGS_EDITORS,
  SETTINGS_KEYS,
  SETTINGS_SCHEMAS,
  type SettingsKey,
  type SettingsValue,
} from "@binshahid/shared/schemas";
import { Button } from "~/components/ui/button";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { Field, Input, Textarea, Toggle } from "~/components/ui/field";
import { api, ApiError, errorKey } from "~/lib/api";
import { hasRole, useMe } from "~/lib/auth";
import { cn } from "~/lib/cn";

type AllSettings = { [K in SettingsKey]: SettingsValue<K> };

/** Settings screens for every key (T0.04). Fields are read-only for roles that can't edit the key. */
export function SettingsPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<SettingsKey>("site-settings");
  const { data, isLoading, error } = useQuery({ queryKey: ["settings"], queryFn: () => api<AllSettings>("/settings") });

  return (
    <>
      <PageHeader title={t("settings.title")} intro={t("settings.intro")} />
      <div role="tablist" aria-label={t("settings.title")} className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
        {SETTINGS_KEYS.map((k) => (
          <button
            key={k}
            role="tab"
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls={`panel-${k}`}
            onClick={() => setTab(k)}
            className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition", tab === k ? "bg-secondary text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
          >
            {t(`settings.tabs.${k}`)}
          </button>
        ))}
      </div>
      {isLoading && <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label={t("common.loading")} />}
      {error && <Alert tone="error">{t(errorKey(error))}</Alert>}
      {data && (
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          <SettingsForm key={tab} settingsKey={tab} value={data[tab]} />
        </div>
      )}
    </>
  );
}

function SettingsForm<K extends SettingsKey>({ settingsKey, value }: { settingsKey: K; value: SettingsValue<K> }) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const canEdit = hasRole(me, SETTINGS_EDITORS[settingsKey]);
  const [saved, setSaved] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- one form handles six schemas; each is validated by its own zod schema
  const form = useForm<FieldValues>({ resolver: zodResolver(SETTINGS_SCHEMAS[settingsKey] as any) as any, defaultValues: value as FieldValues });
  useEffect(() => form.reset(value as FieldValues), [value, form]);

  const save = useMutation({
    mutationFn: (v: unknown) => api<{ value: SettingsValue<K> }>(`/settings/${settingsKey}`, { method: "PUT", json: v }),
    onSuccess: async () => {
      setSaved(true);
      await qc.invalidateQueries({ queryKey: ["settings"] });
    },
  });

  return (
    <Card>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={form.handleSubmit((v) => {
          setSaved(false);
          save.mutate(v);
        })}
      >
        {!canEdit && <Alert tone="info">{t("settings.readOnly")}</Alert>}
        <fieldset disabled={!canEdit || save.isPending} className="flex flex-col gap-5">
          {settingsKey === "site-settings" && <SiteFields register={form.register} errors={form.formState.errors} />}
          {settingsKey === "site-settings" && <KeyFigureFields form={form} />}
          {settingsKey === "feature-flags" && <FlagFields register={form.register} />}
          {settingsKey === "country-settings" && <CountryFields register={form.register} />}
          {settingsKey === "notification-settings" && <NotifyFields form={form} />}
          {settingsKey === "ai-settings" && <AiFields register={form.register} />}
          {settingsKey === "navigation" && <NavFields form={form} />}
        </fieldset>
        {save.error && <Alert tone="error">{save.error instanceof ApiError && save.error.code === "validation_error" ? save.error.message : t(errorKey(save.error))}</Alert>}
        {saved && <Alert tone="success">{t("settings.saved")}</Alert>}
        {canEdit && (
          <div>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {save.isPending ? t("settings.saving") : t("settings.save")}
            </Button>
          </div>
        )}
      </form>
    </Card>
  );
}

type Reg = UseFormRegister<FieldValues>;
const err = (errors: Record<string, unknown>, path: string): string | undefined => {
  const node = path.split(".").reduce<unknown>((n, k) => (n && typeof n === "object" ? (n as Record<string, unknown>)[k] : undefined), errors);
  return node && typeof node === "object" && "message" in node ? String((node as { message: unknown }).message) : undefined;
};

function SiteFields({ register, errors }: { register: Reg; errors: Record<string, unknown> }) {
  const { t } = useTranslation();
  const fields: [Path<FieldValues>, string, "input" | "textarea"][] = [
    ["companyName", "companyName", "input"],
    ["contactEmail", "contactEmail", "input"],
    ["phone", "phone", "input"],
    ["whatsappNumber", "whatsappNumber", "input"],
    ["addresses.AE", "addressAE", "textarea"],
    ["addresses.SA", "addressSA", "textarea"],
    ["social.facebook", "facebook", "input"],
    ["social.instagram", "instagram", "input"],
    ["social.linkedin", "linkedin", "input"],
    ["defaultSeo.title", "seoTitle", "input"],
    ["defaultSeo.description", "seoDescription", "textarea"],
    ["analytics.ga4Id", "ga4Id", "input"],
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {fields.map(([path, label, kind]) => (
        <Field key={path} id={`site-${path}`} label={t(`settings.site.${label}`)} error={err(errors, path)}>
          {kind === "input" ? <Input id={`site-${path}`} {...register(path)} /> : <Textarea id={`site-${path}`} rows={2} {...register(path)} />}
        </Field>
      ))}
    </div>
  );
}

const FLAG_KEYS = ["customerPortal", "offersCustomsBrokerage", "offersInsurance", "offersDoorToDoor", "aiPricingAnswers", "whatsappNotifications", "arabicEnabled"] as const;
function FlagFields({ register }: { register: Reg }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {FLAG_KEYS.map((k) => (
        <Toggle key={k} id={`flag-${k}`} label={t(`settings.flags.${k}.label`)} help={t(`settings.flags.${k}.help`)} {...register(k)} />
      ))}
    </div>
  );
}

function CountryFields({ register }: { register: Reg }) {
  const { t } = useTranslation();
  return (
    <>
      <Alert tone="info">{t("settings.country.vatNote")}</Alert>
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-xl border border-border p-4">
            <input type="hidden" {...register(`countries.${i}.code`)} />
            <p className="font-display font-bold">{i === 0 ? "UAE · AED" : "KSA · SAR"}</p>
            <Toggle id={`c${i}-enabled`} label={t("settings.country.enabled")} {...register(`countries.${i}.enabled`)} />
            <Toggle id={`c${i}-vat`} label={t("settings.country.vatEnabled")} {...register(`countries.${i}.vatEnabled`)} />
            <Field id={`c${i}-rate`} label={t("settings.country.vatRate")}>
              <Input
                id={`c${i}-rate`}
                type="number"
                min={0}
                max={100}
                step={0.01}
                {...register(`countries.${i}.vatRateBasisPoints`, {
                  setValueAs: (v: string) => Math.round(Number(v) * 100),
                })}
                defaultValue={undefined}
              />
            </Field>
          </div>
        ))}
      </div>
    </>
  );
}

const EVENTS = ["rfq.new", "enquiry.new", "lead.new", "payment.updated"] as const;
/**
 * Event keys contain a dot ("rfq.new"), which react-hook-form reads as a nested path, so a registered
 * input would write to the wrong place and the address would be dropped. The whole `recipients`
 * object is updated as one field instead.
 */
function NotifyFields({ form }: { form: UseFormReturn<FieldValues> }) {
  const { t } = useTranslation();
  const { field } = useController({ control: form.control, name: "recipients" });
  const recipients = field.value as SettingsValue<"notification-settings">["recipients"];
  const [text, setText] = useState(() => Object.fromEntries(EVENTS.map((e) => [e, recipients[e].emails.join(", ")])));
  const errors = form.formState.errors as Record<string, unknown>;
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("settings.notify.help")}</p>
      {EVENTS.map((e) => (
        <Field key={e} id={`n-${e}`} label={t(`settings.notify.events.${e}`)} error={err(errors, `recipients.${e}.emails`) ?? recipients[e].emails.map((_, i) => err(errors, `recipients.${e}.emails.${i}`)).find(Boolean)}>
          <Input
            id={`n-${e}`}
            placeholder={t("settings.notify.placeholder")}
            value={text[e]}
            onBlur={field.onBlur}
            onChange={(ev) => {
              const v = ev.target.value;
              setText((prev) => ({ ...prev, [e]: v }));
              field.onChange({ ...recipients, [e]: { ...recipients[e], emails: v.split(",").map((x) => x.trim()).filter(Boolean) } });
            }}
          />
        </Field>
      ))}
    </>
  );
}

function AiFields({ register }: { register: Reg }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Toggle id="ai-enabled" label={t("settings.ai.enabled")} {...register("enabled")} className="md:col-span-2" />
      <Field id="ai-model" label={t("settings.ai.model")}>
        <Input id="ai-model" {...register("model")} />
      </Field>
      <Field id="ai-budget" label={t("settings.ai.monthlyBudgetUsd")}>
        <Input id="ai-budget" type="number" min={0} {...register("monthlyBudgetUsd", { valueAsNumber: true })} />
      </Field>
      <Field id="ai-max" label={t("settings.ai.maxMessagesPerSession")}>
        <Input id="ai-max" type="number" min={1} {...register("maxMessagesPerSession", { valueAsNumber: true })} />
      </Field>
      <Field id="ai-handoff" label={t("settings.ai.handoffMessage")} className="md:col-span-2">
        <Textarea id="ai-handoff" {...register("handoffMessage")} />
      </Field>
      <Field id="ai-disclaimer" label={t("settings.ai.disclaimer")} className="md:col-span-2">
        <Textarea id="ai-disclaimer" {...register("disclaimer")} />
      </Field>
    </div>
  );
}

/** A6: up to four key figures for Home/About. Real, client-approved numbers only; none = built-in neutral facts. */
function KeyFigureFields({ form }: { form: ReturnType<typeof useForm<FieldValues>> }) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "keyFigures" });
  const errors = form.formState.errors as Record<string, unknown>;
  return (
    <fieldset className="flex flex-col gap-3 border-t border-border pt-5">
      <legend className="text-sm font-semibold">{t("settings.figures.title")}</legend>
      <p className="text-sm text-muted-foreground">{t("settings.figures.hint")}</p>
      {fields.map((f, i) => (
        <div key={f.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] items-end gap-2">
          <Field id={`kf-v-${i}`} label={t("settings.figures.value")} error={err(errors, `keyFigures.${i}.value`)}>
            <Input id={`kf-v-${i}`} {...form.register(`keyFigures.${i}.value`)} />
          </Field>
          <Field id={`kf-l-${i}`} label={t("settings.figures.label")} error={err(errors, `keyFigures.${i}.label`)}>
            <Input id={`kf-l-${i}`} {...form.register(`keyFigures.${i}.label`)} />
          </Field>
          <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} aria-label={t("settings.figures.remove")}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ))}
      {fields.length < 4 && (
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => append({ value: "", label: "" })}>
          <Plus aria-hidden="true" /> {t("settings.figures.add")}
        </Button>
      )}
    </fieldset>
  );
}

function NavFields({ form }: { form: ReturnType<typeof useForm<FieldValues>> }) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "footerLinks" });
  return (
    <div className="flex flex-col gap-3">
      {fields.map((f, i) => (
        <div key={f.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
          <Field id={`nav-l-${i}`} label={t("settings.nav.label")}>
            <Input id={`nav-l-${i}`} {...form.register(`footerLinks.${i}.label`)} />
          </Field>
          <Field id={`nav-h-${i}`} label={t("settings.nav.href")}>
            <Input id={`nav-h-${i}`} {...form.register(`footerLinks.${i}.href`)} />
          </Field>
          <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} aria-label={t("settings.nav.remove")}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => append({ label: "", href: "/" })}>
        <Plus aria-hidden="true" /> {t("settings.nav.add")}
      </Button>
    </div>
  );
}
