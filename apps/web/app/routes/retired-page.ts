import { redirect } from "react-router";
import { PATHS } from "~/lib/site";

/** Pages removed in ADR-016. Old links and search results land somewhere useful instead of a 404. */
const TARGETS: Record<string, string> = {
  "/amazon-fba": PATHS.wholesale,
  "/noon-fbn": PATHS.wholesale,
  "/amazon-private-label": PATHS.contact,
  "/noon-private-label-brand-support": PATHS.contact,
};

export function loader({ request }: { request: Request }) {
  const pathname = new URL(request.url).pathname.replace(/\.data$/, "").replace(/\/$/, "");
  return redirect(TARGETS[pathname] ?? PATHS.home, 301);
}
