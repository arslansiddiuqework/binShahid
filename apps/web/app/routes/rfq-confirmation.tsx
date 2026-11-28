import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import type { Route } from "./+types/rfq-confirmation";
import i18n from "~/i18n";
import { Disclaimer } from "~/components/sections/sections";
import { pageMeta, rootSite } from "~/lib/seo";
import { PATHS } from "~/lib/site";
import { Confirmation } from "~/components/sections/confirmation";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta({ title: i18n.t("rfq.confirmTitle"), path: PATHS.rfqConfirmation, site: rootSite(matches), noindex: true });
}

/** RFQ confirmation with reference and indicative-price notice (CAT-07, CAT-09). */
export default function RfqConfirmation() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  return (
    <>
      <Confirmation title={t("rfq.confirmTitle")} body={t("rfq.confirmBody")} reference={params.get("ref")} status={t("rfq.statusNew")} />
      <div className="container-page -mt-6 pb-16">
        <Disclaimer className="mx-auto max-w-2xl">{t("disclaimer.indicativePrice")}</Disclaimer>
      </div>
    </>
  );
}
