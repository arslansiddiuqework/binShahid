import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "~/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold [&_svg]:size-3.5",
  {
    variants: {
      tone: {
        neutral: "bg-sand-100 text-ink-800",
        navy: "bg-ink-900 text-white",
        saffron: "bg-saffron-100 text-saffron-700",
        teal: "bg-teal-50 text-teal-700",
        tealSolid: "bg-teal-700 text-white",
        amber: "bg-amber-50 text-amber-800",
        muted: "bg-ink-50 text-muted-foreground",
        red: "bg-red-50 text-red-700",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
