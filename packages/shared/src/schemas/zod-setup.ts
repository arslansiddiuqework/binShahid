import { z } from "zod";

/**
 * Runs before any schema is defined (first import in schemas/index.ts). In browsers, zod 4 would
 * otherwise probe `new Function` for a faster parser when schemas are built, which the website CSP
 * forbids (no eval, T1.19). The API (Node) keeps zod's default fast path.
 */
if ("document" in globalThis) z.config({ jitless: true });
