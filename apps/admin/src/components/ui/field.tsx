import type { ComponentProps, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/cn";

const control =
  "w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground transition focus:border-ring focus:outline-none focus:ring-4 focus:ring-saffron-200/60 disabled:bg-muted disabled:text-muted-foreground aria-[invalid=true]:border-destructive";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-20 py-2", className)} {...props} />;
}

/** Label + control + hint + error (error is an i18n key or a plain message). */
export function Field({ id, label, hint, error, children, className }: { id: string; label: ReactNode; hint?: ReactNode; error?: string | undefined; children: ReactNode; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {t(error, { defaultValue: error })}
        </p>
      )}
    </div>
  );
}

/** Accessible on/off switch (a styled checkbox with role="switch"). */
export function Toggle({ id, label, help, disabled, ...props }: Omit<ComponentProps<"input">, "type"> & { id: string; label: ReactNode; help?: ReactNode }) {
  return (
    <label htmlFor={id} className={cn("flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-4", disabled ? "opacity-70" : "cursor-pointer hover:bg-accent/40")}>
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-foreground">{label}</span>
        {help && <span className="text-xs text-muted-foreground">{help}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input id={id} type="checkbox" role="switch" disabled={disabled} className="peer sr-only" {...props} />
        <span className="h-6 w-11 rounded-full bg-input transition peer-checked:bg-success peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
        <span className="absolute start-0.5 top-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
      </span>
    </label>
  );
}
