import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Admin panel walk-through at 375/768/1280: sign-in, every screen a super admin can open,
 * the mobile menu, accessibility (axe WCAG A/AA, serious+critical fail) and no console errors.
 */
const EMAIL = process.env.E2E_ADMIN_EMAIL;
const PASSWORD = process.env.E2E_ADMIN_PASSWORD;
test.skip(!EMAIL || !PASSWORD, "E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD not set");

const SCREENS = ["/", "/rfqs", "/enquiries", "/leads", "/products", "/chats", "/content", "/faqs", "/success-stories", "/settings", "/media", "/admins", "/audit", "/security"];

let page: Page;
const consoleErrors: string[] = [];
// The login endpoint is rate limited, so sign in once per run and share the session cookie.
const AUTH_FILE = "test-results/.admin-auth.json";

async function signIn(browser: Browser, baseURL: string | undefined, viewport: { width: number; height: number } | null) {
  const { existsSync } = await import("node:fs");
  const opts = { baseURL, viewport: viewport ?? undefined, reducedMotion: "reduce" as const };
  const context = await browser.newContext(existsSync(AUTH_FILE) ? { ...opts, storageState: AUTH_FILE } : opts);
  const p = await context.newPage();
  p.on("console", (m) => m.type() === "error" && consoleErrors.push(`${p.url()}: ${m.text()}`));
  p.on("pageerror", (e) => consoleErrors.push(`${p.url()}: ${e.message}`));
  await p.goto("/");
  if (/\/login/.test(p.url())) {
    await p.getByLabel("Email").fill(EMAIL!);
    await p.getByLabel("Password").fill(PASSWORD!);
    await p.getByRole("button", { name: "Sign in" }).click();
    await expect(p).not.toHaveURL(/\/login/);
    await context.storageState({ path: AUTH_FILE });
  }
  return p;
}

async function noHorizontalScroll(p: Page) {
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(1);
}

async function axe(p: Page) {
  const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
}

test.describe.configure({ mode: "serial" });

test("login page renders, rejects a wrong password and is accessible", async ({ page: p }, info) => {
  await p.goto("/login");
  await expect(p.getByRole("heading", { level: 1 })).toBeVisible();
  await noHorizontalScroll(p);
  await axe(p);
  // One failed attempt per run is enough (the login endpoint is rate limited).
  if (info.project.name !== "admin-desktop-1280") return;
  await p.getByLabel("Email").fill(EMAIL!);
  await p.getByLabel("Password").fill("definitely-not-the-password");
  await p.getByRole("button", { name: "Sign in" }).click();
  await expect(p.getByRole("alert").first()).toBeVisible();
  await expect(p).toHaveURL(/\/login/);
});

test("signed-out visitors are sent to the login page", async ({ page: p }) => {
  await p.goto("/products");
  await expect(p).toHaveURL(/\/login/);
});

test.describe("signed in", () => {
  test.beforeAll(async ({ browser, baseURL, viewport }) => {
    page = await signIn(browser, baseURL, viewport);
  });
  test.afterAll(async () => {
    await page?.context().close();
  });

  for (const path of SCREENS) {
    test(`${path} loads with a heading, no sideways scroll and no serious a11y issues`, async () => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(/something went wrong|page not found/i)).toHaveCount(0);
      await page.waitForLoadState("networkidle");
      await noHorizontalScroll(page);
      await axe(page);
    });
  }

  for (const list of ["/rfqs", "/enquiries"]) {
    test(`${list}: the first record opens its detail page`, async () => {
      await page.goto(list);
      const first = page.getByRole("table").getByRole("link").first();
      await page.waitForLoadState("networkidle");
      if ((await first.count()) === 0) return test.info().annotations.push({ type: "note", description: "no records in the local database" });
      await first.click();
      await expect(page).toHaveURL(new RegExp(`${list}/[a-f0-9]{24}`));
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      await noHorizontalScroll(page);
      await axe(page);
    });
  }

  test("a chat transcript opens beside the list", async () => {
    await page.goto("/chats");
    const view = page.getByRole("button", { name: "View" }).first();
    await expect(page.getByRole("table")).toBeVisible();
    if ((await view.count()) === 0) return test.info().annotations.push({ type: "note", description: "no chats in the local database" });
    await view.click();
    await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
    await noHorizontalScroll(page);
  });

  test("every settings tab opens its panel", async () => {
    await page.goto("/settings");
    const tabs = page.getByRole("tab");
    await expect(tabs.first()).toBeVisible();
    const n = await tabs.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click();
      await expect(tabs.nth(i)).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("tabpanel")).toBeVisible();
      await noHorizontalScroll(page);
    }
    await axe(page);
  });

  test("notification emails are stored, still there after a reload, and checked for typos (ADM-04)", async () => {
    const open = async () => {
      await page.goto("/settings");
      await page.getByRole("tab", { name: "Notifications" }).click();
    };
    const field = page.getByLabel("New RFQ");
    const save = page.getByRole("button", { name: "Save changes" });
    await open();
    const before = await field.inputValue();
    await field.fill("one@example.com, two@example.com");
    await save.click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await open();
    await expect(field).toHaveValue("one@example.com, two@example.com");
    await field.fill("not-an-email");
    await save.click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await field.fill(before);
    await save.click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  });

  test("navigation menu works at this width", async ({ viewport }) => {
    await page.goto("/");
    if ((viewport?.width ?? 1280) < 1024) {
      await page.getByRole("button", { name: "Open menu" }).click();
      const dialog = page.getByRole("dialog", { name: "Admin navigation" });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("link", { name: "Products" }).click();
      await expect(dialog).toBeHidden();
    } else {
      await page.getByRole("navigation", { name: "Admin navigation" }).getByRole("link", { name: "Products" }).click();
    }
    await expect(page).toHaveURL(/\/products/);
  });

  test("no console errors were logged", () => {
    expect(consoleErrors.filter((e) => !/401|Unauthorized|favicon/i.test(e))).toEqual([]);
  });
});
