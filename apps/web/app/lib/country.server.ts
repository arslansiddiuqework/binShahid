import { createCookie } from "react-router";
import { COUNTRIES, type Country } from "@binshahid/shared/enums";

/** Selected market (CTRY-02). Not sensitive; readable on the server for SSR filtering. */
export const countryCookie = createCookie("country", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 365,
});

export function parseCountry(value: unknown): Country | null {
  return typeof value === "string" && (COUNTRIES as readonly string[]).includes(value)
    ? (value as Country)
    : null;
}

export async function getCountry(request: Request): Promise<Country | null> {
  const value: unknown = await countryCookie.parse(request.headers.get("Cookie"));
  return parseCountry(value);
}
