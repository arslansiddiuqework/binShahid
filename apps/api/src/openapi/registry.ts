import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { API_VERSION } from "../version.ts";

/**
 * OpenAPI registry (T0.12). Modules register their routes and zod schemas here, so the spec
 * is generated from the same schemas that validate requests.
 */
export const registry = new OpenAPIRegistry();

export function buildOpenApiDocument() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: { title: "BinShahid Trading API", version: API_VERSION, description: "UAE and KSA B2B platform API" },
    servers: [{ url: "/v1" }],
  });
}
