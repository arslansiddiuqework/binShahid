import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/cn";

/**
 * Client logo files (brand guide, T1.31): "Connected N" mark + outlined wordmark.
 * Primary on white or sand, reversed on navy. Never stretched, recoloured or redrawn:
 * the supplied SVGs are used as-is. Horizontal logo is never narrower than 140 px.
 */
const LOGO = { dark: "/brand/logo-primary.svg", light: "/brand/logo-reversed.svg" } as const;
const RATIO = 363 / 96;

export function Logo({ tone = "dark", className, height = 40 }: { tone?: "dark" | "light"; className?: string; height?: number }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className={cn("inline-flex shrink-0 items-center", className)}>
      {/* The image is the link's only content, so its alt text names the link. */}
      <img src={LOGO[tone]} alt={t("brand.logoAlt")} width={Math.round(height * RATIO)} height={height} className="h-auto" style={{ height, width: "auto", minWidth: 140 }} />
    </Link>
  );
}
