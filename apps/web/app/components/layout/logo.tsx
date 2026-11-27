import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/cn";

/** Placeholder brand mark (Q-12): eight-point star monogram + wordmark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-10", className)} aria-hidden="true">
      <rect width="40" height="40" rx="11" className="fill-ink-900" />
      <path d="M20 6l4.2 9.8L34 20l-9.8 4.2L20 34l-4.2-9.8L6 20l9.8-4.2z" className="fill-saffron-500" />
      <rect x="14" y="14" width="12" height="12" rx="1.5" transform="rotate(45 20 20)" className="fill-ink-900" />
      <circle cx="20" cy="20" r="2.6" className="fill-saffron-400" />
    </svg>
  );
}

export function Logo({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className={cn("group inline-flex items-center gap-2.5", className)}>
      <LogoMark className="transition-transform duration-300 group-hover:rotate-[22.5deg]" />
      <span className="flex flex-col leading-none">
        <span className={cn("font-display text-[17px] font-extrabold tracking-tight", tone === "dark" ? "text-ink-900" : "text-white")}>
          {t("brand.first")} <span className={tone === "dark" ? "text-saffron-700" : "text-saffron-500"}>{t("brand.second")}</span>
        </span>
        <span className={cn("mt-1 hidden text-[10.5px] font-medium tracking-wide sm:block", tone === "dark" ? "text-muted-foreground" : "text-ink-200")}>
          {t("brand.tagline")}
        </span>
      </span>
    </Link>
  );
}
