import { Box, Coffee, CookingPot, Home, PenLine, Plug, Sofa, Sparkles, ToyBrick } from "lucide-react";
import type { CategoryIcon } from "~/lib/catalogue";
import { cn } from "~/lib/cn";

export const CATEGORY_ICONS = { home: Home, sparkles: Sparkles, plug: Plug, box: Box, coffee: Coffee, pen: PenLine, sofa: Sofa, toy: ToyBrick, kitchen: CookingPot } as const;
const TINTS: Record<CategoryIcon, string> = {
  home: "from-saffron-100 to-sand-100",
  sparkles: "from-teal-50 to-sand-100",
  plug: "from-ink-100 to-sand-100",
  box: "from-sand-200 to-sand-50",
  coffee: "from-saffron-200/60 to-sand-100",
  pen: "from-ink-50 to-saffron-50",
  sofa: "from-sand-200 to-saffron-50",
  toy: "from-saffron-100 to-teal-50",
  kitchen: "from-teal-50 to-sand-200",
};

/** Placeholder product visual until real images are uploaded (alt text still required). */
export function ProductImage({ icon, alt, className, large }: { icon: CategoryIcon; alt: string; className?: string; large?: boolean }) {
  const Icon = CATEGORY_ICONS[icon];
  return (
    <div role="img" aria-label={alt} className={cn("relative flex items-center justify-center overflow-hidden bg-gradient-to-br", TINTS[icon], className)}>
      <div className="pattern-dots absolute inset-0" aria-hidden="true" />
      <div className={cn("relative flex items-center justify-center rounded-card bg-white/80 text-ink-800 shadow-card backdrop-blur", large ? "size-36" : "size-20")}>
        <Icon className={large ? "size-16" : "size-9"} strokeWidth={1.4} aria-hidden="true" />
      </div>
    </div>
  );
}
