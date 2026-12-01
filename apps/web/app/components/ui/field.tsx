import type { ComponentProps, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/cn";

/** Brand guide inputs: white fill, 1 px #7B8794 border, 8 px radius, 44 px high, 2 px teal focus outline. */
const control =
  "w-full rounded-lg border border-input-border bg-white px-3.5 text-base text-body transition placeholder:text-muted-foreground hover:border-ink-700 focus:outline-2 focus:outline-offset-0 focus:outline-teal-700 aria-[invalid=true]:border-red-600 aria-[invalid=true]:outline-red-600";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-28 py-3", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        control,
        "h-11 appearance-none bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2216%22%20height=%2216%22%20fill=%22none%22%20stroke=%22%235b6576%22%20stroke-width=%222%22%3E%3Cpath%20d=%22m4%206%204%204%204-4%22/%3E%3C/svg%3E')] bg-[length:16px] bg-[position:right_0.9rem_center] bg-no-repeat pe-10 rtl:bg-[position:left_0.9rem_center]",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

interface FieldProps {
  id: string;
  label: ReactNode;
  error?: string | undefined;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

/** Label + control + hint + translated error message. `error` is an i18n key. */
export function Field({ id, label, error, hint, optional, className, children }: FieldProps) {
  const { t } = useTranslation();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink-900">
        {label}
        {optional && <span className="ms-1 font-normal text-muted-foreground">({t("common.optional")})</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-red-600">
          {t(error)}
        </p>
      )}
    </div>
  );
}

interface ChoiceProps extends Omit<ComponentProps<"input">, "type"> {
  type: "checkbox" | "radio";
  label: ReactNode;
  description?: ReactNode;
  card?: boolean;
}

/** Checkbox or radio with label; `card` renders a selectable tile. */
export function Choice({ type, label, description, card, className, id, ...props }: ChoiceProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "group flex cursor-pointer items-start gap-3 text-sm text-ink-900",
        card &&
          "rounded-xl border border-sand-300 bg-white p-3.5 transition hover:border-ink-300 has-[:checked]:border-saffron-500 has-[:checked]:bg-saffron-50 has-[:checked]:ring-2 has-[:checked]:ring-saffron-200",
        className,
      )}
    >
      <input
        id={id}
        type={type}
        className={cn(
          "mt-0.5 size-4.5 shrink-0 cursor-pointer accent-ink-900",
          type === "radio" ? "rounded-full" : "rounded",
        )}
        {...props}
      />
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        {description && <span className="text-xs font-normal text-muted-foreground">{description}</span>}
      </span>
    </label>
  );
}

export function Fieldset({
  legend,
  error,
  children,
  className,
}: {
  legend: ReactNode;
  error?: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <fieldset className={cn("flex flex-col gap-2.5", className)}>
      <legend className="mb-1 text-sm font-medium text-ink-900">{legend}</legend>
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {t(error)}
        </p>
      )}
    </fieldset>
  );
}
