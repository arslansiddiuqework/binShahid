import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type { FieldErrors, FieldValues, UseFormRegister } from "react-hook-form";
import { FileText, Loader2, Paperclip, Send, ShieldCheck, X } from "lucide-react";
import { COUNTRIES } from "@binshahid/shared/enums";
import { isAllowedUpload, MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES } from "@binshahid/shared/schemas";
import { Button } from "~/components/ui/button";
import { Choice, Field, Input, Select } from "~/components/ui/field";
import { cn } from "~/lib/cn";
import { PATHS } from "~/lib/site";
import { useRootData } from "~/lib/root-data";

/** Read a nested RHF error message (an i18n key) by dotted path. */
export function errorAt(errors: FieldErrors, path: string): string | undefined {
  let node: unknown = errors;
  for (const part of path.split(".")) {
    if (node && typeof node === "object" && part in node) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  if (node && typeof node === "object" && "message" in node) {
    const message = (node as { message?: unknown }).message;
    return typeof message === "string" ? message : undefined;
  }
  return undefined;
}

export function aria(errors: FieldErrors, path: string, id: string) {
  const err = errorAt(errors, path);
  return {
    "aria-invalid": err ? true : undefined,
    "aria-describedby": err ? `${id}-error` : `${id}-hint`,
  } as const;
}

export function FormSection({ title, children, className }: { title: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-4", className)}>
      <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
        <span className="h-4 w-1 rounded-full bg-saffron-500" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Common contact block (FORM-01). Expects the form to have a `contact` object. */
export function ContactFields<T extends FieldValues>({
  register,
  errors,
  idPrefix,
}: {
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  idPrefix: string;
}) {
  const { t } = useTranslation();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reg = register as unknown as UseFormRegister<any>;
  const f = (name: string) => `${idPrefix}-contact-${name}`;
  return (
    <FormSection title={t("forms.contactTitle")}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={f("name")} label={t("forms.name")} error={errorAt(errors, "contact.name")}>
          <Input id={f("name")} autoComplete="name" {...reg("contact.name")} {...aria(errors, "contact.name", f("name"))} />
        </Field>
        <Field id={f("company")} label={t("forms.company")} error={errorAt(errors, "contact.company")}>
          <Input id={f("company")} autoComplete="organization" {...reg("contact.company")} {...aria(errors, "contact.company", f("company"))} />
        </Field>
        <Field id={f("email")} label={t("forms.email")} error={errorAt(errors, "contact.email")}>
          <Input id={f("email")} type="email" autoComplete="email" placeholder={t("forms.emailPlaceholder")} {...reg("contact.email")} {...aria(errors, "contact.email", f("email"))} />
        </Field>
        <Field id={f("country")} label={t("forms.country")} error={errorAt(errors, "contact.country")}>
          <Select id={f("country")} {...reg("contact.country")} {...aria(errors, "contact.country", f("country"))}>
            <option value="">{t("forms.countryPlaceholder")}</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {t(`country.${c}_long`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={f("phone")} label={t("forms.phone")} error={errorAt(errors, "contact.phone")}>
          <Input id={f("phone")} type="tel" autoComplete="tel" placeholder={t("forms.phonePlaceholder")} {...reg("contact.phone")} {...aria(errors, "contact.phone", f("phone"))} />
        </Field>
        <Field id={f("whatsapp")} label={t("forms.whatsapp")} optional hint={t("forms.whatsappHint")} error={errorAt(errors, "contact.whatsapp")}>
          <Input id={f("whatsapp")} type="tel" placeholder={t("forms.phonePlaceholder")} {...reg("contact.whatsapp")} {...aria(errors, "contact.whatsapp", f("whatsapp"))} />
        </Field>
      </div>
    </FormSection>
  );
}

export function ConsentField<T extends FieldValues>({
  register,
  errors,
  id,
  name = "consent",
}: {
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  id: string;
  name?: string;
}) {
  const { t } = useTranslation();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reg = register as unknown as UseFormRegister<any>;
  const err = errorAt(errors, name);
  return (
    <div className="flex flex-col gap-1.5">
      <Choice
        type="checkbox"
        id={id}
        label={
          <span className="font-normal text-body">
            {t("forms.consent")}{" "}
            <Link to={`${PATHS.legal}/privacy`} className="font-medium text-saffron-700 underline underline-offset-2 hover:no-underline">
              {t("forms.privacyLink")}
            </Link>
          </span>
        }
        aria-invalid={err ? true : undefined}
        aria-describedby={err ? `${id}-error` : undefined}
        {...reg(name)}
      />
      {err && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-red-600">
          {t(err)}
        </p>
      )}
    </div>
  );
}

/**
 * Optional attachments (FORM-01): PDF/JPG/PNG/XLSX, ≤10 MB, max 5.
 * Files are kept in the browser until the upload API exists.
 */
export function UploadField({ id, files, onChange }: { id: string; files: File[]; onChange: (files: File[]) => void }) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const add = (list: FileList | null) => {
    if (!list) return;
    const incoming = Array.from(list);
    if (incoming.some((f) => f.size > MAX_UPLOAD_BYTES)) {
      setError(t("validation.fileSize"));
    } else if (incoming.some((f) => !isAllowedUpload(f))) {
      setError(t("validation.fileType"));
    } else if (files.length + incoming.length > MAX_UPLOAD_FILES) {
      setError(t("validation.fileCount", { max: MAX_UPLOAD_FILES }));
    } else {
      setError(null);
      onChange([...files, ...incoming]);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-ink-900">
        {t("forms.attachments")} <span className="font-normal text-muted-foreground">({t("common.optional")})</span>
      </span>
      <label
        htmlFor={id}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-sand-300 bg-sand-50 px-4 py-6 text-center transition hover:border-saffron-400 hover:bg-saffron-50"
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-white text-saffron-700 shadow-card">
          <Paperclip className="size-5" aria-hidden="true" />
        </span>
        <span className="text-sm font-semibold text-ink-900">{t("forms.attachmentsButton")}</span>
        <span className="text-xs text-muted-foreground">{t("forms.attachmentsHint")}</span>
        <input
          ref={inputRef}
          id={id}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.xlsx"
          className="sr-only"
          onChange={(e) => add(e.target.files)}
        />
      </label>
      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-xl border border-sand-200 bg-white px-3 py-2 text-sm">
              <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="flex-1 truncate">{f.name}</span>
              <span className="text-xs text-muted-foreground">{Math.max(1, Math.round(f.size / 1024))} KB</span>
              <button
                type="button"
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                className="rounded-full p-1 text-muted-foreground hover:bg-sand-100 hover:text-ink-900"
                aria-label={`${t("common.remove")} ${f.name}`}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Cloudflare Turnstile (FORM-01). Renders the widget when TURNSTILE_SITE_KEY is configured and
 * reports the token; until then it shows a neutral note and the API skips the check.
 */
export function TurnstileSlot({ onToken }: { onToken?: (token: string) => void }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!config.turnstileSiteKey || !ref.current) return;
    const el = ref.current;
    const render = () => {
      const ts = (window as unknown as { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => void } }).turnstile;
      ts?.render(el, { sitekey: config.turnstileSiteKey, callback: (token: string) => onToken?.(token) });
    };
    if ((window as unknown as { turnstile?: unknown }).turnstile) return render();
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
  }, [config.turnstileSiteKey, onToken]);

  if (config.turnstileSiteKey) return <div ref={ref} />;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-xs text-muted-foreground">
      <ShieldCheck className="size-4 shrink-0 text-teal-600" aria-hidden="true" />
      <span>
        <span className="font-semibold text-ink-900">{t("forms.turnstile")}</span> · {t("forms.turnstileHint")}
      </span>
    </div>
  );
}

/** Shows a submission error (i18n key) above the submit button. */
export function SubmitError({ error }: { error: string | null }) {
  const { t } = useTranslation();
  if (!error) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
      {t(error)}
    </p>
  );
}

export function SubmitButton({ pending, label }: { pending: boolean; label?: string }) {
  const { t } = useTranslation();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
      {pending ? t("forms.submitting") : (label ?? t("forms.submit"))}
    </Button>
  );
}

export function FormErrorSummary({ show }: { show: boolean }) {
  const { t } = useTranslation();
  if (!show) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
      {t("validation.formErrors")}
    </p>
  );
}

/** Wraps an enquiry form in a card with title and intro. */
export function FormCard({ id, title, intro, children }: { id?: string; title: string; intro?: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div id={id} className="scroll-mt-32 rounded-[1.75rem] border border-sand-200 bg-white p-5 shadow-card sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-saffron-700">{t("sections.formEyebrow")}</p>
      <h2 className="mt-2 text-2xl font-bold sm:text-[1.7rem]">{title}</h2>
      {intro && <p className="mt-2 text-[15px] text-muted-foreground">{intro}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

export { COUNTRIES };
