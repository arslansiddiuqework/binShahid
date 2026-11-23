import { defineConfig } from "vitest/config";

/** Unit + Supertest tests that need no Docker. Part of `pnpm check`. */
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    exclude: ["**/*.int.test.ts", "**/*.eval.test.ts", "**/node_modules/**"],
    environment: "node",
  },
});
