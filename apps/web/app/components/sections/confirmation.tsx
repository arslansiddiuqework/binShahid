import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { CheckCircle2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { PATHS } from "~/lib/site";

export function Confirmation({ title, body, reference, preview, status }: { title: string; body: string; reference: string | null; preview: boolean; status?: string }) {
  const { t } = useTranslation();
  const next = t("enquiry.next", { returnObjects: true }) as string[];
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-72 bg-ink-900" aria-hidden="true">
        <div className="pattern-stars absolute inset-0" />
      </div>
      <div className="container-page relative py-14 sm:py-20">
        <div className="mx-auto max-w-2xl animate-fade-up rounded-[2rem] border border-sand-200 bg-white p-6 text-center shadow-lift sm:p-10">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-teal-50 text-teal-600 ring-8 ring-teal-50/50">
            <CheckCircle2 className="size-8" aria-hidden="true" />
          </span>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-saffron-700">{t("enquiry.eyebrow")}</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{title}</h1>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">{body}</p>
          {reference && (
            <div className="mx-auto mt-6 inline-flex flex-col items-center gap-1 rounded-2xl border border-dashed border-saffron-400 bg-saffron-50 px-6 py-3">
              <span className="text-xs text-muted-foreground">{t("enquiry.reference")}</span>
              <span className="font-mono text-lg font-bold text-ink-900">{reference}</span>
              {status && <span className="text-xs font-semibold text-teal-700">{status}</span>}
            </div>
          )}
          {preview && <p className="mx-auto mt-4 max-w-md rounded-xl bg-saffron-100 px-4 py-2.5 text-xs text-saffron-700">{t("enquiry.previewNote")}</p>}
          <div className="mt-8 text-start">
            <h2 className="text-lg font-bold">{t("enquiry.nextTitle")}</h2>
            <ol className="mt-3 flex flex-col gap-2.5">
              {next.map((s, i) => (
                <li key={s} className="flex gap-3 text-sm text-body">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink-900 text-xs font-bold text-saffron-400">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild variant="navy">
              <Link to="/">{t("common.backHome")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={PATHS.wholesale}>{t("enquiry.browse")}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
