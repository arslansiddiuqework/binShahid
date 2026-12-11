import { useState } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import type { z } from "zod";
import { customerEmailSchema } from "@binshahid/shared/schemas";
import type { Route } from "./+types/forgot-password";
import i18n from "~/i18n";
import { AccountCard, EmailField, Notice, PendingButton, textLink } from "~/components/account/account-ui";
import { SubmitError, TurnstileSlot } from "~/components/forms/form-kit";
import { PortalError, portalFetch } from "~/lib/customer";
import { useRootData } from "~/lib/root-data";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("account.forgot.metaTitle"), path: PATHS.forgotPassword, site: rootSite(matches), noindex: true });
}

export default function ForgotPassword() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string>();
  const { register, handleSubmit, formState } = useForm<z.input<typeof customerEmailSchema>, unknown, z.output<typeof customerEmailSchema>>({ resolver: zodResolver(customerEmailSchema), defaultValues: { email: "" } });
  return (
    <AccountCard title={t("account.forgot.title")} intro={t("account.forgot.intro")} footer={<Link to={PATHS.login} className={textLink}>{t("account.login.cta")}</Link>}>
      {sent ? (
        <Notice>{t("account.forgot.sent")}</Notice>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(async (v) => {
            setError(null);
            try {
              await portalFetch(config.apiUrl, "/auth/forgot-password", { method: "POST", json: { ...v, ...(token ? { turnstileToken: token } : {}) } });
              setSent(true);
            } catch (err) {
              setError(err instanceof PortalError ? err.key : "account.errors.generic");
            }
          })}
        >
          <EmailField register={register} errors={formState.errors} />
          <TurnstileSlot onToken={setToken} />
          <SubmitError error={error} />
          <PendingButton pending={formState.isSubmitting}>{t("account.forgot.submit")}</PendingButton>
        </form>
      )}
    </AccountCard>
  );
}
