import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Bot, CheckCircle2, Loader2, MessageCircle, MessagesSquare, SendHorizontal, X } from "lucide-react";
import type { z } from "zod";
import { COUNTRIES, SERVICE_FORM_TYPES } from "@binshahid/shared/enums";
import { chatLeadSchema } from "@binshahid/shared/schemas";
import { Button } from "~/components/ui/button";
import { Choice, Field, Input, Select, Textarea } from "~/components/ui/field";
import { aria, errorAt, TurnstileSlot } from "~/components/forms/form-kit";
import { cn } from "~/lib/cn";
import { PATHS } from "~/lib/site";
import { useRootData } from "~/lib/root-data";
import { sendChat, submitLead, SubmissionError } from "~/lib/submit";
import { whatsappHref } from "~/lib/whatsapp";
import { OPEN_CHAT_EVENT } from "~/lib/chat-events";
import { track } from "~/lib/analytics";

type View = "chat" | "form" | "sent";
type Msg = { role: "user" | "assistant"; text: string; handoff?: boolean };

const TOKEN_KEY = "bst_chat_session";
function readToken(): string | undefined {
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}
function saveToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage blocked: the conversation still works for this page view */
  }
}

/**
 * Chat widget (AI-01, AI-09, T1.12). Questions go to the AI assistant, which answers only from
 * approved data (AI-06); the API checks every reply. If the assistant is off, over budget or can't
 * help, the widget offers WhatsApp and the lead form instead.
 */
export function ChatWidget() {
  const { t } = useTranslation();
  const { config, country } = useRootData();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("chat");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [aiOff, setAiOff] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string>();
  const sessionToken = useRef<string | undefined>(undefined);
  const listEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) track({ name: "chat_open", params: { location: window.location.pathname } });
  }, [open]);
  useEffect(() => {
    sessionToken.current = readToken();
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);
  useEffect(() => {
    listEnd.current?.scrollIntoView({ block: "end" });
  }, [messages, pending]);

  async function ask(e: FormEvent) {
    e.preventDefault();
    const message = draft.trim();
    if (!message || pending) return;
    setDraft("");
    setChatError(null);
    setMessages((m) => [...m, { role: "user", text: message }]);
    setPending(true);
    try {
      const res = await sendChat(config.apiUrl, {
        message,
        ...(sessionToken.current ? { sessionToken: sessionToken.current } : {}),
        ...(country ? { country } : {}),
        ...(!sessionToken.current && turnstileToken ? { turnstileToken } : {}),
      });
      if (res.sessionToken) {
        sessionToken.current = res.sessionToken;
        saveToken(res.sessionToken);
      }
      if (res.unavailable) setAiOff(true);
      track({ name: "chat_message", params: { message_count: messages.filter((m) => m.role === "user").length + 1 } });
      if (res.leadCreated) track({ name: "generate_lead", params: { form_type: "chat" } });
      setMessages((m) => [...m, { role: "assistant", text: res.unavailable ? t("chat.unavailable") : res.reply, handoff: res.handoff || Boolean(res.unavailable) }]);
    } catch (err) {
      setChatError(err instanceof SubmissionError ? err.key : "errors.submit");
    } finally {
      setPending(false);
    }
  }
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadTurnstile, setLeadTurnstile] = useState<string>();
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
          className="flex max-h-[min(36rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2rem))] animate-fade-up flex-col overflow-hidden rounded-card border border-sand-200 bg-white shadow-lift"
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
            {view === "chat" && (
              <div className="flex flex-col gap-3" aria-live="polite">
                <div className="max-w-[90%] rounded-2xl rounded-ss-sm bg-white p-3.5 text-sm leading-relaxed text-body shadow-card">
                  {t("chat.greeting")}
                </div>
                {messages.map((m, i) => (
                  <div key={i} className={cn("flex flex-col gap-2", m.role === "user" ? "items-end" : "items-start")}>
                    <p className="sr-only">{m.role === "user" ? t("chat.you") : t("chat.assistant")}</p>
                    <div
                      className={cn(
                        "max-w-[90%] whitespace-pre-line rounded-2xl p-3 text-sm leading-relaxed",
                        m.role === "user" ? "rounded-se-sm bg-ink-900 text-white" : "rounded-ss-sm bg-white text-body shadow-card",
                      )}
                    >
                      {m.text}
                    </div>
                    {m.role === "assistant" && m.handoff && (
                      <div className="flex flex-wrap gap-2">
                        <Button asChild variant="whatsapp" size="sm">
                          <a href={wa} {...(waExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                            <MessageCircle aria-hidden="true" /> {t("chat.whatsappShort")}
                          </a>
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setView("form")}>
                          {t("chat.leaveDetails")}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
                {pending && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {t("chat.thinking")}
                  </div>
                )}
                {chatError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {t(chatError)}
                  </p>
                )}
                <div ref={listEnd} />
                {messages.length === 0 && (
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
                )}
              </div>
            )}

            {view === "form" && (
              <form
                noValidate
                className="flex flex-col gap-3"
                onSubmit={handleSubmit(async (v) => {
                  setLeadError(null);
                  try {
                    await submitLead(config.apiUrl, v, leadTurnstile);
                    track({ name: "generate_lead", params: { form_type: "chat_form" } });
                    reset();
                    setView("sent");
                  } catch (err) {
                    setLeadError(err instanceof SubmissionError ? err.key : "errors.submit");
                  }
                })}
              >
                <button type="button" onClick={() => setView("chat")} className="inline-flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-ink-900">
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
                <TurnstileSlot onToken={setLeadTurnstile} />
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
                <Button variant="outline" size="sm" onClick={() => setView("chat")}>
                  {t("chat.back")}
                </Button>
              </div>
            )}
          </div>

          <footer className="flex flex-col gap-2 border-t border-sand-200 bg-white p-3">
            {view === "chat" && !aiOff && (
              <>
                {messages.length === 0 && config.turnstileSiteKey && !turnstileToken && <TurnstileSlot onToken={setTurnstileToken} />}
                <form onSubmit={ask} className="flex items-end gap-2">
                  <label htmlFor="chat-input" className="sr-only">
                    {t("chat.inputLabel")}
                  </label>
                  <Textarea
                    id="chat-input"
                    rows={1}
                    maxLength={1000}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    placeholder={t("chat.inputPlaceholder")}
                    className="max-h-28 min-h-10 flex-1 resize-none py-2"
                  />
                  <Button type="submit" size="icon" variant="navy" disabled={pending || !draft.trim()} aria-label={t("chat.send")}>
                    <SendHorizontal className="rtl:rotate-180" aria-hidden="true" />
                  </Button>
                </form>
              </>
            )}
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
            "flex size-12 items-center justify-center rounded-full bg-[#15803d] text-white shadow-lift transition hover:-translate-y-0.5 hover:bg-[#166534]",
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
