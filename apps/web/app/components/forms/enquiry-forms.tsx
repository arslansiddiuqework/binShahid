import { useState } from "react";
import { useFieldArray, useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";
import type { z } from "zod";
import {
  COUNTRIES,
  DESTINATION_TYPES,
  MARKETPLACES,
  PL_STAGES,
  PREP_REQUIREMENTS,
  SERVICE_FORM_TYPES,
  SHIPPING_METHODS,
  THREEPL_SERVICES,
  VA_PACKAGE_TIERS,
  VA_SERVICES,
  VOLUME_UNITS,
  type Country,
  type Marketplace,
  type ServiceFormType,
} from "@binshahid/shared/enums";
import {
  chinaRequestSchema,
  fbaFbnRequestSchema,
  generalEnquirySchema,
  privateLabelRequestSchema,
  threePlRequestSchema,
  vaRequestSchema,
} from "@binshahid/shared/schemas";
import { Button } from "~/components/ui/button";
import { Choice, Field, Fieldset, Input, Select, Textarea } from "~/components/ui/field";
import { useRootData } from "~/lib/root-data";
import {
  aria,
  ConsentField,
  ContactFields,
  errorAt,
  FormErrorSummary,
  FormSection,
  SubmitButton,
  SubmitError,
  TurnstileSlot,
  UploadField,
} from "./form-kit";
import { useEnquirySubmit } from "./use-enquiry-submit";

export interface EligibleProduct {
  id: string;
  name: string;
  sku: string;
  moq: number;
}

function contactDefaults(country: Country | null) {
  return { name: "", company: "", country: country ?? undefined, email: "", phone: "", whatsapp: "" };
}

function hasErrors(errors: FieldErrors, submitCount: number) {
  return submitCount > 0 && Object.keys(errors).length > 0;
}

function FormFooter({ pending, files, setFiles, idPrefix, register, errors, error, onToken }: {
  pending: boolean;
  error: string | null;
  onToken: (token: string) => void;
  files: File[];
  setFiles: (f: File[]) => void;
  idPrefix: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register: any;
  errors: FieldErrors;
}) {
  return (
    <div className="flex flex-col gap-5 border-t border-sand-200 pt-6">
      <UploadField id={`${idPrefix}-files`} files={files} onChange={setFiles} />
      <TurnstileSlot onToken={onToken} />
      <ConsentField register={register} errors={errors} id={`${idPrefix}-consent`} />
      <SubmitError error={error} />
      <div>
        <SubmitButton pending={pending} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- General (PAGE-02) */

export function GeneralEnquiryForm({ defaultService = "general", defaultMessage = "" }: { defaultService?: ServiceFormType; defaultMessage?: string }) {
  const { t } = useTranslation();
  const { country } = useRootData();
  const [files, setFiles] = useState<File[]>([]);
  const { submit, pending, error } = useEnquirySubmit("general");
  const [token, setToken] = useState<string>();
  const form = useForm<z.input<typeof generalEnquirySchema>, unknown, z.output<typeof generalEnquirySchema>>({
    resolver: zodResolver(generalEnquirySchema),
    mode: "onTouched",
    defaultValues: { contact: contactDefaults(country), service: defaultService, message: defaultMessage, consent: false as unknown as true },
  });
  const { register, handleSubmit, formState } = form;
  const { errors } = formState;
  const id = "general";

  return (
    <form noValidate onSubmit={handleSubmit((v) => submit(v, files, token))} className="flex flex-col gap-7">
      <FormErrorSummary show={hasErrors(errors, formState.submitCount)} />
      <ContactFields register={register} errors={errors} idPrefix={id} />
      <FormSection title={t("forms.requestTitle")}>
        <Field id={`${id}-service`} label={t("forms.service")} error={errorAt(errors, "service")}>
          <Select id={`${id}-service`} {...register("service")} {...aria(errors, "service", `${id}-service`)}>
            {SERVICE_FORM_TYPES.map((s) => (
              <option key={s} value={s}>
                {t(`forms.options.service.${s}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={`${id}-message`} label={t("forms.message")} error={errorAt(errors, "message")}>
          <Textarea id={`${id}-message`} rows={5} placeholder={t("forms.messagePlaceholder")} {...register("message")} {...aria(errors, "message", `${id}-message`)} />
        </Field>
      </FormSection>
      <FormFooter pending={pending} files={files} setFiles={setFiles} idPrefix={id} register={register} errors={errors} error={error} onToken={setToken} />
    </form>
  );
}

/* ---------------------------------------------------------------- FBA / FBN (MKT-01, MKT-02) */

export function FbaFbnForm({
  marketplace,
  productsByCountry,
}: {
  marketplace: Marketplace;
  productsByCountry: Record<Country, EligibleProduct[]>;
}) {
  const { t } = useTranslation();
  const { country } = useRootData();
  const [files, setFiles] = useState<File[]>([]);
  const { submit, pending, error } = useEnquirySubmit("fba_fbn");
  const [token, setToken] = useState<string>();
  const form = useForm<z.input<typeof fbaFbnRequestSchema>, unknown, z.output<typeof fbaFbnRequestSchema>>({
    resolver: zodResolver(fbaFbnRequestSchema),
    mode: "onTouched",
    defaultValues: {
      contact: contactDefaults(country),
      marketplace,
      destinationCountry: country ?? "AE",
      lines: [{ productId: "", qty: "" }],
      prepRequirements: [],
      prepNotes: "",
      consent: false as unknown as true,
    },
  });
  const { register, handleSubmit, formState, control } = form;
  const { errors } = formState;
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const destination = form.watch("destinationCountry") as Country;
  const products = productsByCountry[destination] ?? [];
  const id = `fba-${marketplace}`;

  return (
    <form noValidate onSubmit={handleSubmit((v) => submit(v, files, token))} className="flex flex-col gap-7">
      <FormErrorSummary show={hasErrors(errors, formState.submitCount)} />
      <input type="hidden" {...register("marketplace")} />
      <FormSection title={t("forms.requestTitle")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${id}-mp`} label={t("forms.marketplace")}>
            <Input id={`${id}-mp`} value={t(`forms.options.marketplace.${marketplace}`)} readOnly className="bg-sand-50" />
          </Field>
          <Field id={`${id}-dest`} label={t("forms.destinationCountry")} error={errorAt(errors, "destinationCountry")}>
            <Select id={`${id}-dest`} {...register("destinationCountry")}>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {t(`country.${c}_long`)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Fieldset legend={t("forms.products")} error={errorAt(errors, "lines")}>
          <p className="-mt-1 text-xs text-muted-foreground">{t("forms.productsHint")}</p>
          {products.length === 0 ? (
            <p className="rounded-xl bg-sand-100 px-4 py-3 text-sm text-body">{t("forms.noEligibleProducts")}</p>
          ) : (
            <div className="flex flex-col gap-3">
              {fields.map((field, i) => (
                <div key={field.id} className="grid grid-cols-[1fr_7rem_auto] items-start gap-2 sm:grid-cols-[1fr_9rem_auto]">
                  <Field id={`${id}-p-${i}`} label={<span className="sr-only">{t("forms.productSelect")}</span>} error={errorAt(errors, `lines.${i}.productId`)}>
                    <Select id={`${id}-p-${i}`} {...register(`lines.${i}.productId`)} {...aria(errors, `lines.${i}.productId`, `${id}-p-${i}`)}>
                      <option value="">{t("forms.productSelectPlaceholder")}</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.sku}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field id={`${id}-q-${i}`} label={<span className="sr-only">{t("forms.quantity")}</span>} error={errorAt(errors, `lines.${i}.qty`)}>
                    <Input id={`${id}-q-${i}`} type="number" min={1} inputMode="numeric" placeholder={t("forms.quantity")} {...register(`lines.${i}.qty`)} {...aria(errors, `lines.${i}.qty`, `${id}-q-${i}`)} />
                  </Field>
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    disabled={fields.length === 1}
                    className="mt-0.5 inline-flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-sand-100 hover:text-ink-900 disabled:opacity-30"
                    aria-label={t("common.remove")}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => append({ productId: "", qty: "" })}>
                <Plus aria-hidden="true" /> {t("forms.addProduct")}
              </Button>
            </div>
          )}
        </Fieldset>
        <Fieldset legend={t("forms.prepRequirements")}>
          <div className="grid gap-2 sm:grid-cols-3">
            {PREP_REQUIREMENTS.map((p) => (
              <Choice key={p} card type="checkbox" id={`${id}-prep-${p}`} value={p} label={t(`forms.options.prep.${p}`)} {...register("prepRequirements")} />
            ))}
          </div>
        </Fieldset>
        <Field id={`${id}-prepNotes`} label={t("forms.prepNotes")} optional>
          <Textarea id={`${id}-prepNotes`} rows={3} {...register("prepNotes")} />
        </Field>
      </FormSection>
      <ContactFields register={register} errors={errors} idPrefix={id} />
      <FormFooter pending={pending} files={files} setFiles={setFiles} idPrefix={id} register={register} errors={errors} error={error} onToken={setToken} />
    </form>
  );
}

/* ---------------------------------------------------------------- China (CHN-01, CHN-02, CHN-04) */

export function ChinaForm() {
  const { t } = useTranslation();
  const { country, config } = useRootData();
  const [files, setFiles] = useState<File[]>([]);
  const { submit, pending, error } = useEnquirySubmit("china");
  const [token, setToken] = useState<string>();
  const form = useForm<z.input<typeof chinaRequestSchema>, unknown, z.output<typeof chinaRequestSchema>>({
    resolver: zodResolver(chinaRequestSchema),
    mode: "onTouched",
    defaultValues: {
      contact: contactDefaults(country),
      productType: "",
      supplierKnown: false,
      supplierName: "",
      originCity: "",
      destinationCountry: country ?? "AE",
      destinationCity: "",
      destinationType: "warehouse",
      destinationDetail: "",
      cartons: "",
      dimensions: { l: "", w: "", h: "", unit: "cm" },
      grossWeightKg: "",
      shippingMethod: "not_sure",
      notes: "",
      consent: false as unknown as true,
    },
  });
  const { register, handleSubmit, formState, watch } = form;
  const { errors } = formState;
  const supplierKnown = watch("supplierKnown");
  const id = "china";

  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) => {
        const payload = config.flags.offersInsurance ? v : { ...v, insuranceRequested: undefined };
        return submit(payload, files, token);
      })}
      className="flex flex-col gap-7"
    >
      <FormErrorSummary show={hasErrors(errors, formState.submitCount)} />
      <FormSection title={t("forms.requestTitle")}>
        <Field id={`${id}-pt`} label={t("forms.productType")} error={errorAt(errors, "productType")}>
          <Input id={`${id}-pt`} placeholder={t("forms.productTypePlaceholder")} {...register("productType")} {...aria(errors, "productType", `${id}-pt`)} />
        </Field>
        <Choice type="checkbox" id={`${id}-sk`} label={t("forms.supplierKnown")} {...register("supplierKnown")} />
        <div className="grid gap-4 sm:grid-cols-2">
          {supplierKnown && (
            <Field id={`${id}-sn`} label={t("forms.supplierName")} optional>
              <Input id={`${id}-sn`} {...register("supplierName")} />
            </Field>
          )}
          <Field id={`${id}-oc`} label={t("forms.originCity")} optional>
            <Input id={`${id}-oc`} {...register("originCity")} />
          </Field>
          <Field id={`${id}-dc`} label={t("forms.destinationCountry")} error={errorAt(errors, "destinationCountry")}>
            <Select id={`${id}-dc`} {...register("destinationCountry")}>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {t(`country.${c}_long`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field id={`${id}-city`} label={t("forms.destinationCity")} error={errorAt(errors, "destinationCity")}>
            <Input id={`${id}-city`} {...register("destinationCity")} {...aria(errors, "destinationCity", `${id}-city`)} />
          </Field>
          <Field id={`${id}-dt`} label={t("forms.destinationType")} error={errorAt(errors, "destinationType")}>
            <Select id={`${id}-dt`} {...register("destinationType")}>
              {DESTINATION_TYPES.filter((d) => d !== "address" || config.flags.offersDoorToDoor).map((d) => (
                <option key={d} value={d}>
                  {t(`forms.options.destinationType.${d}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field id={`${id}-dd`} label={t("forms.destinationDetail")} optional>
            <Input id={`${id}-dd`} {...register("destinationDetail")} />
          </Field>
          <Field id={`${id}-ct`} label={t("forms.cartons")} error={errorAt(errors, "cartons")}>
            <Input id={`${id}-ct`} type="number" min={1} inputMode="numeric" {...register("cartons")} {...aria(errors, "cartons", `${id}-ct`)} />
          </Field>
          <Field id={`${id}-gw`} label={t("forms.grossWeight")} error={errorAt(errors, "grossWeightKg")}>
            <Input id={`${id}-gw`} type="number" min={1} inputMode="numeric" {...register("grossWeightKg")} {...aria(errors, "grossWeightKg", `${id}-gw`)} />
          </Field>
        </div>
        <Fieldset legend={t("forms.dimensions")}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["l", "w", "h"] as const).map((k) => {
              const label = k === "l" ? t("forms.length") : k === "w" ? t("forms.width") : t("forms.height");
              return (
                <Field key={k} id={`${id}-dim-${k}`} label={label} error={errorAt(errors, `dimensions.${k}`)}>
                  <Input id={`${id}-dim-${k}`} type="number" min={1} inputMode="numeric" {...register(`dimensions.${k}`)} {...aria(errors, `dimensions.${k}`, `${id}-dim-${k}`)} />
                </Field>
              );
            })}
            <Field id={`${id}-dim-u`} label={t("forms.unit")}>
              <Select id={`${id}-dim-u`} {...register("dimensions.unit")}>
                <option value="cm">{t("forms.options.unit.cm")}</option>
                <option value="in">{t("forms.options.unit.in")}</option>
              </Select>
            </Field>
          </div>
        </Fieldset>
        <Fieldset legend={t("forms.shippingMethod")} error={errorAt(errors, "shippingMethod")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {SHIPPING_METHODS.map((m) => (
              <Choice key={m} card type="radio" id={`${id}-sm-${m}`} value={m} label={t(`forms.options.shipping.${m}`)} {...register("shippingMethod")} />
            ))}
          </div>
        </Fieldset>
        {config.flags.offersInsurance && (
          <Choice type="checkbox" id={`${id}-ins`} label={t("forms.insuranceRequested")} {...register("insuranceRequested")} />
        )}
        <Field id={`${id}-notes`} label={t("forms.notes")} optional>
          <Textarea id={`${id}-notes`} rows={3} {...register("notes")} />
        </Field>
      </FormSection>
      <ContactFields register={register} errors={errors} idPrefix={id} />
      <FormFooter pending={pending} files={files} setFiles={setFiles} idPrefix={id} register={register} errors={errors} error={error} onToken={setToken} />
    </form>
  );
}

/* ---------------------------------------------------------------- 3PL (TPL-06) */

export function ThreePlForm() {
  const { t } = useTranslation();
  const { country } = useRootData();
  const [files, setFiles] = useState<File[]>([]);
  const { submit, pending, error } = useEnquirySubmit("3pl");
  const [token, setToken] = useState<string>();
  const form = useForm<z.input<typeof threePlRequestSchema>, unknown, z.output<typeof threePlRequestSchema>>({
    resolver: zodResolver(threePlRequestSchema),
    mode: "onTouched",
    defaultValues: {
      contact: contactDefaults(country),
      warehouseCountry: country ?? "AE",
      products: "",
      monthlyVolume: "",
      volumeUnit: "cartons",
      services: [],
      startDate: "",
      notes: "",
      consent: false as unknown as true,
    },
  });
  const { register, handleSubmit, formState } = form;
  const { errors } = formState;
  const id = "tpl";

  return (
    <form noValidate onSubmit={handleSubmit((v) => submit(v, files, token))} className="flex flex-col gap-7">
      <FormErrorSummary show={hasErrors(errors, formState.submitCount)} />
      <FormSection title={t("forms.requestTitle")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${id}-wc`} label={t("forms.warehouseCountry")}>
            <Select id={`${id}-wc`} {...register("warehouseCountry")}>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {t(`country.${c}_long`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field id={`${id}-sd`} label={t("forms.startDate")} optional>
            <Input id={`${id}-sd`} type="date" {...register("startDate")} />
          </Field>
          <Field id={`${id}-mv`} label={t("forms.monthlyVolume")} error={errorAt(errors, "monthlyVolume")}>
            <Input id={`${id}-mv`} type="number" min={1} inputMode="numeric" {...register("monthlyVolume")} {...aria(errors, "monthlyVolume", `${id}-mv`)} />
          </Field>
          <Field id={`${id}-vu`} label={t("forms.volumeUnit")}>
            <Select id={`${id}-vu`} {...register("volumeUnit")}>
              {VOLUME_UNITS.map((u) => (
                <option key={u} value={u}>
                  {t(`forms.options.volumeUnit.${u}`)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field id={`${id}-pr`} label={t("forms.productsSkus")} error={errorAt(errors, "products")}>
          <Textarea id={`${id}-pr`} rows={3} placeholder={t("forms.productsSkusPlaceholder")} {...register("products")} {...aria(errors, "products", `${id}-pr`)} />
        </Field>
        <Fieldset legend={t("forms.servicesNeeded")} error={errorAt(errors, "services")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {THREEPL_SERVICES.map((s) => (
              <Choice key={s} card type="checkbox" id={`${id}-s-${s}`} value={s} label={t(`services.threePlServices.${s}`)} {...register("services")} />
            ))}
          </div>
        </Fieldset>
        <Field id={`${id}-notes`} label={t("forms.notes")} optional>
          <Textarea id={`${id}-notes`} rows={3} {...register("notes")} />
        </Field>
      </FormSection>
      <ContactFields register={register} errors={errors} idPrefix={id} />
      <FormFooter pending={pending} files={files} setFiles={setFiles} idPrefix={id} register={register} errors={errors} error={error} onToken={setToken} />
    </form>
  );
}

/* ---------------------------------------------------------------- VA (VA-04) */

export function VaForm() {
  const { t } = useTranslation();
  const { country } = useRootData();
  const [files, setFiles] = useState<File[]>([]);
  const { submit, pending, error } = useEnquirySubmit("va");
  const [token, setToken] = useState<string>();
  const form = useForm<z.input<typeof vaRequestSchema>, unknown, z.output<typeof vaRequestSchema>>({
    resolver: zodResolver(vaRequestSchema),
    mode: "onTouched",
    defaultValues: {
      contact: contactDefaults(country),
      marketplaces: [],
      services: [],
      listingsCount: "",
      preferredPackage: "",
      notes: "",
      consent: false as unknown as true,
    },
  });
  const { register, handleSubmit, formState } = form;
  const { errors } = formState;
  const id = "va";

  return (
    <form noValidate onSubmit={handleSubmit((v) => submit(v, files, token))} className="flex flex-col gap-7">
      <FormErrorSummary show={hasErrors(errors, formState.submitCount)} />
      <FormSection title={t("forms.requestTitle")}>
        <Fieldset legend={t("forms.marketplaces")} error={errorAt(errors, "marketplaces")}>
          <div className="grid grid-cols-2 gap-2">
            {MARKETPLACES.map((m) => (
              <Choice key={m} card type="checkbox" id={`${id}-m-${m}`} value={m} label={t(`forms.options.marketplace.${m}`)} {...register("marketplaces")} />
            ))}
          </div>
        </Fieldset>
        <Fieldset legend={t("forms.servicesNeeded")} error={errorAt(errors, "services")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {VA_SERVICES.map((s) => (
              <Choice key={s} card type="checkbox" id={`${id}-s-${s}`} value={s} label={t(`services.vaServices.${s}`)} {...register("services")} />
            ))}
          </div>
        </Fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${id}-lc`} label={t("forms.listingsCount")} error={errorAt(errors, "listingsCount")}>
            <Input id={`${id}-lc`} type="number" min={1} inputMode="numeric" {...register("listingsCount")} {...aria(errors, "listingsCount", `${id}-lc`)} />
          </Field>
          <Field id={`${id}-pp`} label={t("forms.preferredPackage")} optional>
            <Select id={`${id}-pp`} {...register("preferredPackage")}>
              <option value="">{t("forms.selectPlaceholder")}</option>
              {[...VA_PACKAGE_TIERS, "custom" as const, "not_sure" as const].map((p) => (
                <option key={p} value={p}>
                  {t(`forms.options.vaPackage.${p}`)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field id={`${id}-notes`} label={t("forms.notes")} optional>
          <Textarea id={`${id}-notes`} rows={3} {...register("notes")} />
        </Field>
      </FormSection>
      <ContactFields register={register} errors={errors} idPrefix={id} />
      <FormFooter pending={pending} files={files} setFiles={setFiles} idPrefix={id} register={register} errors={errors} error={error} onToken={setToken} />
    </form>
  );
}

/* ---------------------------------------------------------------- Private label (PL-04) */

export function PrivateLabelForm({ marketplace }: { marketplace: Marketplace }) {
  const { t } = useTranslation();
  const { country } = useRootData();
  const [files, setFiles] = useState<File[]>([]);
  const { submit, pending, error } = useEnquirySubmit(marketplace === "amazon" ? "private_label_amazon" : "private_label_noon");
  const [token, setToken] = useState<string>();
  const form = useForm<z.input<typeof privateLabelRequestSchema>, unknown, z.output<typeof privateLabelRequestSchema>>({
    resolver: zodResolver(privateLabelRequestSchema),
    mode: "onTouched",
    defaultValues: {
      contact: contactDefaults(country),
      marketplace,
      productIdea: "",
      targetCountry: country ?? "AE",
      budgetRange: "",
      stage: "idea",
      notes: "",
      consent: false as unknown as true,
    },
  });
  const { register, handleSubmit, formState } = form;
  const { errors } = formState;
  const id = `pl-${marketplace}`;

  return (
    <form noValidate onSubmit={handleSubmit((v) => submit(v, files, token))} className="flex flex-col gap-7">
      <FormErrorSummary show={hasErrors(errors, formState.submitCount)} />
      <input type="hidden" {...register("marketplace")} />
      <FormSection title={t("forms.requestTitle")}>
        <Field id={`${id}-idea`} label={t("forms.productIdea")} error={errorAt(errors, "productIdea")}>
          <Textarea id={`${id}-idea`} rows={3} {...register("productIdea")} {...aria(errors, "productIdea", `${id}-idea`)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${id}-mp`} label={t("forms.marketplace")}>
            <Input id={`${id}-mp`} value={t(`forms.options.marketplace.${marketplace}`)} readOnly className="bg-sand-50" />
          </Field>
          <Field id={`${id}-tc`} label={t("forms.targetCountry")}>
            <Select id={`${id}-tc`} {...register("targetCountry")}>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {t(`country.${c}_long`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field id={`${id}-br`} label={t("forms.budgetRange")} optional>
            <Input id={`${id}-br`} placeholder={t("forms.budgetRangePlaceholder")} {...register("budgetRange")} />
          </Field>
        </div>
        <Fieldset legend={t("forms.stage")} error={errorAt(errors, "stage")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {PL_STAGES.map((s) => (
              <Choice key={s} card type="radio" id={`${id}-st-${s}`} value={s} label={t(`forms.options.stage.${s}`)} {...register("stage")} />
            ))}
          </div>
        </Fieldset>
        <Field id={`${id}-notes`} label={t("forms.notes")} optional>
          <Textarea id={`${id}-notes`} rows={3} {...register("notes")} />
        </Field>
      </FormSection>
      <ContactFields register={register} errors={errors} idPrefix={id} />
      <FormFooter pending={pending} files={files} setFiles={setFiles} idPrefix={id} register={register} errors={errors} error={error} onToken={setToken} />
    </form>
  );
}
