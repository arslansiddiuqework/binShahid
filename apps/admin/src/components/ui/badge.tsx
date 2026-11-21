import type { ReactNode } from "react";
import { cn } from "~/lib/cn";

const TONES = {
  neutral: "bg-muted text-foreground",
  success: "bg-teal-50 text-teal-700",
  warning: "bg-accent text-accent-foreground",
  muted: "bg-ink-50 text-muted-foreground",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[tone])}>{children}</span>;
}
