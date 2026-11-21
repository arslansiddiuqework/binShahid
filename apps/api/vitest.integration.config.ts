import { defineConfig } from "vitest/config";

/**
 * Integration tests against real MongoDB (replica set) and Redis started by Testcontainers.
 * Needs a running Docker daemon. Run with `pnpm test:integration` (also runs in CI).
 */
export default defineConfig({
  test: {
    include: ["src/**/*.int.test.ts", "tests/**/*.int.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/containers.global.ts"],
    testTimeout: 60_000,
    hookTimeout: 180_000,
    fileParallelism: false,
  },
});
