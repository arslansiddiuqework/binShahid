import { useState } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Loader2, LogOut, Menu, X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { hasRole, mustEnrolTotp, useLogout, useMe } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { NAV } from "~/lib/nav";

/** Signed-in layout: sidebar filtered by role, top bar with the current admin (T0.14). */
export function AppShell() {
  const { t } = useTranslation();
  const { data: me, isLoading } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("common.loading")} />
      </div>
    );
  }
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  const enrolling = mustEnrolTotp(me);
  if (enrolling && location.pathname !== "/security") return <Navigate to="/security" replace />;

  const items = enrolling ? NAV.filter((i) => i.to === "/security") : NAV.filter((i) => i.roles.length === 0 || hasRole(me, i.roles));

  const nav = (
    <nav aria-label={t("nav.main")} className="flex flex-1 flex-col gap-1">
      {items.map(({ to, key, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition", isActive ? "bg-saffron-500 text-ink-900" : "text-ink-200 hover:bg-white/10 hover:text-white")
          }
        >
          <Icon className="size-4.5" aria-hidden="true" />
          {t(`nav.${key}`)}
        </NavLink>
      ))}
      <p className="mt-auto rounded-xl bg-white/5 p-3 text-xs leading-relaxed text-ink-300">{t("nav.comingSoon")}</p>
    </nav>
  );

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="relative hidden flex-col gap-6 overflow-hidden bg-secondary p-4 lg:flex">
        <div className="pattern-stars absolute inset-0 opacity-60" aria-hidden="true" />
        <Brand />
        <div className="relative flex flex-1 flex-col">{nav}</div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t("nav.main")}>
          <button type="button" className="absolute inset-0 bg-ink-950/60" aria-label={t("nav.closeMenu")} onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-72 flex-col gap-6 bg-secondary p-4">
            <div className="flex items-center justify-between">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-ink-200 hover:bg-white/10" aria-label={t("nav.closeMenu")}>
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {nav}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-card/90 px-4 py-3 backdrop-blur lg:px-8">
          <button type="button" onClick={() => setOpen(true)} className="rounded-xl p-2 hover:bg-muted lg:hidden" aria-label={t("nav.openMenu")}>
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <div className="ms-auto flex items-center gap-3">
            <div className="hidden text-end sm:block">
              <p className="text-sm font-semibold text-foreground">{me.name}</p>
              <p className="text-xs text-muted-foreground">{me.roles.map((r) => t(`roles.${r}`)).join(", ")}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={logout.isPending}
              onClick={() => logout.mutate(undefined, { onSettled: () => navigate("/login", { replace: true }) })}
            >
              <LogOut aria-hidden="true" /> {t("auth.signOut")}
            </Button>
          </div>
        </header>
        <main id="main" className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Brand() {
  const { t } = useTranslation();
  return (
    <div className="relative flex flex-col gap-1.5">
      {/* Reversed client logo on the navy sidebar (brand guide); never below 140 px wide. */}
      <img src="/brand/logo-reversed.svg" alt={t("app.logoAlt")} width={144} height={38} style={{ minWidth: 140 }} />
      <p className="text-[11px] text-ink-300">{t("app.subtitle")}</p>
    </div>
  );
}
