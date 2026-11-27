import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "~/lib/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-500 [&_svg]:size-[1.1em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-saffron-500 text-ink-900 shadow-[0_8px_20px_-8px_rgb(212_162_76/0.7)] hover:bg-saffron-400 hover:-translate-y-0.5 active:translate-y-0",
        navy: "bg-ink-900 text-white hover:bg-ink-800 hover:-translate-y-0.5 active:translate-y-0",
        outline: "border border-ink-200 bg-white text-ink-900 hover:border-ink-300 hover:bg-ink-50",
        ghostLight: "border border-white/20 bg-white/5 text-white backdrop-blur hover:bg-white/10 hover:border-white/40",
        ghost: "text-ink-900 hover:bg-ink-50",
        whatsapp: "bg-[#15803d] text-white hover:bg-[#166534] hover:-translate-y-0.5 active:translate-y-0",
        link: "px-0 text-saffron-700 underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-7 text-base",
        icon: "size-10",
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
