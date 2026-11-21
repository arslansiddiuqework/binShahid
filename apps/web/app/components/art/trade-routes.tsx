import { useTranslation } from "react-i18next";
import { Boxes, PackageCheck, Plane, Ship, Store } from "lucide-react";

/** Hero illustration: stylised trade routes from China to the UAE and KSA. */
export function TradeRoutesArt() {
  const { t } = useTranslation();
  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-xl">
      <div className="absolute inset-0 rounded-[2rem] border border-white/10 bg-gradient-to-br from-ink-800/80 to-ink-950/80 shadow-2xl backdrop-blur" />
      <svg viewBox="0 0 500 400" className="absolute inset-0 size-full" role="img" aria-label={t("home.heroArtAlt")}>
        <defs>
          <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="#a9b8d0" fillOpacity="0.18" />
          </pattern>
          <linearGradient id="arc" x1="0" x2="1">
            <stop offset="0" stopColor="#d4a24c" stopOpacity="0.2" />
            <stop offset="1" stopColor="#e0b66c" />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#d4a24c" stopOpacity="0.55" />
            <stop offset="1" stopColor="#d4a24c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="16" y="16" width="468" height="368" rx="26" fill="url(#dots)" />
        {/* abstract land masses */}
        <path d="M300 70c40-12 110-6 150 24 18 14 14 46-6 58-30 18-70 10-100 22-28 11-60 4-74-18-18-28 2-76 30-86z" fill="#2f5c97" fillOpacity="0.28" />
        <path d="M60 200c30-26 86-34 120-14 24 14 22 52 4 74-22 26-64 52-100 40-34-12-52-70-24-100z" fill="#2f5c97" fillOpacity="0.28" />
        {/* routes */}
        <path id="r1" d="M380 110 C 300 90, 200 140, 150 228" fill="none" stroke="url(#arc)" strokeWidth="2.5" strokeDasharray="6 8">
          <animate attributeName="stroke-dashoffset" from="0" to="-56" dur="3s" repeatCount="indefinite" />
        </path>
        <path d="M380 110 C 330 170, 260 250, 118 286" fill="none" stroke="url(#arc)" strokeWidth="2.5" strokeDasharray="6 8">
          <animate attributeName="stroke-dashoffset" from="0" to="-56" dur="3.6s" repeatCount="indefinite" />
        </path>
        {/* nodes */}
        {[
          { x: 380, y: 110, label: t("home.chinaLabel") },
          { x: 150, y: 228, label: t("country.AE") },
          { x: 118, y: 286, label: t("country.SA") },
        ].map((n) => (
          <g key={n.label}>
            <circle cx={n.x} cy={n.y} r="28" fill="url(#glow)" />
            <circle cx={n.x} cy={n.y} r="7" fill="#d4a24c" stroke="#0b1f3a" strokeWidth="3" />
            <rect x={n.x - 30} y={n.y + 14} width="60" height="22" rx="11" fill="#0b1f3a" stroke="#d4a24c" strokeOpacity="0.5" />
            <text x={n.x} y={n.y + 29} textAnchor="middle" fontSize="11" fontWeight="700" fill="#faf7f2" fontFamily="Plus Jakarta Sans Variable, sans-serif">
              {n.label}
            </text>
          </g>
        ))}
      </svg>
      {/* floating cards */}
      <div className="absolute -start-3 top-8 flex items-center gap-2 rounded-2xl border border-white/10 bg-white px-3 py-2 shadow-lift sm:-start-6">
        <span className="flex size-8 items-center justify-center rounded-xl bg-saffron-100 text-saffron-700">
          <Ship className="size-4" aria-hidden="true" />
        </span>
        <span className="text-xs font-semibold text-ink-900">{t("forms.options.shipping.sea")}</span>
      </div>
      <div className="absolute end-4 top-[46%] flex items-center gap-2 rounded-2xl border border-white/10 bg-white px-3 py-2 shadow-lift sm:-end-4">
        <span className="flex size-8 items-center justify-center rounded-xl bg-ink-50 text-ink-700">
          <Plane className="size-4" aria-hidden="true" />
        </span>
        <span className="text-xs font-semibold text-ink-900">{t("forms.options.shipping.air")}</span>
      </div>
      <div className="absolute inset-x-4 bottom-4 grid grid-cols-3 gap-2 sm:inset-x-6 sm:bottom-6">
        {[
          { icon: Boxes, key: "wholesale" },
          { icon: PackageCheck, key: "amazon_fba" },
          { icon: Store, key: "noon_fbn" },
        ].map(({ icon: Icon, key }) => (
          <div key={key} className="flex flex-col items-start gap-1.5 rounded-2xl border border-white/10 bg-white/10 p-2.5 backdrop-blur-md sm:flex-row sm:items-center">
            <Icon className="size-4 text-saffron-400" aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-tight text-white sm:text-xs">{t(`rfq.supplyModels.${key}`)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
