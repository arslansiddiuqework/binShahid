import { defineConfig } from "tsup";

/** Bundles the API (and the workspace `@binshahid/shared` source) into dist/. */
export default defineConfig({
  entry: ["src/server.ts", "src/worker.ts", "src/seed/create-admin.ts"],
  format: ["esm"],
  platform: "node",
  target: "node26",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  noExternal: ["@binshahid/shared"],
});
