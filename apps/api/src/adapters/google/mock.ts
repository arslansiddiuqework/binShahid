import type { GoogleAuthProvider, GoogleProfile } from "./types.ts";

/** Tests set `profile`; the code "bad" fails like a refused exchange. */
export function createMockGoogleProvider(): GoogleAuthProvider & { profile: GoogleProfile } {
  return {
    profile: { sub: "google-1", email: "buyer@gmail.com", emailVerified: true, firstName: "Test", lastName: "Buyer" },
    authUrl: ({ state, redirectUri }) => `https://accounts.google.test/auth?${new URLSearchParams({ state, redirect_uri: redirectUri })}`,
    async exchange({ code }) {
      if (code === "bad") throw new Error("exchange refused");
      return this.profile;
    },
  };
}
