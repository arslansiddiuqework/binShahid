import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Boxes, PackageCheck, Pencil, Store } from "lucide-react";
import type { z } from "zod";
import { PREP_REQUIREMENTS, SUPPLY_MODELS } from "@binshahid/shared/enums";
import { formatMoney } from "@binshahid/shared/money";
import { rfqSubmitSchema } from "@binshahid/shared/schemas";
import type { Route } from "./+types/rfq-submit";
import i18n from "~/i18n";
import { ConsentField, ContactFields, errorAt, FormErrorSummary, FormSection, SubmitButton, SubmitError, TurnstileSlot, UploadField } from "~/components/forms/form-kit";
import { CatalogueUnavailable, CountryGate } from "~/components/sections/catalogue-bits";
import { Disclaimer, PageHero, Section } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { Choice, Field, Fieldset, Textarea } from "~/components/ui/field";
import { useBasket } from "~/lib/basket";
import { cn } from "~/lib/cn";
import { loadRfqData } from "~/lib/rfq.server";
import { pageMeta, rootSite } from "~/lib/seo";
import { usePricedProducts, useCustomer } from "~/lib/customer";
import { PATHS } from "~/lib/site";
import { submitRfq, SubmissionError } from "~/lib/submit";
import { track } from "~/lib/analytics";
import { useRootData } from "~/lib/root-data";
import { resolveLines } from "~/lib/rfq-lines";

export function loader({ request }: Route.LoaderArgs) {
  return loadRfqData(request);
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("rfq.submitTitle"), path: PATHS.rfqSubmit, site: rootSite(matches), noindex: true });
}

const MODEL_ICONS = { wholesale: Boxes, amazon_fba: PackageCheck, noon_fbn: Store } as const;

