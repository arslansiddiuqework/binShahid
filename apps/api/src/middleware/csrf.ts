import { csrfSync } from "csrf-sync";

/**
 * Synchronizer-token CSRF (ADR-010): the token lives in the session and must be sent in the
 * `x-csrf-token` header on every state-changing admin request. GET/HEAD/OPTIONS are exempt.
 */
export const CSRF_HEADER = "x-csrf-token";

export const { csrfSynchronisedProtection: csrfProtection, generateToken: generateCsrfToken } = csrfSync({
  getTokenFromRequest: (req) => {
    const value = req.headers[CSRF_HEADER];
    return typeof value === "string" ? value : undefined;
  },
});
