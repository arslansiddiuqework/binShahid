import sanitizeHtml from "sanitize-html";

/**
 * Rich text allow-list for CMS content (TECH-03). Anything else — scripts, styles, event handlers,
 * iframes, images with remote sources — is removed before saving. Links get rel="noopener noreferrer".
 */
export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "h2", "h3", "h4", "strong", "em", "u", "s", "ul", "ol", "li", "blockquote", "a", "hr"],
    allowedAttributes: { a: ["href", "title", "target", "rel"] },
    allowedSchemes: ["https", "http", "mailto", "tel"],
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }, true) },
  });
}
