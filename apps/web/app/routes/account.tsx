import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { LogOut } from "lucide-react";
import type { z } from "zod";
import { customerProfileSchema, type PortalCustomer, type PortalRfq } from "@binshahid/shared/schemas";
import type { Route } from "./+types/account";
import i18n from "~/i18n";
import { AccountLoading, Notice, PendingButton, ProfileFields, textLink, useAccountPage } from "~/components/account/account-ui";
import { SubmitError } from "~/components/forms/form-kit";
import { Section } from "~/components/sections/sections";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { PortalError, portalFetch, useCustomer } from "~/lib/customer";
import { useRootData } from "~/lib/root-data";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("account.page.metaTitle"), path: PATHS.account, site: rootSite(matches), noindex: true });
}

export default function Account() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const { customer, checked, logout } = useAccountPage();
  const [error, setError] = useState<string | null>(null);

  if (!checked && !customer) return <AccountLoading />;
  if (!customer) return <Navigate to={PATHS.login} replace />;
  return (
    <Section className="!py-10 lg:!py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[2rem] font-extrabold leading-tight">{t("account.page.title", { name: customer.firstName })}</h1>
          <p className="mt-1 break-all text-body">{customer.email}</p>
        </div>
        <Button
          variant="outline"
          onClick={() => void logout().catch(() => setError("errors.network"))}
        >
          <LogOut aria-hidden="true" /> {t("account.logout")}
        </Button>
      </div>
      <div className="mt-6 flex flex-col gap-6">
        {params.get("welcome") && <Notice>{t("account.page.welcome")}</Notice>}
        <SubmitError error={error} />
        <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
          <MyRfqs />
          <Details customer={customer} />
        </div>
      </div>
    </Section>
  );
}

function MyRfqs() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const [rfqs, setRfqs] = useState<PortalRfq[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    portalFetch<{ items: PortalRfq[] }>(config.apiUrl, "/rfqs")
      .then((r) => setRfqs(r.items))
      .catch((err: unknown) => setError(err instanceof PortalError ? err.key : "account.errors.generic"));
  }, [config.apiUrl]);
  return (
    <section aria-labelledby="my-rfqs" className="rounded-card border border-sand-200 bg-white p-6 shadow-card">
      <h2 id="my-rfqs" className="text-xl font-bold">{t("account.rfqs.title")}</h2>
      <div className="mt-4">
        <SubmitError error={error} />
        {rfqs?.length === 0 && (
          <p className="text-body">
            {t("account.rfqs.empty")} <Link to={PATHS.wholesale} className={textLink}>{t("common.browseCatalogue")}</Link>
          </p>
        )}
        <ul className="divide-y divide-sand-200">
          {rfqs?.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span>
                <span className="block font-semibold text-ink-900">{r.reference}</span>
                <span className="text-sm text-muted-foreground">
                  {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · {t("account.rfqs.products", { count: r.lineCount })} · {t(`country.${r.country}`)}
                </span>
              </span>
              <Badge tone="teal">{t(`account.rfqs.status.${r.status}`)}</Badge>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Details({ customer }: { customer: PortalCustomer }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  const { setCustomer } = useCustomer();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { id: _id, email: _email, ...values } = customer;
  const { register, handleSubmit, formState } = useForm<z.input<typeof customerProfileSchema>, unknown, z.output<typeof customerProfileSchema>>({ resolver: zodResolver(customerProfileSchema), mode: "onTouched", defaultValues: values });
  return (
    <section aria-labelledby="my-details" className="rounded-card border border-sand-200 bg-white p-6 shadow-card">
      <h2 id="my-details" className="text-xl font-bold">{t("account.details.title")}</h2>
      <form
        noValidate
        className="mt-4 flex flex-col gap-5"
        onSubmit={handleSubmit(async (v) => {
          setSaved(false);
          setError(null);
          try {
            const r = await portalFetch<{ customer: PortalCustomer }>(config.apiUrl, "/profile", { method: "PATCH", json: v });
            setCustomer(r.customer);
            setSaved(true);
          } catch (err) {
            setError(err instanceof PortalError ? err.key : "account.errors.generic");
          }
        })}
      >
        <ProfileFields register={register} errors={formState.errors} />
        <SubmitError error={error} />
        {saved && <Notice>{t("account.details.saved")}</Notice>}
        <PendingButton pending={formState.isSubmitting} variant="navy">{t("account.details.submit")}</PendingButton>
      </form>
    </section>
  );
}
