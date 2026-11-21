import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { hasRole, useMe } from "~/lib/auth";
import { NAV } from "~/lib/nav";

export function DashboardPage() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  if (!me) return null;
  const cards = NAV.filter((i) => i.to !== "/" && (i.roles.length === 0 || hasRole(me, i.roles)));
  return (
    <>
      <PageHeader title={t("dashboard.welcome", { name: me.name })} intro={t("dashboard.body")} />
      {!me.totpEnabled && (
        <Alert tone="warning" className="mb-6">
          {t("dashboard.twofaWarning")}{" "}
          <Link to="/security" className="font-semibold underline">
            {t("nav.security")}
          </Link>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ to, key, icon: Icon }) => (
          <Link key={to} to={to} className="group">
            <Card className="h-full transition group-hover:-translate-y-0.5 group-hover:shadow-lift">
              <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-saffron-400">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-bold">{t(`nav.${key}`)}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t(`dashboard.cards.${key}`)}</p>
              <ArrowRight className="mt-3 size-4 text-saffron-700 transition group-hover:translate-x-1 rtl:rotate-180" aria-hidden="true" />
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