export default function RfqSubmit({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { country } = loaderData;
  const products = usePricedProducts(loaderData.products, country);
  const basket = useBasket();
  const navigate = useNavigate();
  const [files, setFiles] = useState<File[]>([]);
  const [token, setToken] = useState<string>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lineErrors, setLineErrors] = useState<Record<string, string>>({});
  const { config } = useRootData();
  const resolved = resolveLines(basket.lines, products);
  const invalid = resolved.some((r) => r.error);
  const currency = products[0]?.currency;
  const subtotal = resolved.reduce((s, r) => s + (r.totalMinor ?? 0), 0);
  const priced = resolved.some((r) => r.unitPriceMinor !== null);

  const form = useForm<z.input<typeof rfqSubmitSchema>, unknown, z.output<typeof rfqSubmitSchema>>({
    resolver: zodResolver(rfqSubmitSchema),
    mode: "onTouched",
    defaultValues: {
      country: country ?? "AE",
      supplyModel: undefined as unknown as "wholesale",
      lines: [],
      prepRequirements: [],
      contact: { name: "", company: "", country: country ?? undefined, email: "", phone: "", whatsapp: "" },
      notes: "",
      consent: false as unknown as true,
    },
  });
  const { register, handleSubmit, formState, getValues, setValue, watch } = form;
  const { errors } = formState;
  const selected = watch("supplyModel");
  // Amazon FBA / Noon FBN only take eligible products (MKT-01); the server checks this again.
  const marketplace = selected === "amazon_fba" || selected === "noon_fbn" ? selected : null;
  const notEligible = (p: (typeof resolved)[number]["product"]) => Boolean(marketplace && p && !(marketplace === "amazon_fba" ? p.fbaEligible : p.fbnEligible));
  const hasIneligible = resolved.some((r) => notEligible(r.product));

  // Signed-in customers start with their own details; anything they already typed is kept.
  const { customer } = useCustomer();
  useEffect(() => {
    if (!customer) return;
    const mine = { name: `${customer.firstName} ${customer.lastName}`, email: customer.email, phone: customer.phone };
    for (const [k, v] of Object.entries(mine) as [keyof typeof mine, string][]) if (!getValues(`contact.${k}`)) setValue(`contact.${k}`, v);
  }, [customer, getValues, setValue]);

  // Keep the form's lines in sync with the basket.
  useEffect(() => {
    setValue("lines", basket.lines.map((l) => ({ productId: l.productId, sku: l.sku, qty: l.qty })));
  }, [basket.lines, setValue]);

  if (!country) {
    return (
      <Section>
        <CountryGate />
      </Section>
    );
  }

  if (loaderData.unavailable) {
    return (
      <Section>
        <CatalogueUnavailable />
      </Section>
    );
  }

  if (basket.ready && (basket.lines.length === 0 || invalid)) {
    return (
      <Section>
        <div className="mx-auto max-w-lg rounded-card border border-sand-200 bg-white p-10 text-center shadow-card">
          <p className="text-muted-foreground">{basket.lines.length === 0 ? t("rfq.noBasket") : t("rfq.fixErrors")}</p>
          <Button asChild className="mt-6">
            <Link to={basket.lines.length === 0 ? PATHS.wholesale : PATHS.rfq}>{basket.lines.length === 0 ? t("common.browseCatalogue") : t("rfq.editBasket")}</Link>
          </Button>
        </div>
      </Section>
    );
  }

  return (
    <>
      <PageHero crumbs={[{ label: t("nav.home"), to: "/" }, { label: t("rfq.title"), to: PATHS.rfq }, { label: t("rfq.submitTitle") }]} eyebrow={t("rfq.eyebrow")} title={t("rfq.submitTitle")} intro={t("rfq.submitIntro")} />
      <Section className="!pt-10">
        <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr]">
          <form
            noValidate
            className="flex flex-col gap-8 rounded-card border border-sand-200 bg-white p-5 shadow-card sm:p-8"
            onSubmit={handleSubmit(async (v) => {
              setSubmitError(null);
              setLineErrors({});
              if (hasIneligible) {
                setSubmitError("errors.notEligible");
                return;
              }
              try {
                const result = await submitRfq(config.apiUrl, v, files, token, customer !== null);
                track({ name: "generate_lead", params: { form_type: "rfq", country: v.country, supply_model: v.supplyModel, line_count: v.lines.length } });
                basket.clear();
                await navigate(`${PATHS.rfqConfirmation}?${new URLSearchParams({ ref: result.reference })}`);
              } catch (err) {
                const e = err instanceof SubmissionError ? err : new SubmissionError("errors.submit");
                // Server-side MOQ/availability problems are shown next to each product (CAT-04).
                setLineErrors(Object.fromEntries(e.details.filter((d) => d.productId).map((d) => [d.productId as string, d.message ?? ""])));
                setSubmitError(e.details.length ? "errors.basketChanged" : e.key);
              }
            })}
          >
            <FormErrorSummary show={formState.submitCount > 0 && Object.keys(errors).length > 0} />
            <input type="hidden" {...register("country")} />
            {/* Supply model — exactly three (CAT-06) */}
            <Fieldset legend={<span className="font-display text-base font-bold">{t("rfq.supplyModel")}</span>} error={errorAt(errors, "supplyModel")}>
              <p className="-mt-1 text-xs text-muted-foreground">{t("rfq.supplyModelHint")}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {SUPPLY_MODELS.map((m) => {
                  const Icon = MODEL_ICONS[m];
                  return (
                    <label
                      key={m}
                      htmlFor={`sm-${m}`}
                      className={cn(
                        "flex cursor-pointer flex-col gap-2 rounded-2xl border-2 p-4 transition",
                        selected === m ? "border-saffron-500 bg-saffron-50" : "border-sand-200 hover:border-ink-200",
                      )}
                    >
                      <span className="flex items-center justify-between">
                        <span className={cn("flex size-10 items-center justify-center rounded-xl", selected === m ? "bg-saffron-500 text-ink-900" : "bg-ink-900 text-saffron-400")}>
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <input id={`sm-${m}`} type="radio" value={m} className="size-4.5 accent-ink-900" {...register("supplyModel")} />
                      </span>
                      <span className="font-bold text-ink-900">{t(`rfq.supplyModels.${m}`)}</span>
                      <span className="text-xs text-muted-foreground">{t(`rfq.supplyModelBodies.${m}`)}</span>
                    </label>
                  );
                })}
              </div>
            </Fieldset>
            {marketplace && (
              <div className="flex flex-col gap-4">
                {hasIneligible && (
                  <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {t("errors.notEligible")}
                  </p>
                )}
                {/* MKT-02: preparation options travel with the RFQ */}
                <Fieldset legend={t("forms.prepRequirements")}>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {PREP_REQUIREMENTS.map((p) => (
                      <Choice key={p} card type="checkbox" id={`rfq-prep-${p}`} value={p} label={t(`forms.options.prep.${p}`)} {...register("prepRequirements")} />
                    ))}
                  </div>
                </Fieldset>
                <Disclaimer>{t("disclaimer.marketplace")}</Disclaimer>
              </div>
            )}
            <ContactFields register={register} errors={errors} idPrefix="rfq" />
            <FormSection title={t("rfq.notes")}>
              <Field id="rfq-notes" label={<span className="sr-only">{t("rfq.notes")}</span>} optional>
                <Textarea id="rfq-notes" rows={4} {...register("notes")} />
              </Field>
            </FormSection>
            <div className="flex flex-col gap-5 border-t border-sand-200 pt-6">
              <UploadField id="rfq-files" files={files} onChange={setFiles} />
              <TurnstileSlot onToken={setToken} />
              <ConsentField register={register} errors={errors} id="rfq-consent" />
              <SubmitError error={submitError} />
              <div>
                <SubmitButton pending={formState.isSubmitting} label={t("rfq.submit")} />
              </div>
            </div>
          </form>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-40 lg:self-start">
            <div className="rounded-card border border-sand-200 bg-white p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">{t("rfq.summary")}</h2>
                <Link to={PATHS.rfq} className="inline-flex items-center gap-1 text-xs font-semibold text-saffron-700 hover:underline">
                  <Pencil className="size-3.5" aria-hidden="true" /> {t("rfq.editBasket")}
                </Link>
              </div>
              <ul className="mt-4 flex flex-col divide-y divide-sand-200">
                {resolved.map((r) => (
                  <li key={r.line.productId} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <span className="flex flex-col">
                      <span className="font-medium text-ink-900">{r.product?.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {r.line.sku} × {r.line.qty.toLocaleString("en-US")}
                      </span>
                      {lineErrors[r.line.productId] ? (
                        <span role="alert" className="text-xs font-medium text-red-600">
                          {lineErrors[r.line.productId]}
                        </span>
                      ) : (
                        notEligible(r.product) && <span className="text-xs font-medium text-red-600">{t("rfq.lineNotEligible", { model: t(`rfq.supplyModels.${selected}`) })}</span>
                      )}
                    </span>
                    <span className="shrink-0 font-semibold text-ink-900">
                      {r.totalMinor !== null && r.product ? formatMoney(r.totalMinor, r.product.currency) : t("catalogue.priceOnRequest")}
                    </span>
                  </li>
                ))}
              </ul>
              {priced ? (
                <p className="mt-2 flex items-baseline justify-between border-t border-sand-200 pt-3">
                  <span className="text-sm text-muted-foreground">{t("rfq.subtotal")}</span>
                  <span className="font-display text-xl font-extrabold">{currency ? formatMoney(subtotal, currency) : "—"}</span>
                </p>
              ) : (
                <p className="mt-2 border-t border-sand-200 pt-3 text-xs text-muted-foreground">{t("rfq.pricesInQuotation")}</p>
              )}
            </div>
            <Disclaimer>{t("disclaimer.indicativePrice")}</Disclaimer>
          </aside>
        </div>
      </Section>
    </>
  );
}
