import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "~/lib/cn";

/**
 * Brand guide buttons: primary = gold fill + navy text (one per screen area); secondary = teal outline +
 * teal text, or light-teal border + white text on navy. At least 44 px high, 8 px radius, 15 px bold.
 */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[15px] font-bold leading-tight transition-colors duration-200 disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 [&_svg]:size-[1.1em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-saffron-500 text-ink-900 hover:bg-saffron-400",
        navy: "bg-ink-900 text-white hover:bg-ink-800",
        outline: "border-2 border-teal-700 bg-white text-teal-700 hover:bg-teal-50",
        ghostLight: "border-2 border-teal-300 bg-transparent text-white hover:bg-white/10 focus-visible:outline-teal-300",
        ghost: "text-ink-900 hover:bg-sand-100",
        whatsapp: "bg-teal-700 text-white hover:bg-teal-800",
        link: "px-0 text-teal-700 underline-offset-4 hover:underline",
      },
      size: {
        sm: "min-h-11 px-4",
        md: "min-h-11 px-5",
        lg: "min-h-12 px-7",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
