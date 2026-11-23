import { defineConfig } from "vitest/config";

// The eval calls the real Claude API with the key from the project's .env (never printed).
try {
  process.loadEnvFile("../../.env");
} catch {
  /* no .env: the suite skips with a message */
}

/** AI assistant evals (T1.13): `pnpm ai:eval`. Real Claude API + Testcontainers MongoDB. */
export default defineConfig({
  test: {
    include: ["tests/ai-evals/**/*.eval.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/containers.global.ts"],
    testTimeout: 180_000,
    hookTimeout: 180_000,
    fileParallelism: false,
  },
});
