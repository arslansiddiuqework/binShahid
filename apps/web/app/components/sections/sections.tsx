import type { ReactNode } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ChevronRight, Info, MessageCircle } from "lucide-react";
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
        "inline-flex items-center gap-2 text-sm font-semibold",
        tone === "dark" ? "text-teal-700" : "text-teal-300",
      )}
    >
      <span className="h-0.5 w-6 rounded-full bg-saffron-500" aria-hidden="true" />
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
    <div className={cn("flex max-w-2xl flex-col gap-2.5", align === "center" && "mx-auto items-center text-center", className)}>
      {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
      <Tag className={cn("text-[1.625rem] font-extrabold leading-[1.2] tracking-tight lg:text-[2rem]", tone === "light" && "text-white")}>{title}</Tag>
      {body && <p className={cn("text-base leading-relaxed", tone === "dark" ? "text-body" : "text-ink-200")}>{body}</p>}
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
      <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className={cn("container-page relative grid gap-8 py-10 sm:py-14 lg:py-16", aside && "lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-12")}>
        <div className="flex animate-rise flex-col gap-4">
          {crumbs && <Breadcrumbs items={crumbs} />}
          {eyebrow && <Eyebrow tone="light">{eyebrow}</Eyebrow>}
          <h1 className="text-[2.125rem] font-extrabold leading-[1.15] tracking-tight text-white lg:text-[3.25rem]">{title}</h1>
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
        "relative py-14 lg:py-20",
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
    <div className="flex flex-col gap-8">
      <SectionHeading title={title} />
      {/* A real sequence, so the steps are numbered and joined by a line. */}
      <ol className="grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <li key={step.title} className="relative flex flex-col gap-2 border-t-2 border-teal-700/25 pt-5">
            <span className="flex size-9 items-center justify-center rounded-full bg-ink-900 text-sm font-extrabold text-white">{i + 1}</span>
            <span className="sr-only">{t("common.step", { n: i + 1 })}</span>
            <h3 className="mt-1 text-lg font-bold">{step.title}</h3>
            <p className="text-sm leading-relaxed text-body">{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function FeatureCard({ icon, title, body, className }: { icon: ReactNode; title: string; body: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2.5 rounded-card border border-sand-200 bg-white p-5 sm:p-6", className)}>
      <span className="flex size-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700 [&_svg]:size-5">{icon}</span>
      <h3 className="text-base font-bold lg:text-lg">{title}</h3>
      <p className="text-sm leading-relaxed text-body">{body}</p>
    </div>
  );
}

export function FaqSection({ items, idPrefix }: { items: AccordionItem[]; idPrefix: string }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-12">
      <div className="flex flex-col gap-4">
        <SectionHeading title={t("sections.faqTitle")} />
        <p className="text-body">{t("sections.faqMore")}</p>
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
    <section className="container-page py-12 lg:py-16">
      <div className="relative overflow-hidden rounded-card bg-ink-900 px-6 py-10 text-white sm:px-10 sm:py-12">
        <div className="pattern-stars absolute inset-0" aria-hidden="true" />
        <div className="cta-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="text-[1.625rem] font-extrabold leading-tight text-white lg:text-[2rem]">{t("home.ctaTitle")}</h2>
            <p className="mt-2 text-ink-200">{t("home.ctaBody")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to={PATHS.contact}>
                {t("home.ctaPrimary")}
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
