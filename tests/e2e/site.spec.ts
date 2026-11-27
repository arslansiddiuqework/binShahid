import { expect, test } from "@playwright/test";

const NAV = [
  "Home",
  "About Us",
  "Wholesale Products",
  "Amazon FBA",
  "Noon FBN",
  "China Sourcing & Logistics",
  "3PL",
  "Virtual Assistant",
  "Amazon Private Label",
  "Noon Private Label & Brand Support",
  "Contact / Request a Quote",
];

const PAGES = [
  "/",
  "/about-us",
  "/wholesale-products",
  "/amazon-fba",
  "/noon-fbn",
  "/china-sourcing-logistics",
  "/3pl",
  "/virtual-assistant",
  "/amazon-private-label",
  "/noon-private-label-brand-support",
  "/contact",
  "/success-stories",
  "/legal/privacy",
];

test.beforeEach(async ({ context, baseURL }) => {
  // Skip the cookie banner so it doesn't cover controls.
  await context.addCookies([{ name: "bst_consent", value: "essential", url: baseURL ?? "http://localhost:3000" }]);
});

test("main navigation has exactly the 11 PAGE-06 labels", async ({ page }, info) => {
  await page.goto("/");
  if (info.project.name === "desktop-1280") {
    const nav = page.getByRole("navigation", { name: "Main navigation" }).first();
    await expect(nav.getByRole("link")).toHaveText(NAV);
  } else {
    // The menu needs React to have hydrated; under a parallel dev-server run that can take a moment.
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog").getByRole("navigation").getByRole("link")).toHaveText(NAV);
  }
});

for (const path of PAGES) {
  test(`${path} renders with a title, one h1 and no horizontal scroll`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/BinShahid/);
    await expect(page.locator("h1")).toHaveCount(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByText(/\bGCC\b/)).toHaveCount(0);
  });
}

test("3PL shows Coming Soon without a form (PAGE-09)", async ({ page }) => {
  await page.goto("/3pl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("coming soon");
  await expect(page.locator("main form")).toHaveCount(0);
});

test("success stories page shows the results disclaimer and is linked from the footer (STORY-01, STORY-05)", async ({ page }) => {
  await page.goto("/success-stories");
  await expect(page.getByText("They are not a guarantee of future sales or outcomes.").first()).toBeVisible();
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Success Stories" }).click();
  await expect(page).toHaveURL(/\/success-stories$/);
});

test("unknown pages return 404", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We couldn't find that page" })).toBeVisible();
});
