export interface GoogleProfile {
  /** Google's permanent account id. */
  sub: string;
  email: string;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
}

/** "Continue with Google" (CUST-03). */
export interface GoogleAuthProvider {
  authUrl(p: { state: string; nonce: string; codeChallenge: string; redirectUri: string }): string;
  exchange(p: { code: string; codeVerifier: string; nonce: string; redirectUri: string }): Promise<GoogleProfile>;
}
