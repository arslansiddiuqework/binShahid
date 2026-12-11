import { describe, expect, it } from "vitest";
import { readIdToken } from "./google.ts";

const expected = { clientId: "client", nonce: "n1" };
const claims = { iss: "https://accounts.google.com", aud: "client", exp: Date.now() / 1000 + 60, nonce: "n1", sub: "1", email: "A@Gmail.com", email_verified: true, given_name: "A" };
const token = (over: object = {}) => `h.${Buffer.from(JSON.stringify({ ...claims, ...over })).toString("base64url")}.s`;

describe("Google ID token", () => {
  it("accepts a valid token", () => expect(readIdToken(token(), expected)).toMatchObject({ sub: "1", email: "a@gmail.com", emailVerified: true }));
  it.each([{ iss: "https://evil.example" }, { aud: "other" }, { nonce: "n2" }, { exp: 1 }])("rejects %o", (over) => expect(() => readIdToken(token(over), expected)).toThrow());
  it("treats a missing email_verified as unverified", () => expect(readIdToken(token({ email_verified: undefined }), expected).emailVerified).toBe(false));
});
