import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { customerPasswordSchema } from "@binshahid/shared/schemas";
import type { Route } from "./+types/reset-password";
import i18n from "~/i18n";
import { AccountCard, PasswordField, PendingButton, textLink, useLinkToken } from "~/components/account/account-ui";
import { SubmitError } from "~/components/forms/form-kit";
import { PortalError, portalFetch, useCustomer } from "~/lib/customer";
import { useRootData } from "~/lib/root-data";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("account.reset.metaTitle"), path: PATHS.resetPassword, site: rootSite(matches), noindex: true });
}

const schema = z.object({ password: customerPasswordSchema });

export default function ResetPassword() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const { setCustomer } = useCustomer();
  const navigate = useNavigate();
  const token = useLinkToken();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { password: "" } });
  return (
    <AccountCard title={t("account.reset.title")} intro={t("account.reset.intro")} footer={<Link to={PATHS.forgotPassword} className={textLink}>{t("account.reset.again")}</Link>}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={handleSubmit(async (v) => {
          setError(null);
          try {
            await portalFetch(config.apiUrl, "/auth/reset-password", { method: "POST", json: { token, ...v } });
            setCustomer(null); // every session was signed out
            await navigate(`${PATHS.login}?reset=1`, { replace: true });
          } catch (err) {
            setError(err instanceof PortalError && err.key !== "errors.invalid" ? err.key : "account.errors.link");
          }
        })}
      >
        <PasswordField register={register} errors={formState.errors} isNew />
        <SubmitError error={token === null ? "account.errors.link" : error} />
        <PendingButton pending={formState.isSubmitting} disabled={formState.isSubmitting || !token}>{t("account.reset.submit")}</PendingButton>
      </form>
    </AccountCard>
  );
}
