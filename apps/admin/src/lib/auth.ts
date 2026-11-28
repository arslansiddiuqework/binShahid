import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { TOTP_REQUIRED_ROLES, type AdminRole } from "@binshahid/shared/enums";
import { api, ApiError, setCsrfToken } from "./api";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  roles: AdminRole[];
  status: "active" | "disabled";
  totpEnabled: boolean;
  /** Set by the API: 2FA must be set up before anything else (off in local dev when ADMIN_2FA_REQUIRED=false). */
  mustEnrolTotp?: boolean;
  lastLoginAt?: string;
}

export const ME_KEY = ["auth", "me"] as const;

/** Current admin, or null when signed out. */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return (await api<{ admin: AdminUser }>("/auth/me")).admin;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: 60_000,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string; totp?: string }) =>
      api<{ admin: AdminUser; csrfToken: string }>("/auth/login", { method: "POST", json: input }),
    onSuccess: (data) => {
      setCsrfToken(data.csrfToken);
      qc.setQueryData(ME_KEY, data.admin);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/auth/logout", { method: "POST" }),
    onSettled: () => {
      setCsrfToken(null);
      qc.clear();
      qc.setQueryData(ME_KEY, null);
    },
  });
}

/** super_admin passes every check. */
export function hasRole(user: AdminUser | null | undefined, roles: readonly AdminRole[]): boolean {
  if (!user) return false;
  if (user.roles.includes("super_admin")) return true;
  return roles.length === 0 ? false : roles.some((r) => user.roles.includes(r));
}

/** super_admin and accounts must set up 2FA before using anything else. The API decides (see requireAdmin). */
export function mustEnrolTotp(user: AdminUser | null | undefined): boolean {
  if (!user) return false;
  return user.mustEnrolTotp ?? (!user.totpEnabled && user.roles.some((r) => TOTP_REQUIRED_ROLES.includes(r)));
}
