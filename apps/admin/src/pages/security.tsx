import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import QRCode from "qrcode";
import { Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Alert, Card, PageHeader } from "~/components/ui/card";
import { Field, Input } from "~/components/ui/field";
import { api, ApiError, errorKey } from "~/lib/api";
import { ME_KEY, mustEnrolTotp, useMe } from "~/lib/auth";

/** TOTP 2FA setup and removal for the signed-in admin (SEC-01). */
export function SecurityPage() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (setup) void QRCode.toDataURL(setup.otpauthUri, { margin: 1, width: 200 }).then(setQr);
  }, [setup]);

  const start = useMutation({ mutationFn: () => api<{ secret: string; otpauthUri: string }>("/auth/2fa/setup", { method: "POST" }), onSuccess: setSetup });
  const enable = useMutation({
    mutationFn: () => api<void>("/auth/2fa/enable", { method: "POST", json: { code } }),
    onSuccess: async () => {
      setSetup(null);
      setCode("");
      setNotice(t("security.enabled"));
      await qc.invalidateQueries({ queryKey: ME_KEY });
    },
  });
  const disable = useMutation({
    mutationFn: () => api<void>("/auth/2fa/disable", { method: "POST", json: { code } }),
    onSuccess: async () => {
      setCode("");
      setNotice(t("security.disabled"));
      await qc.invalidateQueries({ queryKey: ME_KEY });
    },
  });
  const failure = enable.error ?? disable.error ?? start.error;
  if (!me) return null;

  return (
    <>
      <PageHeader title={t("security.title")} />
      {mustEnrolTotp(me) && (
        <Alert tone="warning" className="mb-5 max-w-2xl">
          {t("security.required")}
        </Alert>
      )}
      <Card className="max-w-2xl">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          {me.totpEnabled ? <ShieldCheck className="size-5 text-success" aria-hidden="true" /> : <ShieldOff className="size-5 text-saffron-700" aria-hidden="true" />}
          {t("security.twofaTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{me.totpEnabled ? t("security.twofaOn") : t("security.twofaOff")}</p>
        {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}
        {failure && <Alert tone="error" className="mt-4">{failure instanceof ApiError && failure.status === 400 ? failure.message : t(errorKey(failure))}</Alert>}

        {!me.totpEnabled && !setup && (
          <Button className="mt-5" onClick={() => start.mutate()} disabled={start.isPending}>
            {start.isPending && <Loader2 className="animate-spin" aria-hidden="true" />} {t("security.start")}
          </Button>
        )}

        {!me.totpEnabled && setup && (
          <div className="mt-5 grid gap-5 sm:grid-cols-[200px_minmax(0,1fr)]">
            {qr ? <img src={qr} alt={t("security.qrAlt")} className="size-[200px] rounded-xl border border-border" /> : <div className="size-[200px] animate-pulse rounded-xl bg-muted" />}
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                enable.mutate();
              }}
            >
              <p className="text-sm text-muted-foreground">{t("security.scan")}</p>
              <p className="text-xs text-muted-foreground">
                {t("security.manualKey")}: <code className="break-all rounded bg-muted px-1.5 py-0.5 text-foreground">{setup.secret}</code>
              </p>
              <Field id="totp-enable" label={t("security.confirmCode")}>
                <Input id="totp-enable" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
              </Field>
              <Button type="submit" disabled={enable.isPending || code.length !== 6}>
                {t("security.enable")}
              </Button>
            </form>
          </div>
        )}

        {me.totpEnabled && (
          <form
            className="mt-5 flex max-w-sm flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              disable.mutate();
            }}
          >
            <Field id="totp-disable" label={t("security.confirmCode")} hint={t("security.disableHint")}>
              <Input id="totp-disable" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
            <Button type="submit" variant="destructive" disabled={disable.isPending || code.length !== 6}>
              {t("security.disable")}
            </Button>
          </form>
        )}
      </Card>
    </>
  );
}
