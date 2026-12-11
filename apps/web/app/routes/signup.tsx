import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { MailCheck } from "lucide-react";
import type { z } from "zod";
import { customerGoogleCompleteSchema, customerRegisterSchema, type PortalCustomer, type PortalSession } from "@binshahid/shared/schemas";
import type { Route } from "./+types/signup";
import i18n from "~/i18n";
import { AccountCard, AccountLoading, EmailField, GoogleButton, Notice, PasswordField, PendingButton, ProfileFields, TermsField, textLink, useAccountPage } from "~/components/account/account-ui";
import { FormErrorSummary, SubmitError, TurnstileSlot } from "~/components/forms/form-kit";
import { PortalError, portalFetch, useCustomer } from "~/lib/customer";
import { useRootData } from "~/lib/root-data";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("account.signup.metaTitle"), path: PATHS.signup, site: rootSite(matches), noindex: true });
}

const errorKey = (err: unknown) => (err instanceof PortalError ? err.key : "account.errors.generic");

export default function Signup() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const { customer, session, checked } = useAccountPage();
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (customer) return <Navigate to={PATHS.account} replace />;
  if (sentTo) return <CheckEmail email={sentTo} />;
  if (params.get("google")) {
    if (!checked) return <AccountLoading />;
    if (session?.googlePending) return <GoogleDetails pending={session.googlePending} />;
  }
  return (
    <AccountCard
      wide
      title={t("account.signup.title")}
      intro={t("account.signup.intro")}
      footer={
        <>
          {t("account.signup.haveAccount")} <Link to={PATHS.login} className={textLink}>{t("account.login.cta")}</Link>
        </>
      }
    >
      <GoogleButton />
      <SignupForm onDone={setSentTo} />
    </AccountCard>
  );
}

function SignupForm({ onDone }: { onDone: (email: string) => void }) {
  const { t } = useTranslation();
  const { config, country } = useRootData();
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string>();
  const form = useForm<z.input<typeof customerRegisterSchema>, unknown, z.output<typeof customerRegisterSchema>>({
    resolver: zodResolver(customerRegisterSchema),
    mode: "onTouched",
    defaultValues: { firstName: "", lastName: "", email: "", phone: "", country: country ?? ("" as "AE"), address: "", password: "", terms: false as unknown as true },
  });
  const { register, handleSubmit, formState } = form;
  const { errors } = formState;
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit(async (v) => {
        setError(null);
        try {
          await portalFetch(config.apiUrl, "/auth/register", { method: "POST", json: { ...v, ...(token ? { turnstileToken: token } : {}) } });
          onDone(v.email);
          window.scrollTo(0, 0);
        } catch (err) {
          setError(errorKey(err));
        }
      })}
    >
      <FormErrorSummary show={formState.submitCount > 0 && Object.keys(errors).length > 0} />
      <ProfileFields register={register} errors={errors}>
        <EmailField register={register} errors={errors} className="sm:col-span-2" />
      </ProfileFields>
      <PasswordField register={register} errors={errors} isNew />
      <TurnstileSlot onToken={setToken} />
      <TermsField register={register} errors={errors} />
      <SubmitError error={error} />
      <PendingButton pending={formState.isSubmitting}>{t("account.signup.submit")}</PendingButton>
    </form>
  );
}

/** After "Continue with Google": name and email come from Google, the rest from the visitor. */
function GoogleDetails({ pending }: { pending: NonNullable<PortalSession["googlePending"]> }) {
  const { t } = useTranslation();
  const { config, country } = useRootData();
  const { setCustomer } = useCustomer();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.input<typeof customerGoogleCompleteSchema>, unknown, z.output<typeof customerGoogleCompleteSchema>>({
    resolver: zodResolver(customerGoogleCompleteSchema),
    mode: "onTouched",
    defaultValues: { firstName: pending.firstName, lastName: pending.lastName, phone: "", country: country ?? ("" as "AE"), address: "", terms: false as unknown as true },
  });
  const { register, handleSubmit, formState } = form;
  return (
    <AccountCard wide title={t("account.googleDetails.title")} intro={t("account.googleDetails.intro", { email: pending.email })}>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={handleSubmit(async (v) => {
          setError(null);
          try {
            const r = await portalFetch<{ customer: PortalCustomer }>(config.apiUrl, "/auth/google/complete", { method: "POST", json: v });
            setCustomer(r.customer);
            await navigate(PATHS.account, { replace: true });
          } catch (err) {
            setError(errorKey(err));
          }
        })}
      >
        <FormErrorSummary show={formState.submitCount > 0 && Object.keys(formState.errors).length > 0} />
        <ProfileFields register={register} errors={formState.errors} />
        <TermsField register={register} errors={formState.errors} />
        <SubmitError error={error} />
        <PendingButton pending={formState.isSubmitting}>{t("account.signup.submit")}</PendingButton>
      </form>
    </AccountCard>
  );
}

function CheckEmail({ email }: { email: string }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  const [state, setState] = useState<{ sent?: boolean; error?: string }>({});
  // Move focus to the new content so screen readers announce it.
  useEffect(() => document.getElementById("main")?.focus(), []);
  const resend = async () => {
    try {
      await portalFetch(config.apiUrl, "/auth/resend-verification", { method: "POST", json: { email } });
      setState({ sent: true });
    } catch (err) {
      setState({ error: errorKey(err) });
    }
  };
  return (
    <AccountCard
      title={t("account.checkEmail.title")}
      intro={t("account.checkEmail.body", { email })}
      footer={<Link to={PATHS.login} className={textLink}>{t("account.login.cta")}</Link>}
    >
      <MailCheck className="size-10 text-teal-700" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">{t("account.checkEmail.spam")}</p>
      {state.sent && <Notice>{t("account.resent")}</Notice>}
      <SubmitError error={state.error ?? null} />
      <button type="button" onClick={resend} className={`${textLink} w-fit text-sm`}>{t("account.resend")}</button>
    </AccountCard>
  );
}
