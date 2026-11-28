import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import type { Route } from "./+types/enquiry-received";
import i18n from "~/i18n";
import { Confirmation } from "~/components/sections/confirmation";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("enquiry.metaTitle"), path: PATHS.enquiryReceived, site: rootSite(matches), noindex: true });
}

export default function EnquiryReceived() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  return <Confirmation title={t("enquiry.title")} body={t("enquiry.body")} reference={params.get("ref")} />;
}
