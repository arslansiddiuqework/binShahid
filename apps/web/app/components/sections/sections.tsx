import type { ReactNode } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, ChevronRight, Info, MessageCircle } from "lucide-react";
import { Accordion, type AccordionItem } from "~/components/ui/accordion";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";
import { PATHS } from "~/lib/site";
import { useRootData } from "~/lib/root-data";
import { whatsappHref } from "~/lib/whatsapp";

export function Eyebrow({ children, tone = "dark" }: { children: ReactNode; tone?: "dark" | "light" }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]",
        tone === "dark" ? "text-saffron-700" : "text-saffron-400",
      )}
    >
      <span className={cn("h-px w-6", tone === "dark" ? "bg-saffron-600" : "bg-saffron-400")} aria-hidden="true" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  align = "start",
  tone = "dark",
  className,
  as: Tag = "h2",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  align?: "start" | "center";
  tone?: "dark" | "light";
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("flex max-w-2xl flex-col gap-3", align === "center" && "mx-auto items-center text-center", className)}>
      {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
      <Tag className={cn("text-3xl font-extrabold tracking-tight sm:text-4xl", tone === "light" && "text-white")}>{title}</Tag>
      {body && <p className={cn("text-base leading-relaxed sm:text-lg", tone === "dark" ? "text-muted-foreground" : "text-ink-200")}>{body}</p>}
    </div>
  );
}

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items, tone = "light" }: { items: Crumb[]; tone?: "dark" | "light" }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("product.breadcrumb")}>
      <ol className={cn("flex flex-wrap items-center gap-1 text-xs", tone === "light" ? "text-ink-300" : "text-muted-foreground")}>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 opacity-60 rtl:rotate-180" aria-hidden="true" />}
            {item.to ? (
              <Link to={item.to} className={cn("hover:underline", tone === "light" ? "hover:text-white" : "hover:text-ink-900")}>
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={tone === "light" ? "text-ink-100" : "text-ink-900"}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Navy hero with star lattice, used at the top of inner pages. */
export function PageHero({
  eyebrow,
  title,
  intro,
  actions,
  aside,
  crumbs,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  crumbs?: Crumb[];
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ink-900 text-white">
      <div className="pattern-stars absolute inset-0" aria-hidden="true" />
      <div className="absolute -end-40 -top-40 size-[30rem] rounded-full bg-saffron-500/10 blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-48 -start-24 size-[26rem] rounded-full bg-ink-600/30 blur-3xl" aria-hidden="true" />
      <div className={cn("container-page relative grid gap-10 py-14 sm:py-20", aside && "lg:grid-cols-[1.25fr_1fr] lg:items-center")}>
        <div className="flex animate-fade-up flex-col gap-5">
          {crumbs && <Breadcrumbs items={crumbs} />}
          {eyebrow && <Eyebrow tone="light">{eyebrow}</Eyebrow>}
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">{title}</h1>
          {intro && <p className="max-w-2xl text-base leading-relaxed text-ink-200 sm:text-lg">{intro}</p>}
          {actions && <div className="mt-2 flex flex-wrap gap-3">{actions}</div>}
          {children}
        </div>
        {aside && <div className="animate-fade-up [animation-delay:120ms]">{aside}</div>}
      </div>
    </section>
  );
}

export function Section({
  children,
  className,
  tone = "sand",
  id,
}: {
  children: ReactNode;
  className?: string;
  tone?: "sand" | "white" | "navy";
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "relative py-16 sm:py-24",
        tone === "white" && "bg-white",
        tone === "navy" && "overflow-hidden bg-ink-900 text-white",
        className,
      )}
    >
      {tone === "navy" && <div className="pattern-stars absolute inset-0" aria-hidden="true" />}
      <div className="container-page relative">{children}</div>
    </section>
  );
}

/** Numbered process steps (PAGE-03). */
export function ProcessSteps({ steps, title }: { steps: { title: string; body: string }[]; title: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-10">
      <SectionHeading eyebrow={t("sections.processEyebrow")} title={title} />
      <ol className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="absolute inset-x-8 top-7 hidden h-px bg-gradient-to-r from-saffron-500/0 via-saffron-500/50 to-saffron-500/0 lg:block" aria-hidden="true" />
        {steps.map((step, i) => (
          <li key={step.title} className="relative flex flex-col gap-3 rounded-card border border-sand-200 bg-white p-6 shadow-card transition hover:-translate-y-1 hover:shadow-lift">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-ink-900 font-display text-lg font-extrabold text-saffron-400 ring-8 ring-sand-50">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="sr-only">{t("common.step", { n: i + 1 })}</span>
            <h3 className="text-lg font-bold">{step.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function FeatureCard({ icon, title, body, className }: { icon: ReactNode; title: string; body: string; className?: string }) {
  return (
    <div className={cn("group flex flex-col gap-3 rounded-card border border-sand-200 bg-white p-6 shadow-card transition hover:-translate-y-1 hover:border-saffron-200 hover:shadow-lift", className)}>
      <span className="flex size-12 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-700 ring-1 ring-saffron-200 transition group-hover:bg-saffron-500 group-hover:text-ink-900 [&_svg]:size-6">
        {icon}
      </span>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

export function FaqSection({ items, idPrefix }: { items: AccordionItem[]; idPrefix: string }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
      <div className="flex flex-col gap-5">
        <SectionHeading eyebrow={t("sections.faqEyebrow")} title={t("sections.faqTitle")} />
        <p className="text-muted-foreground">{t("sections.faqMore")}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="whatsapp">
            <a href={whatsappHref(config.whatsappNumber)} {...(config.whatsappNumber ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              <MessageCircle aria-hidden="true" /> {t("header.whatsapp")}
            </a>
          </Button>
        </div>
      </div>
      <Accordion items={items} idPrefix={idPrefix} />
    </div>
  );
}

/** Compliance notice (C-03, C-05, C-08 …). */
export function Disclaimer({ children, className, tone = "saffron" }: { children: ReactNode; className?: string; tone?: "saffron" | "navy" }) {
  const { t } = useTranslation();
  return (
    <aside
      className={cn(
        "flex gap-3 rounded-2xl border p-4 text-sm leading-relaxed",
        tone === "saffron" ? "border-saffron-200 bg-saffron-50 text-ink-800" : "border-white/15 bg-white/5 text-ink-100",
        className,
      )}
    >
      <Info className={cn("mt-0.5 size-4.5 shrink-0", tone === "saffron" ? "text-saffron-700" : "text-saffron-400")} aria-hidden="true" />
      <div>
        <span className="sr-only">{t("disclaimer.title")}: </span>
        {children}
      </div>
    </aside>
  );
}

export function CtaBand() {
  const { t } = useTranslation();
  const { config } = useRootData();
  return (
    <section className="container-page py-16 sm:py-20">
      <div className="relative overflow-hidden rounded-[2rem] bg-ink-900 px-6 py-12 text-white sm:px-12 sm:py-16">
        <div className="pattern-stars absolute inset-0" aria-hidden="true" />
        <div className="absolute -end-24 -top-24 size-80 rounded-full bg-saffron-500/20 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">{t("home.ctaTitle")}</h2>
            <p className="mt-3 text-lg text-ink-200">{t("home.ctaBody")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to={PATHS.contact}>
                {t("home.ctaPrimary")} <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghostLight">
              <a href={whatsappHref(config.whatsappNumber)} {...(config.whatsappNumber ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                <MessageCircle aria-hidden="true" /> {t("home.ctaSecondary")}
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
