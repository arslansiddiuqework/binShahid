import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Button } from "~/components/ui/button";

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-extrabold">{t("errors.notFound")}</h1>
      <Button asChild variant="secondary">
        <Link to="/">{t("errors.back")}</Link>
      </Button>
    </div>
  );
}
