import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { LEGAL_PAGES, NAV_ITEMS, PATHS } from "~/lib/site";
import { useRootData } from "~/lib/root-data";
import { whatsappHref } from "~/lib/whatsapp";
import { Logo } from "./logo";
import { SocialLinks } from "./social-links";

export function SiteFooter({ onCookieSettings }: { onCookieSettings: () => void }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  const year = new Date().getFullYear();
  const linkCls = "text-sm text-ink-200 transition hover:text-saffron-400";

  return (
    <footer className="relative overflow-hidden bg-ink-950 text-ink-200">
      <div className="pattern-stars absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="container-page relative grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <Logo tone="light" />
          <p className="max-w-sm text-sm leading-relaxed text-ink-300">{t("footer.about")}</p>
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-ink-200">
            <span className="size-1.5 rounded-full bg-saffron-500" aria-hidden="true" />
            {t("footer.markets")}
          </p>
          <SocialLinks />
        </div>
        <div>
          <h2 className="mb-4 text-sm font-bold text-white">{t("footer.services")}</h2>
          <ul className="flex flex-col gap-2.5">
            {NAV_ITEMS.filter((i) => i.service).map((i) => (
              <li key={i.key}>
                <Link to={i.to} className={linkCls}>
                  {t(`nav.${i.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-8">
          <div>
            <h2 className="mb-4 text-sm font-bold text-white">{t("footer.company")}</h2>
            <ul className="flex flex-col gap-2.5">
              {NAV_ITEMS.filter((i) => !i.service).map((i) => (
                <li key={i.key}>
                  <Link to={i.to} className={linkCls}>
                    {t(`nav.${i.key}`)}
                  </Link>
                </li>
              ))}
              <li>
                <Link to={PATHS.stories} className={linkCls}>
                  {t("stories.navLabel")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="mb-4 text-sm font-bold text-white">{t("footer.legal")}</h2>
            <ul className="flex flex-col gap-2.5">
              {LEGAL_PAGES.map((p) => (
                <li key={p}>
                  <Link to={`${PATHS.legal}/${p}`} className={linkCls}>
                    {t(`legal.pages.${p}.title`)}
                  </Link>
                </li>
              ))}
              <li>
                <button type="button" onClick={onCookieSettings} className={linkCls}>
                  {t("footer.cookieSettings")}
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-bold text-white">{t("footer.contact")}</h2>
          <ul className="flex flex-col gap-3.5 text-sm">
            <li>
              <a
                href={whatsappHref(config.whatsappNumber)}
                className="inline-flex items-center gap-2.5 text-ink-200 hover:text-saffron-400"
                {...(config.whatsappNumber ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <MessageCircle className="size-4 text-saffron-500" aria-hidden="true" />
                {t("header.whatsapp")}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 size-4 shrink-0 text-saffron-500" aria-hidden="true" />
              <span className="break-all">{config.contactEmail}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-saffron-500" aria-hidden="true" />
              <span>{config.contactPhone}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-saffron-500" aria-hidden="true" />
              <span className="flex flex-col gap-1">
                <span>{config.addresses.AE}</span>
                <span>{config.addresses.SA}</span>
              </span>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-ink-300 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("footer.rights", { year })}</p>
          <p>{t("disclaimer.services")}</p>
        </div>
      </div>
    </footer>
  );
}
