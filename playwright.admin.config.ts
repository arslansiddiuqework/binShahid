import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests for the admin panel (ADMIN-*, PAGE-04 widths). Runs against a running admin app
 * (docker compose: http://localhost:5173, or ADMIN_E2E_BASE_URL). Needs a local test admin:
 * E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD (create one with `pnpm create-admin`; never a real account).
 * Without them the tests are skipped.
 */
export default defineConfig({
  testDir: "tests/e2e-admin",
  fullyParallel: false,
  workers: 1,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: process.env.ADMIN_E2E_BASE_URL ?? "http://localhost:5173", trace: "retain-on-failure", screenshot: "only-on-failure", reducedMotion: "reduce" },
  projects: [
    { name: "admin-mobile-375", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
    { name: "admin-tablet-768", use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 } } },
    { name: "admin-desktop-1280", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
  ],
});
