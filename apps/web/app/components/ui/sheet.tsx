import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "~/lib/cn";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  closeLabel: string;
  side?: "end" | "center";
  children: ReactNode;
  className?: string;
  hideTitle?: boolean;
}

/** Accessible modal (Radix Dialog): focus trap, Escape to close, labelled. */
export function Sheet({
  open,
  onOpenChange,
  title,
  closeLabel,
  side = "end",
  children,
  className,
  hideTitle,
}: SheetProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink-950/60 backdrop-blur-sm data-[state=open]:animate-[fade-up_0.2s_ease-out]" />
        <D.Content
          aria-describedby={undefined}
          className={cn(
            "fixed z-50 flex flex-col bg-white shadow-lift focus:outline-none",
            side === "end" &&
              "inset-y-0 end-0 w-[min(24rem,100vw)] data-[state=open]:animate-[fade-up_0.25s_ease-out]",
            side === "center" &&
              "start-1/2 top-1/2 max-h-[90vh] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-card rtl:translate-x-1/2",
            className,
          )}
        >
          <div className={cn("flex items-center justify-between gap-4 px-5 pt-5", hideTitle && "absolute end-0 top-0")}>
            <D.Title className={cn("font-display text-lg font-bold text-ink-900", hideTitle && "sr-only")}>
              {title}
            </D.Title>
            <D.Close
              className="inline-flex size-10 items-center justify-center rounded-full text-ink-900 hover:bg-ink-50"
              aria-label={closeLabel}
            >
              <X className="size-5" aria-hidden="true" />
            </D.Close>
          </div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
