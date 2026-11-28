import { useTranslation } from "react-i18next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { COUNTRIES } from "@binshahid/shared/enums";
import type { Route } from "./+types/contact";
import i18n from "~/i18n";
import { GeneralEnquiryForm } from "~/components/forms/enquiry-forms";
import { FormCard } from "~/components/forms/form-kit";
import { Flag } from "~/components/layout/country-selector";
import { PageHero, Section } from "~/components/sections/sections";
import { Button } from "~/components/ui/button";
import { useRootData } from "~/lib/root-data";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";
import { whatsappHref } from "~/lib/whatsapp";
import { SocialLinks } from "~/components/layout/social-links";
import { useSearchParams } from "react-router";
import { SERVICE_FORM_TYPES, type ServiceFormType } from "@binshahid/shared/enums";
import { QUICK_QUOTE_SERVICES } from "~/components/sections/extras";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("contact.metaTitle"), description: i18n.t("contact.metaDescription"), path: PATHS.contact, site: rootSite(matches), image: "contact", breadcrumbs: [{ name: i18n.t("nav.contact") }] });
}

export default function Contact() {
  const { t } = useTranslation();
  const { config } = useRootData();
  const hasWa = config.whatsappNumber.length > 0;
  // A2: the home page quick quote arrives as ?service=&need=&qty= and pre-fills the general enquiry.
  const [params] = useSearchParams();
  const qs = params.get("service");
  const service = qs && (QUICK_QUOTE_SERVICES as readonly string[]).includes(qs) && (SERVICE_FORM_TYPES as readonly string[]).includes(qs) ? (qs as ServiceFormType) : "general";
  const need = (params.get("need") ?? "").trim().slice(0, 1500);
  const qty = (params.get("qty") ?? "").trim().slice(0, 120);
  const prefill = need ? (qty ? `${need}\n\n${t("forms.quantity")}: ${qty}` : need) : "";

  return (
    <>
      <PageHero crumbs={[{ label: t("nav.home"), to: "/" }, { label: t("nav.contact") }]} eyebrow={t("contact.eyebrow")} title={t("contact.title")} intro={t("contact.intro")} />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[1fr_1.7fr]">
          <aside className="flex flex-col gap-4">
            <div className="relative overflow-hidden rounded-[1.75rem] bg-ink-900 p-6 text-white sm:p-8">
              <div className="pattern-stars absolute inset-0" aria-hidden="true" />
              <div className="relative flex flex-col gap-4">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-[#15803d]">
                  <MessageCircle className="size-6" aria-hidden="true" />
                </span>
                <h2 className="text-xl font-bold text-white">{t("contact.whatsapp")}</h2>
                {hasWa ? (
                  <Button asChild variant="whatsapp" className="w-fit">
                    <a href={whatsappHref(config.whatsappNumber)} target="_blank" rel="noopener noreferrer">
                      {t("contact.whatsappCta")}
                    </a>
                  </Button>
                ) : (
                  <p className="text-sm text-ink-200">{t("contact.whatsappPending")}</p>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-5 rounded-[1.75rem] border border-sand-200 bg-white p-6 shadow-card sm:p-8">
              <h2 className="text-lg font-bold">{t("contact.detailsTitle")}</h2>
              <ContactRow icon={<Mail />} label={t("contact.email")} value={config.contactEmail} />
              <ContactRow icon={<Phone />} label={t("contact.phone")} value={config.contactPhone} />
              <div className="flex flex-col gap-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <MapPin className="size-4 text-saffron-700" aria-hidden="true" /> {t("contact.addresses")}
                </p>
                {COUNTRIES.map((c) => (
                  <div key={c} className="flex items-start gap-3 rounded-xl bg-sand-50 p-3 text-sm">
                    <Flag country={c} className="mt-0.5" />
                    <span>
                      <span className="block font-semibold text-ink-900">{t(`country.${c}_long`)}</span>
                      <span className="text-muted-foreground">{config.addresses[c]}</span>
                    </span>
                  </div>
                ))}
              </div>
              <SocialLinks tone="dark" />
              <div className="pattern-dots flex aspect-[16/9] items-center justify-center rounded-2xl border border-dashed border-sand-300 bg-sand-50 text-xs text-muted-foreground">
                {t("contact.mapPlaceholder")}
              </div>
            </div>
          </aside>
          <div id="enquiry" className="scroll-mt-28">
            <FormCard title={t("contact.formTitle")} intro={t("contact.formIntro")}>
              <GeneralEnquiryForm defaultService={service} defaultMessage={prefill} />
            </FormCard>
          </div>
        </div>
      </Section>
    </>
  );
}

function ContactRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-saffron-700 ring-1 ring-saffron-200 [&_svg]:size-4.5">{icon}</span>
      <span className="flex flex-col">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="break-all font-semibold text-ink-900">{value}</span>
      </span>
    </div>
  );
}
