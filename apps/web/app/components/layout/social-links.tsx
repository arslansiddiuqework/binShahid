import { useTranslation } from "react-i18next";
import { SOCIAL_NETWORKS, type SocialLinks as Links } from "~/lib/config";
import { cn } from "~/lib/cn";
import { useRootData } from "~/lib/root-data";

/** Brand glyphs drawn inline (lucide dropped brand icons); 24×24 viewBox. */
const GLYPHS: Record<keyof Links, React.ReactNode> = {
  facebook: (
    <path
      fill="currentColor"
      d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z"
    />
  ),
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none" />
    </g>
  ),
  linkedin: (
    <path
      fill="currentColor"
      d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45Z"
    />
  ),
};

/**
 * SOC-01: Facebook, Instagram and LinkedIn from site settings. Links without a URL are hidden;
 * renders nothing until at least one is set (Q-17).
 */
export function SocialLinks({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const { t } = useTranslation();
  const { config } = useRootData();
  const items = SOCIAL_NETWORKS.filter((n) => config.social[n]);
  if (items.length === 0) return null;
  return (
    <ul className={cn("flex items-center gap-2", className)} aria-label={t("social.label")}>
      {items.map((n) => (
        <li key={n}>
          <a
            href={config.social[n]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("social.link", { network: t(`social.${n}`) })}
            className={cn(
              "flex size-9 items-center justify-center rounded-full transition",
              tone === "light" ? "bg-white/10 text-ink-100 hover:bg-saffron-500 hover:text-ink-900" : "bg-ink-50 text-ink-800 hover:bg-saffron-500 hover:text-ink-900",
            )}
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" focusable="false">
              {GLYPHS[n]}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
