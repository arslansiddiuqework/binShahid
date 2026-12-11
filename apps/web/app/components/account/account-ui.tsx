import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type { FieldErrors, UseFormRegisterReturn } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { COUNTRIES } from "@binshahid/shared/enums";
import { aria, errorAt } from "~/components/forms/form-kit";
import { Section } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { Choice, Field, Input, Select, Textarea } from "~/components/ui/field";
import { cn } from "~/lib/cn";
import { useCustomer } from "~/lib/customer";
import { useRootData } from "~/lib/root-data";
import { PATHS } from "~/lib/site";

/** Centred card used by every sign-in and sign-up page. */
export function AccountCard({ title, intro, wide, children, footer }: { title: string; intro?: ReactNode; wide?: boolean; children?: ReactNode; footer?: ReactNode }) {
  return (
    <Section className="!py-10 lg:!py-14">
      <div className={cn("mx-auto rounded-card border border-sand-200 bg-white p-6 shadow-card sm:p-8", wide ? "max-w-2xl" : "max-w-md")}>
        <h1 className="text-[1.75rem] font-extrabold leading-tight lg:text-[2rem]">{title}</h1>
        {intro && <p className="mt-2 text-body">{intro}</p>}
        {children && <div className="mt-6 flex flex-col gap-5">{children}</div>}
        {footer && <p className="mt-6 border-t border-sand-200 pt-5 text-sm text-body">{footer}</p>}
      </div>
    </Section>
  );
}

export const textLink = "font-semibold text-teal-700 underline underline-offset-2 hover:no-underline";

/** Google's multicolour "G" (brand rules: unchanged colours on white). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8a10.1 10.1 0 0 1-4.4 6.6v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.1z" />
      <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.9-12.3-9.1H4.3v5.7A22 22 0 0 0 24 46z" />
      <path fill="#FBBC05" d="M11.7 28.1a13.2 13.2 0 0 1 0-8.2v-5.7H4.3a22 22 0 0 0 0 19.6l7.4-5.7z" />
      <path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3A22 22 0 0 0 4.3 14.2l7.4 5.7C13.5 14.7 18.3 10.8 24 10.8z" />
    </svg>
  );
}

/** Hidden on the live site until Google credentials are set; always shown in development. */
export function GoogleButton() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const { session } = useCustomer();
  if (!session?.googleEnabled && !import.meta.env.DEV) return null;
  return (
    <>
      <a href={`${config.apiUrl}/v1/portal/auth/google/start`} className="flex min-h-11 items-center justify-center gap-3 rounded-lg border border-input-border bg-white px-5 font-semibold text-ink-900 transition hover:bg-sand-100">
        <GoogleMark /> {t("account.google")}
      </a>
      <p className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-sand-300 after:h-px after:flex-1 after:bg-sand-300">{t("account.or")}</p>
    </>
  );
}

/** Asks the API who is signed in (needed here even without the "signed in" hint, e.g. back from Google). */
export function useAccountPage() {
  const ctx = useCustomer();
  const { refresh } = ctx;
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    void refresh().finally(() => setChecked(true));
  }, [refresh]);
  return { ...ctx, checked };
}

/** The one-time token from the emailed link's #fragment; removed from the address bar once read. */
export function useLinkToken(): string | null | undefined {
  const [token, setToken] = useState<string | null>();
  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token");
    // In development effects run twice: keep the first value, the fragment is gone by then.
    setToken((prev) => prev ?? value);
    if (value) window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);
  return token;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Register = (name: any) => UseFormRegisterReturn;

