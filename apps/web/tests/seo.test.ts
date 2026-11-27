import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../app/i18n/en.json";
import { pageMeta, type OgImage, type SiteSeo } from "../app/lib/seo";

const site: SiteSeo = { siteUrl: "https://binshahidnexus.com", indexable: true, social: { facebook: "", instagram: "https://www.instagram.com/example", linkedin: "" } };
const find = (tags: ReturnType<typeof pageMeta>, key: string, value: string) => tags.find((t) => (t as Record<string, unknown>)[key] === value) as Record<string, string> | undefined;

/** Every metaTitle / metaDescription in en.json, with its path. */
function metaStrings(value: unknown, path = ""): { path: string; kind: "title" | "description"; text: string }[] {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([k, v]) => {
      const p = path ? `${path}.${k}` : k;
      if (typeof v === "string" && (k === "metaTitle" || k === "metaDescription")) return [{ path: p, kind: k === "metaTitle" ? ("title" as const) : ("description" as const), text: v }];
      return metaStrings(v, p);
    });
  }
  return [];
}

describe("SEO tags (T1.15, TECH-01)", () => {
  it("adds canonical, Open Graph image, Twitter card and an absolute share image URL", () => {
    const tags = pageMeta({ title: "3PL | BinShahid Nexus", description: "Warehousing in the UAE and KSA.", path: "/3pl", site, image: "threePl" });
    expect(find(tags, "rel", "canonical")?.href).toBe("https://binshahidnexus.com/3pl");
    expect(find(tags, "property", "og:image")?.content).toBe("https://binshahidnexus.com/og/threePl.jpg");
    expect(find(tags, "name", "twitter:card")?.content).toBe("summary_large_image");
    expect(find(tags, "name", "description")?.content).toBe("Warehousing in the UAE and KSA.");
    expect(find(tags, "name", "robots")).toBeUndefined();
  });

  it("marks every page noindex when the site isn't indexable (dev/staging) or the page asks for it", () => {
    expect(find(pageMeta({ title: "x", path: "/", site: { ...site, indexable: false } }), "name", "robots")?.content).toBe("noindex, nofollow");
    expect(find(pageMeta({ title: "x", path: "/rfq", site, noindex: true }), "name", "robots")?.content).toBe("noindex, nofollow");
  });

  it("emits Organization with logo and social profiles, plus a BreadcrumbList", () => {
    const tags = pageMeta({ title: "x", path: "/success-stories/a", site, breadcrumbs: [{ name: "Success Stories", path: "/success-stories" }, { name: "A" }] });
    const ld = tags.map((t) => (t as Record<string, unknown>)["script:ld+json"]).filter(Boolean) as Record<string, unknown>[];
    expect(ld[0]).toMatchObject({ "@type": "Organization", logo: "https://binshahidnexus.com/og/logo.png", sameAs: ["https://www.instagram.com/example"] });
    expect(ld[1]).toMatchObject({
      "@type": "BreadcrumbList",
      itemListElement: [
        { position: 1, name: "Home", item: "https://binshahidnexus.com/" },
        { position: 2, name: "Success Stories", item: "https://binshahidnexus.com/success-stories" },
        { position: 3, name: "A" },
      ],
    });
  });

  it("has a generated share image for every OgImage key", () => {
    const keys: OgImage[] = ["default", "wholesale", "about", "contact", "stories", "amazonFba", "noonFbn", "china", "threePl", "va", "amazonPl", "noonPl"];
    for (const k of keys) expect(existsSync(join(__dirname, "../public/og", `${k}.jpg`)), k).toBe(true);
    expect(existsSync(join(__dirname, "../public/og/logo.png"))).toBe(true);
  });

  it("keeps meta titles ≤ 70 and descriptions 50–160 characters", () => {
    const bad = metaStrings(en).filter((m) => (m.kind === "title" ? m.text.length > 70 : m.text.length < 50 || m.text.length > 160)).map((m) => `${m.path} (${m.text.length})`);
    expect(bad).toEqual([]);
  });
});
