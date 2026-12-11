import { DropdownMenu as DM } from "radix-ui";
import { Check, ChevronDown, Globe2 } from "lucide-react";
import { Form, useFetcher, useLocation, useNavigation } from "react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { COUNTRIES, COUNTRY_CURRENCY, type Country } from "@binshahid/shared/enums";
import { cn } from "~/lib/cn";
import { PATHS } from "~/lib/site";
import { useRootData } from "~/lib/root-data";

export function useSetCountry() {
  const fetcher = useFetcher();
  const location = useLocation();
  return {
    pending: fetcher.state !== "idle",
    setCountry: (country: Country) =>
      fetcher.submit(
        { country, redirectTo: location.pathname + location.search },
        { method: "post", action: PATHS.setCountry },
      ),
  };
}

export function Flag({ country, className }: { country: Country; className?: string }) {
  // Simple flag glyphs (decorative). Colours approximate the national flags.
  return country === "AE" ? (
    <svg viewBox="0 0 24 16" className={cn("h-3.5 w-5 rounded-[3px] shadow-sm", className)} aria-hidden="true">
      <rect width="24" height="16" fill="#00732f" />
      <rect y="5.33" width="24" height="5.34" fill="#fff" />
      <rect y="10.67" width="24" height="5.33" fill="#000" />
      <rect width="6.5" height="16" fill="#ff0000" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 16" className={cn("h-3.5 w-5 rounded-[3px] shadow-sm", className)} aria-hidden="true">
      <rect width="24" height="16" fill="#006c35" />
      <rect x="6" y="9.5" width="12" height="1.2" rx="0.6" fill="#fff" />
      <rect x="7" y="5" width="10" height="2.6" rx="1.3" fill="#fff" opacity="0.85" />
    </svg>
  );
}

/** Header market selector (CTRY-02). Persists the choice in a cookie via /set-country. */
export function CountrySelector({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { t } = useTranslation();
  const { country } = useRootData();
  const { setCountry, pending } = useSetCountry();

  return (
    <DM.Root>
      <DM.Trigger
        className={cn(
          "inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-sm font-semibold transition sm:gap-2 sm:px-3",
          tone === "dark"
            ? "border-input-border bg-white text-ink-900 hover:border-teal-700"
            : "border-white/20 bg-white/5 text-white hover:bg-white/10",
          pending && "opacity-60",
        )}
        aria-label={`${t("country.label")}: ${country ? t(`country.${country}`) : t("country.notSet")}`}
      >
        {country ? <Flag country={country} /> : <Globe2 className="size-4" aria-hidden="true" />}
        <span className="hidden sm:inline lg:hidden xl:inline">{country ? t(`country.${country}`) : t("country.notSet")}</span>
        {country && <span className="hidden text-muted-foreground sm:inline lg:hidden xl:inline">· {COUNTRY_CURRENCY[country]}</span>}
        <ChevronDown className="size-4 opacity-70" aria-hidden="true" />
      </DM.Trigger>
      <DM.Portal>
        <DM.Content
          align="end"
          sideOffset={8}
          className="z-50 w-72 rounded-2xl border border-sand-200 bg-white p-2 shadow-lift data-[state=open]:animate-[fade-up_0.18s_ease-out]"
        >
          <DM.Label className="px-3 pb-1 pt-2 font-display text-sm font-bold text-ink-900">
            {t("country.menuTitle")}
          </DM.Label>
          <p className="px-3 pb-2 text-xs text-muted-foreground">{t("country.menuHint")}</p>
          {COUNTRIES.map((c) => (
            <DM.Item
              key={c}
              onSelect={() => setCountry(c)}
              className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm outline-none data-[highlighted]:bg-sand-100"
            >
              <Flag country={c} />
              <span className="flex flex-1 flex-col">
                <span className="font-semibold text-ink-900">{t(`country.${c}_long`)}</span>
                <span className="text-xs text-muted-foreground">{t("country.pickHint", { currency: COUNTRY_CURRENCY[c] })}</span>
              </span>
              {country === c && <Check className="size-4 text-teal-600" aria-hidden="true" />}
            </DM.Item>
          ))}
          <p className="px-3 pb-1 pt-2 text-[11px] text-muted-foreground">{t("country.switchNote")}</p>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}

/**
 * A real POST form to /set-country, so choosing a market works even before JavaScript loads
 * (progressive enhancement); React Router takes over once the page is hydrated.
 */
export function CountryForm({ country, className, children }: { country: Country; className?: string; children: ReactNode }) {
  const location = useLocation();
  const navigation = useNavigation();
  return (
    <Form method="post" action={PATHS.setCountry} className="contents">
      <input type="hidden" name="country" value={country} />
      <input type="hidden" name="redirectTo" value={location.pathname + location.search} />
      <button type="submit" disabled={navigation.state === "submitting"} className={className}>
        {children}
      </button>
    </Form>
  );
}
