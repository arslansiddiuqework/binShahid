import { z } from "zod";
import type { GoogleAuthProvider } from "./types.ts";

const claimsSchema = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  exp: z.number(),
  nonce: z.string(),
  sub: z.string().min(1).max(255),
  email: z.email(),
  email_verified: z.boolean().default(false),
  name: z.string().optional(),
  given_name: z.string().optional(),
  family_name: z.string().optional(),
});

/**
 * Reads an ID token's claims. It came straight from Google's token endpoint over TLS, so OpenID Connect
 * Core §3.1.3.7 lets TLS stand in for the signature check; issuer, audience, expiry and nonce are checked.
 */
export function readIdToken(idToken: string, expected: { clientId: string; nonce: string }, now = Date.now()) {
  const payload = idToken.split(".")[1] ?? "";
  const c = claimsSchema.parse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
  if (c.aud !== expected.clientId || c.nonce !== expected.nonce || c.exp * 1000 < now) throw new Error("Google ID token rejected");
  return { sub: c.sub, email: c.email.toLowerCase(), emailVerified: c.email_verified, firstName: c.given_name ?? c.name ?? "", lastName: c.family_name ?? "" };
}

/** Google OAuth 2.0 authorization code flow with PKCE. Uses fetch, no SDK dependency. */
export function createGoogleAuthProvider({ clientId, clientSecret }: { clientId: string; clientSecret: string }): GoogleAuthProvider {
  return {
    authUrl({ state, nonce, codeChallenge, redirectUri }) {
      const qs = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "openid email profile", state, nonce, code_challenge: codeChallenge, code_challenge_method: "S256", prompt: "select_account" });
      return `https://accounts.google.com/o/oauth2/v2/auth?${qs}`;
    },
    async exchange({ code, codeVerifier, nonce, redirectUri }) {
      const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code, code_verifier: codeVerifier, grant_type: "authorization_code", redirect_uri: redirectUri }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Google token endpoint responded ${res.status}`);
      const { id_token } = z.object({ id_token: z.string() }).parse(await res.json());
      return readIdToken(id_token, { clientId, nonce });
    },
  };
}
