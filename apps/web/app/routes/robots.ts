import { getPublicConfig } from "~/lib/config.server";

export async function loader() {
  const { siteUrl, indexable } = await getPublicConfig();
  // Dev and staging must never be indexed (SITE_INDEXABLE is set to true only for the live site).
  const body = indexable
    ? ["User-agent: *", "Allow: /", "Disallow: /rfq", "Disallow: /enquiry-received", "Disallow: /set-country", "Disallow: /account", "", `Sitemap: ${siteUrl}/sitemap.xml`, ""].join("\n")
    : ["User-agent: *", "Disallow: /", ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