/** First name, last name, phone, country, address: sign-up, Google sign-up and the profile form. */
export function ProfileFields({ register, errors, children }: { register: Register; errors: FieldErrors; children?: ReactNode }) {
  const { t } = useTranslation();
  const id = (n: string) => `acc-${n}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={id("firstName")} label={t("account.firstName")} error={errorAt(errors, "firstName")}>
        <Input id={id("firstName")} autoComplete="given-name" {...register("firstName")} {...aria(errors, "firstName", id("firstName"))} />
      </Field>
      <Field id={id("lastName")} label={t("account.lastName")} error={errorAt(errors, "lastName")}>
        <Input id={id("lastName")} autoComplete="family-name" {...register("lastName")} {...aria(errors, "lastName", id("lastName"))} />
      </Field>
      {children}
      <Field id={id("phone")} label={t("account.phone")} error={errorAt(errors, "phone")}>
        <Input id={id("phone")} type="tel" autoComplete="tel" placeholder={t("forms.phonePlaceholder")} {...register("phone")} {...aria(errors, "phone", id("phone"))} />
      </Field>
      <Field id={id("country")} label={t("account.country")} error={errorAt(errors, "country")}>
        <Select id={id("country")} autoComplete="country" {...register("country")} {...aria(errors, "country", id("country"))}>
          <option value="">{t("forms.countryPlaceholder")}</option>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {t(`country.${c}_long`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={id("address")} label={t("account.address")} error={errorAt(errors, "address")} className="sm:col-span-2">
        <Textarea id={id("address")} rows={2} autoComplete="street-address" className="min-h-20" {...register("address")} {...aria(errors, "address", id("address"))} />
      </Field>
    </div>
  );
}

export function EmailField({ register, errors, className }: { register: Register; errors: FieldErrors; className?: string }) {
  const { t } = useTranslation();
  return (
    <Field id="acc-email" label={t("account.email")} error={errorAt(errors, "email")} className={className}>
      <Input id="acc-email" type="email" autoComplete="email" {...register("email")} {...aria(errors, "email", "acc-email")} />
    </Field>
  );
}

export function PasswordField({ register, errors, isNew, className }: { register: Register; errors: FieldErrors; isNew?: boolean; className?: string }) {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  return (
    <Field id="acc-password" label={t(isNew ? "account.newPassword" : "account.password")} hint={isNew ? t("account.passwordHint") : undefined} error={errorAt(errors, "password")} className={className}>
      <div className="relative">
        <Input id="acc-password" type={show ? "text" : "password"} autoComplete={isNew ? "new-password" : "current-password"} className="pe-20" {...register("password")} {...aria(errors, "password", "acc-password")} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-label={t(show ? "account.hidePassword" : "account.showPassword")} className="absolute inset-y-0 end-0 px-4 text-sm font-semibold text-teal-700">
          {t(show ? "account.hide" : "account.show")}
        </button>
      </div>
    </Field>
  );
}

export function TermsField({ register, errors }: { register: Register; errors: FieldErrors }) {
  const { t } = useTranslation();
  const err = errorAt(errors, "terms");
  return (
    <div className="flex flex-col gap-1.5">
      <Choice
        type="checkbox"
        id="acc-terms"
        aria-invalid={err ? true : undefined}
        aria-describedby={err ? "acc-terms-error" : undefined}
        label={
          <span className="font-normal text-body">
            {t("account.terms")}{" "}
            <Link to={`${PATHS.legal}/terms`} className={textLink}>{t("account.termsLink")}</Link> {t("account.and")}{" "}
            <Link to={`${PATHS.legal}/privacy`} className={textLink}>{t("account.privacyLink")}</Link>.
          </span>
        }
        {...register("terms")}
      />
      {err && <p id="acc-terms-error" role="alert" className="text-xs font-medium text-red-600">{t(err)}</p>}
    </div>
  );
}

export function PendingButton({ pending, children, ...props }: React.ComponentProps<typeof Button> & { pending: boolean }) {
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full" {...props}>
      {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return <p role="status" className="rounded-xl bg-teal-50 px-4 py-3 text-sm font-medium text-teal-800">{children}</p>;
}

/** Holds the page's space while we ask the API who is signed in. */
export function AccountLoading() {
  const { t } = useTranslation();
  return (
    <Section className="min-h-[60vh]">
      <p role="status" className="flex items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" /> {t("account.loading")}
      </p>
    </Section>
  );
}
