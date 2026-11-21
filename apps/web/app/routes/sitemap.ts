import { PRODUCTS } from "~/lib/catalogue.server";
import { getPublicConfig } from "~/lib/config.server";
import { LEGAL_PAGES, NAV_ITEMS, PATHS } from "~/lib/site";

/** sitemap.xml (TECH-01). Product URLs come from the catalogue. */
export function loader() {
  const { siteUrl } = getPublicConfig();
  const paths = [
    ...NAV_ITEMS.map((i) => i.to),
    ...PRODUCTS.map((p) => `${PATHS.wholesale}/${p.slug}`),
    ...LEGAL_PAGES.map((p) => `${PATHS.legal}/${p}`),
  ];
  const urls = paths.map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
