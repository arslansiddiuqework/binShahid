import { cn } from "~/lib/cn";

/**
 * Renders CMS rich text. The API sanitises HTML against an allow-list when it is saved
 * (apps/api/src/lib/sanitize.ts), so only p/h2-h4/lists/links/emphasis reach the page.
 */
export function RichText({ html, className }: { html: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 leading-relaxed text-body [&_a]:font-semibold [&_a]:text-saffron-700 [&_a]:underline [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:text-xl [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:ps-6 [&_ul]:list-disc [&_ul]:ps-6 [&_li]:mt-1 [&_blockquote]:border-s-4 [&_blockquote]:border-saffron-300 [&_blockquote]:ps-4",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
