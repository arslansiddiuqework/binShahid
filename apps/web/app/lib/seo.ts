import type { MetaDescriptor } from "react-router";

/** Standard meta tags for a public page (TECH-01). */
export function pageMeta({
  title,
  description,
  path,
  siteUrl,
  noindex,
  jsonLd = [],
}: {
  title: string;
  description?: string;
  path: string;
  siteUrl?: string;
  noindex?: boolean;
  /** Extra schema.org objects (Service, Product …) for this page. */
  jsonLd?: Record<string, unknown>[];
}): MetaDescriptor[] {
  const url = siteUrl ? `${siteUrl}${path}` : path;
  const tags: MetaDescriptor[] = [
    { title },
    { property: "og:title", content: title },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "BinShahid Trading" },
    { name: "twitter:card", content: "summary_large_image" },
    { tagName: "link", rel: "canonical", href: url },
  ];
  if (description) {
    tags.push({ name: "description", content: description }, { property: "og:description", content: description });
  }
  if (noindex) tags.push({ name: "robots", content: "noindex" });
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BinShahid Trading",
    ...(siteUrl ? { url: siteUrl } : {}),
    areaServed: [
      { "@type": "Country", name: "United Arab Emirates" },
      { "@type": "Country", name: "Saudi Arabia" },
    ],
  };
  for (const json of [organization, ...jsonLd]) tags.push({ "script:ld+json": json });
  return tags;
}

export function rootSiteUrl(matches: readonly unknown[]): string {
  const root = matches.find((m) => (m as { id?: string } | undefined)?.id === "root") as
    | { loaderData?: { config?: { siteUrl?: string } } }
    | undefined;
  return root?.loaderData?.config?.siteUrl ?? "";
}
