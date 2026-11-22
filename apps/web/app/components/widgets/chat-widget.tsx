import { useState } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Bot, CheckCircle2, MessageCircle, MessagesSquare, X } from "lucide-react";
import type { z } from "zod";
import { COUNTRIES, SERVICE_FORM_TYPES } from "@binshahid/shared/enums";
import { chatLeadSchema } from "@binshahid/shared/schemas";
import { Button } from "~/components/ui/button";
import { Choice, Field, Input, Select, Textarea } from "~/components/ui/field";
import { aria, errorAt } from "~/components/forms/form-kit";
import { cn } from "~/lib/cn";
import { PATHS } from "~/lib/site";
import { useRootData } from "~/lib/root-data";
import { submitLead, SubmissionError } from "~/lib/submit";
import { whatsappHref } from "~/lib/whatsapp";

type View = "home" | "form" | "sent";

/**
 * Chat widget shell (AI-01, AI-09). Until the assistant API and its database tools
 * exist (T1.12), it never answers questions itself — it offers WhatsApp handoff and
 * a lead form, so nothing unapproved is ever said (AI-06).
 */
export function ChatWidget() {
  const { t } = useTranslation();
  const { config, country } = useRootData();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("home");
  const [leadError, setLeadError] = useState<string | null>(null);
  const wa = whatsappHref(config.whatsappNumber);
  const waExternal = config.whatsappNumber.length > 0;

  const form = useForm<z.input<typeof chatLeadSchema>, unknown, z.output<typeof chatLeadSchema>>({
    resolver: zodResolver(chatLeadSchema),
    mode: "onTouched",
    defaultValues: { name: "", company: "", country: country ?? undefined, email: "", whatsapp: "", service: "general", quantity: "", details: "", consent: false as unknown as true },
  });
  const { register, handleSubmit, formState, reset } = form;
  const { errors, isSubmitting } = formState;

  const topics = [
    { key: "wholesale", to: PATHS.wholesale },
    { key: "fba", to: PATHS.amazonFba },
    { key: "china", to: PATHS.china },
    { key: "threePl", to: PATHS.threePl },
  ] as const;

  return (
    <div className="fixed bottom-4 end-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:end-6">
      {open && (
        <section
          aria-label={t("chat.title")}
          className="flex max-h-[min(36rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2rem))] animate-fade-up flex-col overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-lift"
        >
          <header className="relative flex items-center gap-3 overflow-hidden bg-ink-900 px-4 py-3.5 text-white">
            <div className="pattern-stars absolute inset-0 opacity-60" aria-hidden="true" />
            <span className="relative flex size-10 items-center justify-center rounded-full bg-saffron-500 text-ink-900">
              <Bot className="size-5" aria-hidden="true" />
            </span>
            <div className="relative flex-1">
              <h2 className="font-display text-[15px] font-bold text-white">{t("chat.title")}</h2>
              <p className="text-xs text-ink-200">{t("chat.status")}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="relative rounded-full p-2 text-ink-200 hover:bg-white/10 hover:text-white"
              aria-label={t("chat.close")}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto bg-sand-50 p-4">
            {view === "home" && (
              <div className="flex flex-col gap-4">
                <div className="max-w-[90%] rounded-2xl rounded-ss-sm bg-white p-3.5 text-sm leading-relaxed text-body shadow-card">
                  {t("chat.greeting")}
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">{t("chat.topicsTitle")}</p>
                  <div className="flex flex-wrap gap-2">
                    {topics.map((topic) => (
                      <Link
                        key={topic.key}
                        to={topic.to}
                        onClick={() => setOpen(false)}
                        className="rounded-full border border-sand-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-900 transition hover:border-saffron-500 hover:bg-saffron-50"
                      >
                        {t(`chat.topics.${topic.key}`)}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {view === "form" && (
              <form
                noValidate
                className="flex flex-col gap-3"
                onSubmit={handleSubmit(async (v) => {
                  setLeadError(null);
                  try {
                    await submitLead(config.apiUrl, v);
                    reset();
                    setView("sent");
                  } catch (err) {
                    setLeadError(err instanceof SubmissionError ? err.key : "errors.submit");
                  }
                })}
              >
                <button type="button" onClick={() => setView("home")} className="inline-flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-ink-900">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" /> {t("chat.back")}
                </button>
                <h3 className="font-display text-base font-bold">{t("chat.formTitle")}</h3>
                <Field id="lead-name" label={t("forms.name")} error={errorAt(errors, "name")}>
                  <Input id="lead-name" autoComplete="name" {...register("name")} {...aria(errors, "name", "lead-name")} />
                </Field>
                <Field id="lead-company" label={t("forms.company")} optional>
                  <Input id="lead-company" autoComplete="organization" {...register("company")} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field id="lead-country" label={t("forms.country")} error={errorAt(errors, "country")}>
                    <Select id="lead-country" {...register("country")}>
                      <option value="">{t("forms.countryPlaceholder")}</option>
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {t(`country.${c}`)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field id="lead-service" label={t("forms.service")}>
                    <Select id="lead-service" {...register("service")}>
                      {SERVICE_FORM_TYPES.map((s) => (
                        <option key={s} value={s}>
                          {t(`forms.options.service.${s}`)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field id="lead-email" label={t("forms.email")} error={errorAt(errors, "email")}>
                  <Input id="lead-email" type="email" autoComplete="email" {...register("email")} {...aria(errors, "email", "lead-email")} />
                </Field>
                <Field id="lead-qty" label={t("forms.quantity")} optional>
                  <Input id="lead-qty" placeholder={t("chat.quantityPlaceholder")} {...register("quantity")} />
                </Field>
                <Field id="lead-wa" label={t("forms.whatsapp")} optional>
                  <Input id="lead-wa" type="tel" {...register("whatsapp")} />
                </Field>
                <Field id="lead-details" label={t("chat.details")} error={errorAt(errors, "details")}>
                  <Textarea id="lead-details" rows={3} className="min-h-20" {...register("details")} {...aria(errors, "details", "lead-details")} />
                </Field>
                <Choice
                  type="checkbox"
                  id="lead-consent"
                  label={<span className="text-xs font-normal text-body">{t("forms.consent")}</span>}
                  {...register("consent")}
                />
                {errorAt(errors, "consent") && (
                  <p role="alert" className="-mt-1 text-xs font-medium text-red-600">
                    {t(errorAt(errors, "consent") ?? "")}
                  </p>
                )}
                {leadError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {t(leadError)}
                  </p>
                )}
                <Button type="submit" variant="navy" disabled={isSubmitting}>
                  {isSubmitting ? t("forms.submitting") : t("chat.submit")}
                </Button>
              </form>
            )}

            {view === "sent" && (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <CheckCircle2 className="size-10 text-teal-600" aria-hidden="true" />
                <p className="font-display font-bold text-ink-900">{t("chat.sent")}</p>
                <Button variant="outline" size="sm" onClick={() => setView("home")}>
                  {t("chat.back")}
                </Button>
              </div>
            )}
          </div>

          <footer className="flex flex-col gap-2 border-t border-sand-200 bg-white p-3">
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="whatsapp" size="sm">
                <a href={wa} {...(waExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  <MessageCircle aria-hidden="true" /> {t("chat.whatsappShort")}
                </a>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setView("form")}>
                {t("chat.leaveDetails")}
              </Button>
            </div>
            <p className="text-center text-[11px] leading-snug text-muted-foreground">{t("disclaimer.ai")}</p>
          </footer>
        </section>
      )}

      <div className="flex items-center gap-3">
        <a
          href={wa}
          {...(waExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={cn(
            "flex size-12 items-center justify-center rounded-full bg-[#1f9d55] text-white shadow-lift transition hover:-translate-y-0.5 hover:bg-[#188a49]",
            open && "hidden sm:flex",
          )}
          aria-label={t("header.whatsapp")}
        >
          <MessageCircle className="size-5" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? t("chat.close") : t("chat.open")}
          className="group relative flex size-14 items-center justify-center rounded-full bg-ink-900 text-white shadow-lift ring-4 ring-saffron-500/30 transition hover:-translate-y-0.5 hover:bg-ink-800"
        >
          {open ? <X className="size-6" aria-hidden="true" /> : <MessagesSquare className="size-6" aria-hidden="true" />}
          {!open && <span className="absolute -end-0.5 -top-0.5 size-3.5 rounded-full bg-saffron-500 ring-2 ring-white" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
