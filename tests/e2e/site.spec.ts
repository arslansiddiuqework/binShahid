import { expect, test } from "@playwright/test";

const NAV = [
  "Home",
  "About Us",
  "Wholesale Products",
  "China Sourcing & Logistics",
  "3PL",
  "Virtual Assistant",
  "Contact / Request a Quote",
];

const PAGES = [
  "/",
  "/about-us",
  "/wholesale-products",
  "/china-sourcing-logistics",
  "/3pl",
  "/virtual-assistant",
  "/contact",
  "/success-stories",
  "/legal/privacy",
];

test.beforeEach(async ({ context, baseURL }) => {
  // Skip the cookie banner so it doesn't cover controls.
  await context.addCookies([{ name: "bst_consent", value: "essential", url: baseURL ?? "http://localhost:3000" }]);
});

test("main navigation has exactly the 7 PAGE-06 labels", async ({ page }, info) => {
  await page.goto("/");
  if (info.project.name === "desktop-1280") {
    // Desktop groups the service pages under "Services" (brand guide); open it to see all 7.
    await page.waitForLoadState("networkidle");
    const nav = page.getByRole("navigation", { name: "Main navigation" }).first();
    await nav.getByRole("button", { name: "Services" }).click();
    await expect(nav.getByRole("link")).toHaveText(NAV);
    await page.keyboard.press("Escape");
    await expect(nav.getByRole("link")).toHaveCount(4);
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

test("home quick quote pre-fills the contact enquiry (A2)", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByLabel("Service", { exact: true }).selectOption("china");
  await page.getByLabel("What do you need?").fill("Kitchen storage boxes for our stores");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/contact\?service=china/);
  await expect(page.locator("#general-service")).toHaveValue("china");
  await expect(page.locator("#general-message")).toHaveValue("Kitchen storage boxes for our stores");
});

test("China page shows the shipping guide and the compliance disclaimer (A4, A8)", async ({ page }) => {
  await page.goto("/china-sourcing-logistics");
  await expect(page.getByRole("heading", { name: "Sea or air: choosing a shipping mode" })).toBeVisible();
  await expect(page.getByText("Confirmed in your quotation").first()).toBeVisible();
  await expect(page.getByText("We don't guarantee approvals or certificates.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Included", exact: true })).toBeVisible();
});

test("pages publish FAQ structured data matching the visible FAQs (A1)", async ({ page }) => {
  await page.goto("/wholesale-products");
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const faq = blocks.map((b) => JSON.parse(b)).find((j) => j["@type"] === "FAQPage");
  test.skip(!faq, "no published FAQs for this page in the seed");
  expect(faq.mainEntity.length).toBeGreaterThan(0);
  await expect(page.getByText(faq.mainEntity[0].name).first()).toBeVisible();
});

test("catalogue compares the three supply models (A3)", async ({ page }) => {
  await page.goto("/wholesale-products");
  await expect(page.getByRole("heading", { name: "Which supply model fits your request?" })).toBeVisible();
  // A table on wide screens, cards on phones: check whichever is visible.
  for (const m of ["Wholesale Supply", "Amazon FBA", "Noon FBN"]) await expect(page.getByText(m, { exact: true }).filter({ visible: true }).first()).toBeVisible();
});

test("service pages open from in-site links, not only on direct load", async ({ page }) => {
  // Clicking a link loads data with a client-side request ("/china-sourcing-logistics.data"); that used to 404.
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("main").getByRole("link", { name: /^China Sourcing & Logistics/ }).first().click();
  await expect(page).toHaveURL(/\/china-sourcing-logistics$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Source in China");
  await expect(page.getByRole("heading", { name: "We couldn't find that page" })).toHaveCount(0);
});

test("old Amazon FBA and Noon FBN pages redirect to the wholesale filter", async ({ page }) => {
  await page.goto("/wholesale-products", { waitUntil: "networkidle" });
  await page.getByRole("main").getByRole("button", { name: /UAE|United Arab Emirates/ }).first().click();
  await expect(page.getByRole("link", { name: "All products" })).toBeVisible();
  for (const [from, model, label] of [["/amazon-fba", "amazon_fba", "Amazon FBA eligible"], ["/noon-fbn", "noon_fbn", "Noon FBN eligible"]] as const) {
    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`/wholesale-products\\?supply=${model}$`));
    await expect(page.getByRole("link", { name: label })).toHaveAttribute("aria-current", "true");
  }
});

test("old private label pages redirect to the contact page", async ({ page }) => {
  for (const path of ["/amazon-private-label", "/noon-private-label-brand-support"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/contact$/);
  }
});

test("unknown pages return 404", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We couldn't find that page" })).toBeVisible();
});
