import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Cookie } from "lucide-react";
import { Button } from "~/components/ui/button";
import { PATHS } from "~/lib/site";

export const CONSENT_COOKIE = "bst_consent";

export function saveConsent(value: "all" | "essential") {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${60 * 60 * 24 * 180}; SameSite=Lax${secure}`;
}

/** Consent banner (SEC-05, TECH-02). Analytics must only load after "all". */
export function CookieBanner({ onDone }: { onDone: (value: "all" | "essential") => void }) {
  const { t } = useTranslation();
  const choose = (value: "all" | "essential") => {
    saveConsent(value);
    onDone(value);
  };
  return (
    <div
      role="region"
      aria-label={t("cookies.title")}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl animate-fade-up rounded-2xl border border-sand-200 bg-white p-4 shadow-lift sm:inset-x-auto sm:start-4 sm:bottom-4 sm:p-5"
    >
      <div className="flex gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-saffron-100 text-saffron-700">
          <Cookie className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-body">
            {t("cookies.body")}{" "}
            <Link to={`${PATHS.legal}/cookies`} className="font-medium text-saffron-700 underline underline-offset-2 hover:no-underline">
              {t("cookies.policy")}
            </Link>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="navy" onClick={() => choose("all")}>
              {t("cookies.accept")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => choose("essential")}>
              {t("cookies.reject")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
