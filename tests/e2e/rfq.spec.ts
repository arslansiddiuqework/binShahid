import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "bst_consent", value: "essential", url: baseURL ?? "http://localhost:3000" }]);
});

/** Browse → market gate → product (MOQ) → RFQ basket → submit (CAT-01, CAT-03..07, CAT-09). */
test("wholesale RFQ flow with MOQ validation (submits to the API)", async ({ page }) => {
  await page.goto("/wholesale-products", { waitUntil: "networkidle" }); // forms need React hydrated before typing
  await expect(page.getByRole("heading", { name: "Which market are you buying for?" })).toBeVisible();
  await page.getByRole("button", { name: /Browse for UAE/ }).click();
  await expect(page.getByText("Showing UAE catalogue · currency AED")).toBeVisible();

  await page.getByRole("link", { name: /Stainless steel water bottle/ }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Stainless steel water bottle");
  await expect(page.getByText("Prices shown are indicative and subject to confirmation in your final quotation.").first()).toBeVisible();

  const qty = page.getByLabel("Quantity", { exact: true });
  await qty.fill("10");
  await page.getByRole("button", { name: /Add to RFQ basket/ }).click();
  await expect(page.getByText("Minimum order quantity is 48.")).toBeVisible();

  // Visitors never see prices (CAT-02): Quote / WhatsApp / assistant instead.
  await expect(page.getByText("Prices for registered customers").first()).toBeVisible();
  await expect(page.getByText(/AED \d/)).toHaveCount(0);
  await qty.fill("240");
  await page.getByRole("button", { name: /Add to RFQ basket/ }).click();
  await page.getByRole("link", { name: "View RFQ basket" }).click();

  await expect(page).toHaveURL(/\/rfq$/);
  await page.getByRole("button", { name: /Continue to your details/ }).click();
  await expect(page).toHaveURL(/\/rfq\/submit$/);

  // Validation with nothing filled in.
  await page.getByRole("button", { name: "Submit RFQ" }).click();
  await expect(page.getByText("Please check the highlighted fields.")).toBeVisible();

  await page.getByRole("radio", { name: /Wholesale Supply/ }).check();
  await page.getByLabel("Full name").fill("Test Buyer");
  await page.getByLabel("Company name").fill("Test Trading LLC");
  await page.getByLabel("Business email").fill("buyer@example.com");
  await page.getByLabel("Phone", { exact: true }).fill("+971 50 000 0000");
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Submit RFQ" }).click();

  // Real reference from the API (e.g. RFQ-AE-2026-000001).
  await expect(page).toHaveURL(/\/rfq\/confirmation\?ref=RFQ-AE-\d{4}-\d{6}/);
  await expect(page.getByRole("heading", { name: "Your RFQ has been submitted" })).toBeVisible();
  await expect(page.getByText("Status: New")).toBeVisible();
});

test("customs, insurance and door-to-door are hidden while their flags are off (CHN-04)", async ({ page }) => {
  await page.goto("/china-sourcing-logistics", { waitUntil: "networkidle" }); // forms need React hydrated before typing
  await expect(page.getByText(/customs brokerage|door-to-door|cargo insurance/i)).toHaveCount(0);
  await expect(page.getByLabel(/insurance/i)).toHaveCount(0);
});

/** Service enquiry end to end: form → API → confirmation with a real reference (T1.07). */
test("general enquiry is saved with a reference", async ({ page }) => {
  await page.goto("/contact", { waitUntil: "networkidle" }); // forms need React hydrated before typing
  await page.getByLabel("Full name").fill("E2E Buyer");
  await page.getByLabel("Company name").fill("E2E Trading LLC");
  await page.getByLabel("Business email").fill("e2e@example.com");
  await page.getByLabel("Country", { exact: true }).selectOption("SA");
  await page.getByLabel("Phone", { exact: true }).fill("+966 50 000 0000");
  await page.getByLabel("How can we help?").fill("Please quote 3PL storage for 20 pallets per month.");
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page).toHaveURL(/\/enquiry-received\?ref=SR-SA-\d{4}-\d{6}/);
  await expect(page.getByRole("heading", { name: "We've received your enquiry" })).toBeVisible();
});
