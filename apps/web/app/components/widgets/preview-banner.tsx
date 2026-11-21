import { useTranslation } from "react-i18next";
import { FlaskConical } from "lucide-react";

export function PreviewBanner() {
  const { t } = useTranslation();
  return (
    <div className="bg-saffron-100 text-saffron-700">
      <p className="container-page flex items-center justify-center gap-2 py-1.5 text-center text-xs font-medium">
        <FlaskConical className="size-3.5 shrink-0" aria-hidden="true" />
        {t("common.previewBanner")}
      </p>
    </div>
  );
}
