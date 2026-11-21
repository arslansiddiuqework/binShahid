import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ["tests/**/*.test.ts", "app/**/*.test.{ts,tsx}"], environment: "node" },
});
