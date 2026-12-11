import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import type { z } from "zod";
import { customerLoginSchema, type PortalCustomer } from "@binshahid/shared/schemas";
import type { Route } from "./+types/login";
import i18n from "~/i18n";
import { AccountCard, EmailField, GoogleButton, Notice, PasswordField, PendingButton, textLink, useAccountPage } from "~/components/account/account-ui";
import { SubmitError } from "~/components/forms/form-kit";
import { PortalError, portalFetch, safeNext } from "~/lib/customer";
import { useRootData } from "~/lib/root-data";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("account.login.metaTitle"), path: PATHS.login, site: rootSite(matches), noindex: true });
}

export default function Login() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const [params] = useSearchParams();
  const { customer, setCustomer } = useAccountPage();
  const oauthError = params.get("error");
  const [error, setError] = useState<PortalError | null>(null);
  const [resent, setResent] = useState(false);
  const form = useForm<z.input<typeof customerLoginSchema>, unknown, z.output<typeof customerLoginSchema>>({ resolver: zodResolver(customerLoginSchema), defaultValues: { email: "", password: "" } });
  const { register, handleSubmit, formState, getValues } = form;
  const next = safeNext(params.get("next"));

  if (customer) return <Navigate to={next ?? PATHS.account} replace />;

  const attempt = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof PortalError ? err : new PortalError("account.errors.generic"));
    }
  };
  const resend = () =>
    attempt(async () => {
      await portalFetch(config.apiUrl, "/auth/resend-verification", { method: "POST", json: { email: getValues("email") } });
      setResent(true);
    });

  return (
    <AccountCard
      title={t("account.login.title")}
      intro={t("account.login.intro")}
      footer={
        <>
          {t("account.login.noAccount")} <Link to={PATHS.signup} className={textLink}>{t("account.signup.cta")}</Link>
        </>
      }
    >
      {oauthError && !error && <SubmitError error={oauthError === "google_unavailable" ? "account.errors.googleUnavailable" : "account.errors.google"} />}
      {params.get("reset") && !error && <Notice>{t("account.reset.done")}</Notice>}
      <GoogleButton />
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={handleSubmit((v) =>
          attempt(async () => {
            setResent(false);
            const r = await portalFetch<{ customer: PortalCustomer }>(config.apiUrl, "/auth/login", { method: "POST", json: v });
            setCustomer(r.customer);
          }),
        )}
      >
        <EmailField register={register} errors={formState.errors} />
        <PasswordField register={register} errors={formState.errors} />
        <Link to={PATHS.forgotPassword} className={`${textLink} w-fit text-sm`}>{t("account.login.forgot")}</Link>
        <SubmitError error={error?.key ?? null} />
        {error?.code === "email_not_verified" && (
          <button type="button" onClick={resend} className={`${textLink} w-fit text-sm`}>{t("account.resend")}</button>
        )}
        {resent && <Notice>{t("account.resent")}</Notice>}
        <PendingButton pending={formState.isSubmitting}>{t("account.login.submit")}</PendingButton>
      </form>
    </AccountCard>
  );
}
