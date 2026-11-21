import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { RFQ_STATUSES, type RfqStatus } from "@binshahid/shared/enums";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";

const BRAND = ["bg-ink-900", "bg-ink-700", "bg-ink-200", "bg-saffron-500", "bg-saffron-200", "bg-sand-200", "bg-sand-50", "bg-teal-600"];
const SEMANTIC = [
  ["bg-background", "background"],
  ["bg-foreground", "foreground"],
  ["bg-primary", "primary"],
  ["bg-secondary", "secondary"],
  ["bg-muted", "muted"],
  ["bg-accent", "accent"],
  ["bg-border", "border"],
  ["bg-destructive", "destructive"],
] as const;

const STATUS_TONE: Record<RfqStatus, string> = {
  new: "bg-ink-100 text-ink-800",
  under_review: "bg-saffron-100 text-saffron-700",
  quotation_sent: "bg-accent text-accent-foreground",
  accepted: "bg-teal-50 text-teal-700",
  closed: "bg-muted text-muted-foreground",
};

/** T0.02 sample page: proves the shared tokens render in the admin app. */
export function App() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-background">
      <header className="relative overflow-hidden bg-secondary text-secondary-foreground">
        <div className="pattern-stars absolute inset-0" aria-hidden="true" />
        <div className="container-page relative flex items-center gap-3 py-5">
          <img src="/favicon.svg" alt="" className="size-10" />
          <div>
            <h1 className="text-lg font-extrabold text-white">{t("app.title")}</h1>
            <p className="text-xs text-ink-200">{t("app.subtitle")}</p>
          </div>
        </div>
      </header>

      <main className="container-page flex flex-col gap-6 py-8">
        <p className="rounded-xl border border-saffron-200 bg-accent px-4 py-3 text-sm text-accent-foreground">{t("app.placeholder")}</p>

        <section className="rounded-[var(--radius-card)] border border-border bg-card p-6 shadow-card">
          <h2 className="text-xl font-bold">{t("tokens.title")}</h2>

          <h3 className="mt-6 text-sm font-semibold text-muted-foreground">{t("tokens.brand")}</h3>
          <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
            {BRAND.map((c) => (
              <li key={c} className="flex flex-col gap-1.5">
                <span className={cn("h-12 rounded-xl border border-border", c)} />
                <code className="text-[11px] text-muted-foreground">{c.replace("bg-", "")}</code>
              </li>
            ))}
          </ul>

          <h3 className="mt-6 text-sm font-semibold text-muted-foreground">{t("tokens.semantic")}</h3>
          <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
            {SEMANTIC.map(([c, name]) => (
              <li key={c} className="flex flex-col gap-1.5">
                <span className={cn("h-12 rounded-xl border border-border", c)} />
                <code className="text-[11px] text-muted-foreground">{name}</code>
              </li>
            ))}
          </ul>

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground">{t("tokens.buttons")}</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button>{t("tokens.primary")}</Button>
                <Button variant="secondary">{t("tokens.secondary")}</Button>
                <Button variant="outline">{t("tokens.outline")}</Button>
                <Button variant="ghost">{t("tokens.ghost")}</Button>
                <Button variant="destructive">{t("tokens.destructive")}</Button>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground">{t("tokens.fields")}</h3>
              <label htmlFor="sample-search" className="mt-3 block text-sm font-medium text-foreground">
                {t("tokens.fieldLabel")}
              </label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  id="sample-search"
                  placeholder={t("tokens.fieldPlaceholder")}
                  className="h-10 w-full rounded-xl border border-input bg-card ps-9 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-4 focus:ring-saffron-200/60"
                />
              </div>
            </div>
          </div>

          <h3 className="mt-8 text-sm font-semibold text-muted-foreground">{t("tokens.statuses")}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {RFQ_STATUSES.map((s) => (
              <li key={s} className={cn("rounded-full px-3 py-1 text-xs font-semibold", STATUS_TONE[s])}>
                {t(`rfqStatus.${s}`)}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
