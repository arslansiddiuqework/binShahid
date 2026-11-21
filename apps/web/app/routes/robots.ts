import { getPublicConfig } from "~/lib/config.server";

export function loader() {
  const { siteUrl } = getPublicConfig();
  const body = ["User-agent: *", "Allow: /", "Disallow: /rfq", "Disallow: /enquiry-received", "Disallow: /set-country", "", `Sitemap: ${siteUrl}/sitemap.xml`, ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
