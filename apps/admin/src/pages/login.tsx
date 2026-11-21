import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Loader2, LockKeyhole } from "lucide-react";
import type { z } from "zod";
import { adminLoginSchema } from "@binshahid/shared/schemas";
import { Button } from "~/components/ui/button";
import { Alert } from "~/components/ui/card";
import { Field, Input } from "~/components/ui/field";
import { ApiError, errorKey } from "~/lib/api";
import { useLogin, useMe } from "~/lib/auth";

type LoginForm = z.input<typeof adminLoginSchema>;

/** Admin sign-in with optional TOTP step (T0.05 login screen, SEC-01). */
export function LoginPage() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const [needTotp, setNeedTotp] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<LoginForm, unknown, z.output<typeof adminLoginSchema>>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  if (me) return <Navigate to="/" replace />;
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-secondary px-4">
      <div className="pattern-stars absolute inset-0" aria-hidden="true" />
      <div className="relative w-full max-w-md rounded-[1.75rem] bg-card p-6 shadow-lift sm:p-8">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="size-10" />
          <div>
            <p className="font-display font-extrabold">{t("app.title")}</p>
            <p className="text-xs text-muted-foreground">{t("app.subtitle")}</p>
          </div>
        </div>
        <h1 className="mt-6 text-xl font-extrabold">{t("auth.signInTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("auth.signInBody")}</p>

        <form
          noValidate
          className="mt-6 flex flex-col gap-4"
          onSubmit={handleSubmit((values) => {
            setMessage(null);
            login.mutate(values, {
              onSuccess: () => navigate(from, { replace: true }),
              onError: (err) => {
                if (err instanceof ApiError && err.code === "totp_required") {
                  setNeedTotp(true);
                  return;
                }
                setMessage(err instanceof ApiError && err.status !== 403 && err.status !== 0 ? err.message : t(errorKey(err)));
              },
            });
          })}
        >
          {message && <Alert tone="error">{message}</Alert>}
          <Field id="email" label={t("auth.email")} error={formState.errors.email?.message}>
            <Input id="email" type="email" autoComplete="username" autoFocus {...register("email")} aria-invalid={!!formState.errors.email} />
          </Field>
          <Field id="password" label={t("auth.password")} error={formState.errors.password?.message}>
            <Input id="password" type="password" autoComplete="current-password" {...register("password")} aria-invalid={!!formState.errors.password} />
          </Field>
          {needTotp && (
            <Field id="totp" label={t("auth.totp")} hint={t("auth.totpHint")} error={formState.errors.totp?.message}>
              <Input id="totp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus {...register("totp")} />
            </Field>
          )}
          <Button type="submit" disabled={login.isPending} className="mt-2">
            {login.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
            {login.isPending ? t("auth.signingIn") : t("auth.signIn")}
          </Button>
        </form>
      </div>
    </main>
  );
}
