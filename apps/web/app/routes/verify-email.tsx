import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import type { PortalCustomer } from "@binshahid/shared/schemas";
import type { Route } from "./+types/verify-email";
import i18n from "~/i18n";
import { AccountCard, PendingButton, textLink, useLinkToken } from "~/components/account/account-ui";
import { SubmitError } from "~/components/forms/form-kit";
import { PortalError, portalFetch, useCustomer } from "~/lib/customer";
import { useRootData } from "~/lib/root-data";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("account.verify.metaTitle"), path: PATHS.verifyEmail, site: rootSite(matches), noindex: true });
}

/** The link only opens this page; a click confirms, so mail scanners that follow links can't use it up. */
export default function VerifyEmail() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const { setCustomer } = useCustomer();
  const navigate = useNavigate();
  const token = useLinkToken();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setPending(true);
    setError(null);
    try {
      const r = await portalFetch<{ customer: PortalCustomer }>(config.apiUrl, "/auth/verify-email", { method: "POST", json: { token } });
      setCustomer(r.customer);
      await navigate(`${PATHS.account}?welcome=1`, { replace: true });
    } catch (err) {
      setError(err instanceof PortalError && err.key !== "errors.invalid" ? err.key : "account.errors.link");
      setPending(false);
    }
  };

  return (
    <AccountCard title={t("account.verify.title")} intro={t("account.verify.body")} footer={<Link to={PATHS.login} className={textLink}>{t("account.login.cta")}</Link>}>
      <SubmitError error={token === null ? "account.errors.link" : error} />
      <PendingButton type="button" onClick={confirm} pending={pending} disabled={pending || !token}>{t("account.verify.submit")}</PendingButton>
    </AccountCard>
  );
}
