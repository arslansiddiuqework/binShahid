import { redirect } from "react-router";
import type { Route } from "./+types/set-country";
import { countryCookie, parseCountry } from "~/lib/country.server";

/** Saves the selected market (CTRY-02) and returns to a same-site path. */
export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const country = parseCountry(form.get("country"));
  const target = String(form.get("redirectTo") ?? "/");
  // Only allow same-site relative paths (no open redirects).
  const safe = target.startsWith("/") && !target.startsWith("//") ? target : "/";
  if (!country) return redirect(safe);
  return redirect(safe, { headers: { "Set-Cookie": await countryCookie.serialize(country) } });
}

export function loader() {
  return redirect("/");
}
