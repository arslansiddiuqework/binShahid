import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "~/lib/cn";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-card sm:p-6", className)}>{children}</section>;
}

export function PageHeader({ title, intro, actions }: { title: string; intro?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {intro && <p className="mt-1 text-sm text-muted-foreground">{intro}</p>}
      </div>
      {actions}
    </div>
  );
}

const TONES = {
  info: { cls: "border-ink-100 bg-ink-50 text-ink-800", Icon: Info },
  warning: { cls: "border-saffron-200 bg-accent text-accent-foreground", Icon: AlertTriangle },
  success: { cls: "border-teal-50 bg-teal-50 text-teal-700", Icon: CheckCircle2 },
  error: { cls: "border-red-200 bg-red-50 text-red-700", Icon: AlertTriangle },
} as const;

export function Alert({ tone = "info", children, className }: { tone?: keyof typeof TONES; children: ReactNode; className?: string }) {
  const { cls, Icon } = TONES[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm", cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
